/**
 * 样式预编译检查
 *
 * 小程序用开发者工具的 less 插件编译 .less，这里用同一套 less 编译器在命令行先跑一遍，
 * 避免「开发者工具里才报错」。样式有错时直接指出文件和行号。
 *
 *   node scripts/check-less.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import less from 'less';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MINI_ROOT = path.join(ROOT, 'WeChatProjects', 'Trifluis');
const SKIP_DIRS = ['node_modules', 'miniprogram_npm', 'miniprogram', '.git'];

function collect(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(full, acc);
    else if (entry.name.endsWith('.less')) acc.push(full);
  }
  return acc;
}

const files = collect(MINI_ROOT);
let failed = 0;

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  try {
    await less.render(content, {
      filename: file,
      paths: [MINI_ROOT],
      javascriptEnabled: false,
    });
  } catch (err) {
    failed += 1;
    console.log(`❌ ${path.relative(MINI_ROOT, file)}\n   ${err.message}\n`);
  }
}

console.log(`检查 ${files.length} 个 .less 文件，失败 ${failed} 个`);
process.exit(failed ? 1 : 0);
