/**
 * Mock 数据模块
 *
 * 在以下情况会被 api/*.js 自动使用：
 * 1. config.useMock === true
 * 2. config.cloudEnvId 为空（云开发未配置）
 *
 * 接入真实云开发后，将 config.useMock 改为 false 即可切换。
 *
 * 图片用 picsum.photos 公开图床模拟；接入云开发后会被云存储 FileID 替换。
 */

// 头像使用一个公开的固定图片，避免每次刷新变化
const AVATAR = 'https://picsum.photos/id/1062/200/200';

// 用 picsum 的固定 id 模拟不同风格的样片（3:4 竖图比例）
const SAMPLE_IMAGES = {
  vintage:  ['1062', '1074', '1011', '1027', '1015', '1005'],
  japanese: ['1019', '1029', '1035', '1043', '1050', '1066'],
  film:     ['1025', '1036', '1040', '1044', '1051', '1069'],
  chinese:  ['1074', '1075', '1080', '1084', '1091', '1099'],
  street:   ['1011', '1015', '1019', '1027', '1031', '1043'],
};

function imageUrl(id, w = 600, h = 800) {
  return `https://picsum.photos/id/${id}/${w}/${h}`;
}

// ===== Profile =====
export function getMockProfile() {
  return Promise.resolve({
    _id: 'mock-profile-1',
    avatarFileId: AVATAR,
    nickname: '三水 Trifluis',
    slogan: '用胶片记录每一个温柔瞬间 · 全国约拍',
    updatedAt: new Date(),
  });
}

// ===== Home Articles =====
export function getMockArticles() {
  return Promise.resolve([
    {
      _id: 'mock-article-1',
      title: '嗨，很高兴遇见你。',
      meta: '2026.08.10 · 关于约拍',
      content: '<p>我是三水，一名独立摄影师，喜欢用胶片记录生活里那些温柔的、不期而遇的瞬间。无论是清新日系、复古胶片，还是新中式的素雅，希望我们能在合适的季节相遇，一起拍下属于你的故事。</p>',
      tags: ['复古风', '日系', '新中式'],
      imageFileIds: [imageUrl(1015, 800, 500), imageUrl(1043, 800, 500)],
      order: 1,
      visible: true,
    },
    {
      _id: 'mock-article-2',
      title: '约拍流程',
      meta: '2026.08.10 · 关于流程',
      content: '<p>约拍流程很简单：在「样片」里挑出你喜欢的风格，再到「日程」里看看有没有合适的时间。看到喜欢的日子，直接通过下方联系方式告诉我，我们一起敲定细节。</p><p>每一组作品都会在拍摄后 7-10 个工作日内完成精修交付，电子版与底片均可获得。期待与你的相遇。</p>',
      tags: ['流程说明'],
      imageFileIds: [],
      order: 2,
      visible: true,
    },
  ]);
}

// ===== Sample Categories =====
export function getMockCategories() {
  return Promise.resolve([
    { _id: 'mock-cat-vintage', name: '复古风', order: 1, visible: true },
    { _id: 'mock-cat-japanese', name: '日系', order: 2, visible: true },
    { _id: 'mock-cat-film', name: '胶片', order: 3, visible: true },
    { _id: 'mock-cat-chinese', name: '新中式', order: 4, visible: true },
    { _id: 'mock-cat-street', name: '街拍', order: 5, visible: true },
  ]);
}

// ===== Samples by Category =====
export function getMockSamplesByCategory(categoryId, page = 0, pageSize = 30) {
  const catKey = (categoryId || '').replace('mock-cat-', '');
  const ids = SAMPLE_IMAGES[catKey] || SAMPLE_IMAGES.vintage;
  const all = ids.map((id, i) => ({
    _id: `mock-sample-${catKey}-${i}`,
    categoryId,
    imageFileId: imageUrl(id, 600, 800),
    thumbFileId: imageUrl(id, 300, 400),
    caption: '',
    order: i,
    visible: true,
  }));
  // 模拟分页
  const start = page * pageSize;
  const list = all.slice(start, start + pageSize);
  return Promise.resolve({
    list,
    hasMore: start + pageSize < all.length,
    total: all.length,
  });
}

// ===== Works（作品组：一组照片 = 一个作品）=====
// ratio = 封面宽高比 w/h：1 = 1:1，0.75 = 3:4。瀑布流按它算卡片高度。
const MOCK_WORK_DEFS = [
  { title: '午后花园 · 复古胶片', ratio: 0.75, images: ['1062', '1074', '1011'], day: '2026-10-15' },
  { title: '秋日银杏大道，风一吹就落满肩头', ratio: 1, images: ['1029', '1043'], day: '2026-10-09' },
  { title: '新中式 · 庭院的下午', ratio: 0.75, images: ['1075', '1084', '1035'], day: '2026-09-28' },
  { title: '日系空气感 | 便利店与街角', ratio: 0.75, images: ['1019', '1066'], day: '2026-09-20' },
  { title: '海边落日一分钟', ratio: 1, images: ['1036', '1051'], day: '2026-09-13' },
  { title: '猫猫与我', ratio: 0.75, images: ['1069', '1050', '1027', '1015'], day: '2026-09-05' },
  { title: '雨天的窗边', ratio: 0.75, images: ['1080', '1091'], day: '2026-08-26' },
  { title: '冬日暖阳', ratio: 1, images: ['1099', '1005'], day: '2026-08-18' },
  { title: '公园野餐计划', ratio: 0.75, images: ['1044', '1011', '1040'], day: '2026-08-09' },
  { title: '夜色与霓虹', ratio: 0.75, images: ['1025', '1027'], day: '2026-07-30' },
];

let mockWorksCache = null;

function buildMockWorks() {
  return MOCK_WORK_DEFS.map((def, i) => {
    const h = Math.round(600 / def.ratio);
    const imageFileIds = def.images.map((id) => imageUrl(id, 600, h));
    const [y, m, d] = def.day.split('-').map(Number);
    return {
      _id: `mock-work-${i + 1}`,
      title: def.title,
      imageFileIds,
      coverFileId: imageFileIds[0],
      coverRatio: def.ratio,
      count: imageFileIds.length,
      order: 100 - i,
      visible: true,
      createdAt: new Date(y, m - 1, d),
    };
  });
}

function getMockWorksList() {
  if (!mockWorksCache) mockWorksCache = buildMockWorks();
  return mockWorksCache;
}

export function getMockWorks(page = 0, pageSize = 20) {
  const all = getMockWorksList();
  const start = page * pageSize;
  const list = all.slice(start, start + pageSize);
  return Promise.resolve({
    list,
    hasMore: start + pageSize < all.length,
    total: all.length,
  });
}

export function getMockWorkById(id) {
  const found = getMockWorksList().find((w) => w._id === id);
  return Promise.resolve(found || null);
}

export function createMockWork(doc) {
  const list = getMockWorksList();
  const work = { ...doc, _id: `mock-work-${Date.now()}` };
  list.unshift(work);
  return Promise.resolve(work);
}

export function deleteMockWork(id) {
  const list = getMockWorksList();
  const idx = list.findIndex((w) => w._id === id);
  if (idx > -1) list.splice(idx, 1);
  return Promise.resolve(true);
}

// ===== Schedule =====
// 生成当前月及后两个月的可约/不可约日程
function buildMockSchedule() {
  const today = new Date();
  const items = [];
  const push = (offsetDay, city, slots, available = true, note = '') => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDay);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    items.push({ _id: `mock-sch-${dateStr}`, date: dateStr, city, slots, available, note, updatedAt: new Date() });
  };
  // 未来可约
  push(2, '北京', ['09:00-12:00', '14:00-17:00']);
  push(5, '上海', ['14:00-17:00', '18:00-21:00']);
  push(9, '北京', ['09:00-12:00']);
  push(12, '杭州', ['14:00-17:00']);
  push(16, '成都', ['14:00-17:00', '18:00-21:00']);
  push(20, '北京', ['09:00-12:00', '14:00-17:00']);
  // 不可约
  push(7, '上海', [], false, '当日已满');
  push(13, '杭州', [], false);
  // 过期（已过）
  push(-3, '北京', ['09:00-12:00'], true); // 虽有数据但已过期
  push(-1, '上海', [], false);
  return items;
}

export function getMockScheduleByMonthRange() {
  return Promise.resolve(buildMockSchedule());
}
