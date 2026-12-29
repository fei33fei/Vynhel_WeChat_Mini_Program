/**
 * 作品组 API
 *
 * 一个「作品」= 一组照片 + 一个标题（瀑布流里占一格，点进去是整组预览）
 *
 * 集合结构（sample_works）：
 * {
 *   _id: string,
 *   title: string,            // 标题
 *   imageFileIds: string[],   // 这一组作品的全部图片（云存储 fileID）
 *   coverFileId: string,      // 封面图（= imageFileIds[0]）
 *   coverRatio: number,       // 封面宽高比 w/h，用于瀑布流算高度（1 = 1:1，0.75 = 3:4）
 *   count: number,            // 图片数量
 *   order: number,            // 排序（新建时用时间戳，越大越靠前）
 *   visible: boolean,
 *   createdAt: Date,
 *   updatedAt: Date,
 * }
 */
import config from '~/config';
import { getMockWorks, getMockWorkById, createMockWork, deleteMockWork } from '~/mock/portfolio';

function getDb() {
  return wx.cloud && wx.cloud.database ? wx.cloud.database() : null;
}

function shouldUseMock() {
  return config.useMock || !config.cloudEnvId || !wx.cloud || !getDb();
}

function getCollection() {
  return config.workCollection || 'sample_works';
}

/**
 * 数据库原始文档 → 页面/组件统一结构
 */
function normalize(doc) {
  const imageFileIds = Array.isArray(doc.imageFileIds) ? doc.imageFileIds.filter((id) => !!id) : [];
  const ratio = Number(doc.coverRatio);
  return {
    _id: doc._id,
    title: doc.title || '',
    imageFileIds,
    coverFileId: doc.coverFileId || imageFileIds[0] || '',
    coverRatio: ratio > 0 ? ratio : 0.75,
    count: imageFileIds.length,
    order: typeof doc.order === 'number' ? doc.order : 0,
    visible: doc.visible !== false,
    createdAt: doc.createdAt || null,
  };
}

/**
 * 分页拉取作品组（瀑布流用）
 * @param {number} page 从 0 开始
 * @param {number} pageSize
 * @returns {Promise<{list: Array, hasMore: boolean, total: number}>}
 */
export function getWorks(page = 0, pageSize = 20) {
  if (shouldUseMock()) return getMockWorks(page, pageSize);
  const db = getDb();
  return db
    .collection(getCollection())
    .where({ visible: true })
    .orderBy('order', 'desc')
    .skip(page * pageSize)
    .limit(pageSize)
    .get()
    .then((res) => {
      const list = (res.data || []).map(normalize);
      return { list, hasMore: list.length === pageSize, total: list.length };
    })
    .catch((err) => {
      // 云端集合还没建 / 网络异常时回退 mock，保证页面先能跑起来
      console.warn('[works] 读取云端作品失败，回退 mock：', err);
      return getMockWorks(page, pageSize);
    });
}

/**
 * 按 id 取单个作品（详情页用）
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
export function getWorkById(id) {
  if (!id) return Promise.resolve(null);
  if (shouldUseMock()) return getMockWorkById(id);
  const db = getDb();
  return db
    .collection(getCollection())
    .doc(id)
    .get()
    .then((res) => (res.data ? normalize(res.data) : null))
    .catch((err) => {
      console.warn('[works] 读取单个作品失败，回退 mock：', err);
      return getMockWorkById(id);
    });
}

/**
 * 新建一个作品组
 * @param {{title: string, images: Array<{fileID: string, ratio: number}>}} payload
 * @returns {Promise<Object>} 落库后的作品
 */
export function createWork(payload) {
  const images = (payload && payload.images ? payload.images : []).filter((img) => img && img.fileID);
  if (!images.length) return Promise.reject(new Error('没有可提交的图片'));

  const imageFileIds = images.map((img) => img.fileID);
  const now = new Date();
  const doc = {
    title: (payload.title || '').trim(),
    imageFileIds,
    coverFileId: imageFileIds[0],
    coverRatio: Number(images[0].ratio) || 0.75,
    count: imageFileIds.length,
    order: now.getTime(),
    visible: true,
    createdAt: now,
    updatedAt: now,
  };

  if (shouldUseMock()) return createMockWork(doc);
  const db = getDb();
  return db
    .collection(getCollection())
    .add({ data: doc })
    .then((res) => ({ ...doc, _id: res._id }));
}

/**
 * 删除作品组（管理员用）
 * @param {string} id
 */
export function deleteWork(id) {
  if (!id) return Promise.resolve(false);
  if (shouldUseMock()) return deleteMockWork(id);
  const db = getDb();
  return db
    .collection(getCollection())
    .doc(id)
    .remove()
    .then(() => true);
}

/**
 * 上传单张图片到云存储
 * mock 模式：存到本地文件系统，返回本地路径（开发期够用）
 * @param {string} localPath 本地临时文件路径
 * @returns {Promise<string>} 云存储 fileID / 本地路径
 */
export function uploadImage(localPath) {
  if (shouldUseMock()) {
    return new Promise((resolve, reject) => {
      wx.getFileSystemManager().saveFile({
        tempFilePath: localPath,
        success: (res) => resolve(res.savedFilePath),
        fail: (err) => reject(err),
      });
    });
  }
  const suffix = (localPath.split('.').pop() || 'jpg').split('?')[0];
  const cloudPath = `samples/${Date.now()}-${Math.floor(Math.random() * 10000)}.${suffix}`;
  return wx.cloud
    .uploadFile({ cloudPath, filePath: localPath })
    .then((res) => res.fileID);
}
