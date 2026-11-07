/**
 * 样片分类与作品 API
 */
import config from '~/config';
import { getMockCategories, getMockSamplesByCategory } from '~/mock/portfolio';

function getDb() {
  return wx.cloud && wx.cloud.database ? wx.cloud.database() : null;
}

function shouldUseMock() {
  return config.useMock || !config.cloudEnvId || !wx.cloud;
}

/**
 * 拉取所有样片分类（按 order 升序，仅 visible=true）
 * @returns {Promise<Array<{_id, name, order, visible}>>}
 */
export function getCategories() {
  if (shouldUseMock()) return getMockCategories();
  const db = getDb();
  return db.collection('sample_categories')
    .where({ visible: true })
    .orderBy('order', 'asc')
    .get()
    .then((res) => res.data || []);
}

/**
 * 按分类拉取样片（分页）
 * @param {string} categoryId
 * @param {number} page 从 0 开始
 * @param {number} pageSize 默认 30
 * @returns {Promise<{list, hasMore, total}>}
 */
export function getSamplesByCategory(categoryId, page = 0, pageSize = 30) {
  if (shouldUseMock()) return getMockSamplesByCategory(categoryId, page, pageSize);
  const db = getDb();
  const _ = db.command;
  return db.collection('samples')
    .where({ categoryId, visible: true })
    .orderBy('order', 'asc')
    .skip(page * pageSize)
    .limit(pageSize)
    .get()
    .then((res) => {
      const list = res.data || [];
      return {
        list,
        hasMore: list.length === pageSize,
        total: list.length,
      };
    });
}

/**
 * 取分类下所有样片（用于点击预览时构造完整 urls 数组）
 * 仅在分类切换后立即拉取全部，分类样片量预计 ≤ 50 张时使用
 * @param {string} categoryId
 * @returns {Promise<Array<{imageFileId}>>}
 */
export function getAllSamplesByCategory(categoryId) {
  if (shouldUseMock()) {
    return getMockSamplesByCategory(categoryId, 0, 999).then((r) => r.list);
  }
  const db = getDb();
  return db.collection('samples')
    .where({ categoryId, visible: true })
    .orderBy('order', 'asc')
    .limit(100)
    .get()
    .then((res) => res.data || []);
}
