/**
 * 小程序结构自检
 *
 * 检查项：
 *   1. app.json 里每个页面都有 .js / .wxml / .json / .less 四个文件
 *   2. usingComponents 里声明的组件路径真实存在
 *   3. WXML 里用到的自定义组件（带 - 的标签）都在 usingComponents 中声明过
 *   4. WXML 标签闭合正确
 *
 *   node scripts/check-miniapp.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MINI_ROOT = path.join(ROOT, 'WeChatProjects', 'Trifluis');
const SKIP_DIRS = ['node_modules', 'miniprogram_npm', 'miniprogram', '.git'];

const errors = [];
const warn = [];

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    errors.push(`${path.relative(MINI_ROOT, file)}: JSON 解析失败 → ${err.message}`);
    return null;
  }
}

function collect(dir, filter, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(full, filter, acc);
    else if (filter(entry.name)) acc.push(full);
  }
  return acc;
}

const appJson = readJson(path.join(MINI_ROOT, 'app.json'));
if (!appJson) {
  console.error('app.json 解析失败，终止');
  process.exit(1);
}

// 小程序内置标签（带连字符的这些不是自定义组件，不需要声明）
const BUILTIN_TAGS = new Set([
  'scroll-view', 'rich-text', 'cover-view', 'cover-image', 'movable-view', 'movable-area',
  'swiper-item', 'picker-view', 'picker-view-column', 'checkbox-group', 'radio-group',
  'open-data', 'official-account', 'functional-page-navigator', 'web-view', 'ad',
  'live-player', 'live-pusher', 'match-media', 'page-meta', 'root-portal', 'keyboard-accessory',
  'comment-list', 'comment-input', 'comment', 'form', 'input', 'textarea', 'label', 'button',
  'picker', 'slider', 'switch', 'radio', 'checkbox', 'navigator', 'video', 'audio', 'canvas',
  'map', 'icon', 'progress', 'image', 'text', 'view', 'block', 'wxs', 'slot', 'import', 'include',
]);

// 需要做组件引用检查的目录（页面 / 组件 / 自定义 tabbar）
const CHECK_DIRS = ['pages', 'components', 'custom-tab-bar'];

// 1. 页面文件齐全
const pages = appJson.pages || [];
pages.forEach((page) => {
  ['js', 'wxml', 'json', 'less'].forEach((ext) => {
    const file = path.join(MINI_ROOT, `${page}.${ext}`);
    if (!fs.existsSync(file)) errors.push(`缺少文件：${page}.${ext}`);
  });
});

// 2. 组件引用可解析 + 3. 自定义标签已声明 + 4. 标签闭合
const globalComponents = appJson.usingComponents || {};
const jsonFiles = [];
CHECK_DIRS.forEach((dirName) => {
  const dir = path.join(MINI_ROOT, dirName);
  if (fs.existsSync(dir)) collect(dir, (name) => name.endsWith('.json'), jsonFiles);
});

/**
 * 组件路径解析：/ 开头的走小程序根目录，其余既可能在 components/ 也可能在 miniprogram_npm/（npm 组件）
 */
function resolveComponent(target) {
  const candidates = target.startsWith('/')
    ? [path.join(MINI_ROOT, target)]
    : [path.join(MINI_ROOT, 'components', target), path.join(MINI_ROOT, 'miniprogram_npm', target)];
  return candidates.find((p) => fs.existsSync(`${p}.json`));
}

jsonFiles.forEach((jsonFile) => {
  const dir = path.dirname(jsonFile);
  const json = readJson(jsonFile);
  if (!json) return;

  const using = { ...globalComponents, ...(json.usingComponents || {}) };
  Object.keys(using).forEach((tag) => {
    const target = using[tag];
    if (!target || typeof target !== 'string' || target.startsWith('plugin://')) return;
    if (!resolveComponent(target)) {
      errors.push(`${path.relative(MINI_ROOT, jsonFile)}: 组件 ${tag} → ${target} 找不到`);
    }
  });

  const wxmlFile = path.join(dir, 'index.wxml');
  if (!fs.existsSync(wxmlFile)) return;
  const content = fs.readFileSync(wxmlFile, 'utf8');
  const relWxml = path.relative(MINI_ROOT, wxmlFile);

  // 3. 自定义标签声明检查
  const stripped = content.replace(/<!--[\s\S]*?-->/g, '');
  const tagRe = /<([a-zA-Z][\w-]*)/g;
  let matched = tagRe.exec(stripped);
  while (matched) {
    const tag = matched[1];
    if (tag.includes('-') && !BUILTIN_TAGS.has(tag) && !using[tag]) {
      errors.push(`${relWxml}: 使用了未声明的组件 <${tag}>`);
    }
    matched = tagRe.exec(stripped);
  }

  // 4. 标签闭合检查
  const stack = [];
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>/g;
  let m = re.exec(stripped);
  while (m) {
    const [, closing, name, , selfClose] = m;
    if (closing) {
      const last = stack.pop();
      if (last !== name) errors.push(`${relWxml}: 标签错配 </${name}>（栈顶是 </${last}>）`);
    } else if (!selfClose) {
      stack.push(name);
    }
    m = re.exec(stripped);
  }
  if (stack.length) errors.push(`${relWxml}: 未闭合标签 ${stack.join(' > ')}`);
});

// tabBar 页面存在性
(appJson.tabBar && appJson.tabBar.list ? appJson.tabBar.list : []).forEach((item) => {
  if (!pages.includes(item.pagePath)) errors.push(`tabBar 指向未注册页面：${item.pagePath}`);
});

// 云函数目录提示
const cloudRoot = path.join(ROOT, 'WeChatProjects', 'cloudfunctions');
if (!fs.existsSync(cloudRoot)) {
  warn.push('未找到 WeChatProjects/cloudfunctions（getOpenId 未放置）');
}

console.log(`检查页面 ${pages.length} 个，JSON ${jsonFiles.length} 个`);
if (warn.length) warn.forEach((w) => console.log(`⚠️  ${w}`));
if (errors.length) {
  errors.forEach((e) => console.log(`❌ ${e}`));
  console.log(`\n失败 ${errors.length} 项`);
  process.exit(1);
}
console.log('✅ 结构检查通过');
