/**
 * 首页文案 / 个人简介 API
 */
import config from '~/config';
import { getMockProfile, getMockArticles } from '~/mock/portfolio';

function getDb() {
  return wx.cloud && wx.cloud.database ? wx.cloud.database() : null;
}

function shouldUseMock() {
  // 显式开启 mock，或云环境未配置
  return config.useMock || !config.cloudEnvId || !wx.cloud;
}

/**
 * 拉取首页个人简介（单条）
 * @returns {Promise<{avatarFileId, nickname, slogan}>}
 */
export function getProfile() {
  if (shouldUseMock()) return getMockProfile();
  const db = getDb();
  return db.collection('profile')
    .limit(1)
    .get()
    .then((res) => res.data[0] || null);
}

/**
 * 拉取首页约拍文案列表（按 order 升序，仅 visible=true）
 * @returns {Promise<Array>}
 */
export function getHomeArticles() {
  if (shouldUseMock()) return getMockArticles();
  const db = getDb();
  const _ = db.command;
  return db.collection('home_articles')
    .where({ visible: true })
    .orderBy('order', 'asc')
    .get()
    .then((res) => res.data || []);
}
