#!/usr/bin/env node
/**
 * 作品集同步脚本（PC 本地 ⇆ 云开发）
 *
 * 用法：
 *   node scripts/sync-portfolio.mjs status          对比云端与本地差异
 *   node scripts/sync-portfolio.mjs pull            云端 → 本地（下载原图 + 刷新 works.json）
 *   node scripts/sync-portfolio.mjs push            本地 → 云端（上传原图 + 更新记录）
 *   node scripts/sync-portfolio.mjs migrate-legacy  旧 samples 集合 → 作品组（每张旧图 = 一个作品）
 *
 * 密钥从项目根目录的 .env 读取（TENCENTCLOUD_SECRETID / TENCENTCLOUD_SECRETKEY）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tcb from '@cloudbase/node-sdk';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORTFOLIO_DIR = path.join(ROOT, 'portfolio');
const IMAGES_DIR = path.join(PORTFOLIO_DIR, 'images');
const WORKS_FILE = path.join(PORTFOLIO_DIR, 'works.json');
const MINIAPP_CONFIG = path.join(ROOT, 'WeChatProjects', 'Trifluis', 'config', 'index.js');

loadDotEnv(); // 先读 .env，下面的常量才能取到里面的值

const COLLECTION = process.env.CLOUD_COLLECTION || 'sample_works';
const LEGACY_COLLECTION = process.env.LEGACY_COLLECTION || 'samples';
// ===== .env =====
function loadDotEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return;
  fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .forEach((line) => {
      const matched = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!matched) return;
      const [, key, rawValue] = matched;
      const value = rawValue.replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = value;
    });
}

function readMiniAppEnvId() {
  try {
    const src = fs.readFileSync(MINIAPP_CONFIG, 'utf8');
    const matched = src.match(/cloudEnvId:\s*['"]([^'"]*)['"]/);
    return matched ? matched[1] : '';
  } catch (err) {
    return '';
  }
}

loadDotEnv();

loadDotEnv();

const ENV_ID = process.env.CLOUD_ENV_ID || readMiniAppEnvId();
const SECRET_ID = process.env.TENCENTCLOUD_SECRETID || '';
const SECRET_KEY = process.env.TENCENTCLOUD_SECRETKEY || '';

function createApp() {
  if (!ENV_ID) throw new Error('缺少环境 ID：请设置环境变量 CLOUD_ENV_ID');
  if (!SECRET_ID || !SECRET_KEY) {
    throw new Error('缺少密钥：请在项目根目录复制 .env.example 为 .env 并填写密钥');
  }
  return tcb.init({ env: ENV_ID, secretId: SECRET_ID, secretKey: SECRET_KEY });
}

// ===== 本地清单 =====
function readWorksJson() {
  if (!fs.existsSync(WORKS_FILE)) {
    return { version: 1, collection: COLLECTION, env: ENV_ID, syncedAt: null, works: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(WORKS_FILE, 'utf8'));
  } catch (err) {
    throw new Error(`works.json 解析失败：${err.message}`);
  }
}

function writeWorksJson(manifest) {
  fs.mkdirSync(PORTFOLIO_DIR, { recursive: true });
  fs.writeFileSync(WORKS_FILE, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}

function extOf(fileID) {
  const clean = String(fileID || '').split('?')[0];
  const ext = path.extname(clean).replace('.', '');
  return ext || 'jpg';
}

// ===== 云端读取 =====
async function fetchCloudWorks(app) {
  const db = app.database();
  const res = await db.collection(COLLECTION).orderBy('order', 'desc').limit(500).get();
  return res.data || [];
}

function toManifestItem(doc) {
  const imageFileIds = Array.isArray(doc.imageFileIds) ? doc.imageFileIds.filter(Boolean) : [];
  return {
    id: doc._id,
    title: doc.title || '',
    ratio: Number(doc.coverRatio) || 0.75,
    order: typeof doc.order === 'number' ? doc.order : 0,
    visible: doc.visible !== false,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    images: imageFileIds.map((fileID) => ({ file: '', fileID })),
  };
}

// ===== pull：云端 → 本地 =====
async function pull(app) {
  const docs = await fetchCloudWorks(app);
  fs.mkdirSync(IMAGES_DIR, { recursive: true });

  const fileIDs = [];
  docs.forEach((doc) => {
    (doc.imageFileIds || []).forEach((fileID) => fileIDs.push(fileID));
  });

  const urlMap = new Map();
  if (fileIDs.length) {
    const res = await app.getTempFileURL({
      fileList: fileIDs.map((fileID) => ({ fileID, maxAge: 60 * 60 })),
    });
    (res.fileList || []).forEach((item) => {
      if (item.tempFileURL) urlMap.set(item.fileID, item.tempFileURL);
    });
  }

  let downloaded = 0;
  let failed = 0;
  const works = [];

  for (const doc of docs) {
    const item = toManifestItem(doc);
    const images = [];
    for (let i = 0; i < (doc.imageFileIds || []).length; i += 1) {
      const fileID = doc.imageFileIds[i];
      const url = urlMap.get(fileID);
      if (!url) {
        failed += 1;
        images.push({ file: '', fileID });
        continue;
      }
      const fileName = `${doc._id}-${i}.${extOf(fileID)}`;
      const target = path.join(IMAGES_DIR, fileName);
      const response = await fetch(url);
      const buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(target, buffer);
      downloaded += 1;
      images.push({ file: `images/${fileName}`, fileID });
    }
    item.images = images;
    works.push(item);
  }

  const manifest = {
    version: 1,
    collection: COLLECTION,
    env: ENV_ID,
    syncedAt: new Date().toISOString(),
    works,
  };
  writeWorksJson(manifest);
  console.log(`✅ pull 完成：${works.length} 个作品，下载 ${downloaded} 张图片${failed ? `，${failed} 张失败` : ''}`);
  console.log(`   → ${WORKS_FILE}`);
}

async function downloadFileTo(url, target) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`下载失败 HTTP ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, buffer);
  return buffer.length;
}

// ===== push：本地 → 云端 =====
async function push(app) {
  const manifest = readWorksJson();
  const db = app.database();
  const works = manifest.works || [];
  if (!works.length) {
    console.log('本地清单为空，先跑一次 sync:pull 或手动编辑 works.json');
    return;
  }

  let uploaded = 0;
  let updated = 0;
  let created = 0;

  for (const work of works) {
    const imageFileIds = [];
    for (let i = 0; i < (work.images || []).length; i += 1) {
      const image = work.images[i];
      const localPath = image.file ? path.join(PORTFOLIO_DIR, image.file) : '';
      if (localPath && fs.existsSync(localPath)) {
        const ext = path.extname(localPath).replace('.', '') || 'jpg';
        const cloudPath = `samples/${work.id || 'local'}-${i}-${Date.now()}.${ext}`;
        const res = await app.uploadFile({ cloudPath, fileContent: fs.readFileSync(localPath) });
        image.fileID = res.fileID;
        uploaded += 1;
      }
      if (image.fileID) imageFileIds.push(image.fileID);
    }

    const doc = {
      title: work.title || '',
      imageFileIds,
      coverFileId: imageFileIds[0] || '',
      coverRatio: Number(work.ratio) || 0.75,
      count: imageFileIds.length,
      order: typeof work.order === 'number' ? work.order : Date.now(),
      visible: work.visible !== false,
      createdAt: work.createdAt ? new Date(work.createdAt) : new Date(),
      updatedAt: new Date(),
    };

    let existed = null;
    try {
      const res = await db.collection(COLLECTION).doc(work.id).get();
      existed = res && res.data ? res.data : null;
    } catch (err) {
      existed = null;
    }

    if (existed) {
      await db.collection(COLLECTION).doc(work.id).set({ data: doc });
      updated += 1;
    } else {
      const res = await db.collection(COLLECTION).add({ data: doc });
      work.id = res.id || res._id;
      updated += 0;
      created += 1;
    }
  }

  manifest.syncedAt = new Date().toISOString();
  writeWorksJson(manifest);
  console.log(`✅ push 完成：新建 ${created} 个，更新 ${updated} 个，上传 ${uploaded} 张图片`);
}

// ===== status：差异对比 =====
async function status(app) {
  const manifest = readWorksJson();
  const docs = await fetchCloudWorks(app);
  const localIds = new Set((manifest.works || []).map((w) => w.id));
  const cloudIds = new Set(docs.map((d) => d._id));

  const onlyCloud = docs.filter((d) => !localIds.has(d._id)).map((d) => d.title || d._id);
  const onlyLocal = (manifest.works || []).filter((w) => !cloudIds.has(w.id)).map((w) => w.title || w.id);

  console.log(`云端作品：${docs.length} 个`);
  console.log(`本地作品：${(manifest.works || []).length} 个`);
  console.log(`上次同步：${manifest.syncedAt || '从未同步'}`);
  if (onlyCloud.length) console.log(`⬇ 仅云端有（pull 可拉到本地）：\n   - ${onlyCloud.join('\n   - ')}`);
  if (onlyLocal.length) console.log(`⬆ 仅本地有（push 可推到云端）：\n   - ${onlyLocal.join('\n   - ')}`);
  if (!onlyCloud.length && !onlyLocal.length) console.log('✅ 两端一致');
}

// ===== migrate-legacy：旧分类样片 → 作品组 =====
async function migrateLegacy(app) {
  const db = app.database();
  const legacy = await db.collection(LEGACY_COLLECTION).where({ visible: true }).limit(500).get();
  const docs = legacy.data || [];
  if (!docs.length) {
    console.log(`旧集合 ${LEGACY_COLLECTION} 里没有可见记录`);
    return;
  }

  let created = 0;
  for (const doc of docs) {
    const imageFileIds = [doc.imageFileId].filter(Boolean);
    if (!imageFileIds.length) continue;
    const exists = await db.collection(COLLECTION).where({ title: doc.caption || '' }).limit(1).get();
    if (exists.data && exists.data.length) continue;

    await db.collection(COLLECTION).add({
      data: {
        title: doc.caption || '未命名作品',
        imageFileIds,
        coverFileId: imageFileIds[0],
        coverRatio: 0.75,
        count: imageFileIds.length,
        order: typeof doc.order === 'number' ? doc.order : Date.now(),
        visible: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    created += 1;
  }
  console.log(`✅ 迁移完成：${created} 个作品组已写入 ${COLLECTION}（接着跑一次 pull 把图片拉到本地）`);
}

// ===== 入口 =====
async function main() {
  const command = process.argv[2] || 'status';
  const app = createApp();
  console.log(`环境：${ENV_ID}    集合：${COLLECTION}\n`);

  if (command === 'pull') await pull(app);
  else if (command === 'push') await push(app);
  else if (command === 'status') await status(app);
  else if (command === 'migrate-legacy') await migrateLegacy(app);
  else throw new Error(`未知命令：${command}（可用：status / pull / push / migrate-legacy）`);
}

main().catch((err) => {
  console.error(`❌ ${err.message}`);
  process.exit(1);
});
