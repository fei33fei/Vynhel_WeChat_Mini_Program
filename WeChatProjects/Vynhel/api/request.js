/**
 * 通用 HTTP 请求封装（兜底使用）
 *
 * 业务页面默认走 wx.cloud.database；此模块仅用于：
 * 1. 未来对接外部 HTTP 接口（如微信图文 API）
 * 2. 非 cloud 场景的 mock HTTP 请求
 *
 * 保留是为了兼容既有骨架；当前业务暂未使用，可在确认无外部依赖后删除。
 */
import config from '~/config';

const baseUrl = config.baseUrl || '';
const delay = config.useMock ? 500 : 0;

function request(url, method = 'GET', data = {}) {
  const header = {
    'content-type': 'application/json',
  };
  const tokenString = wx.getStorageSync('access_token');
  if (tokenString) {
    header.Authorization = `Bearer ${tokenString}`;
  }
  return new Promise((resolve, reject) => {
    if (!baseUrl) {
      reject(new Error('baseUrl not configured'));
      return;
    }
    wx.request({
      url: baseUrl + url,
      method,
      data,
      dataType: 'json',
      header,
      success(res) {
        setTimeout(() => {
          if (res.statusCode === 200) {
            resolve(res);
          } else {
            reject(res);
          }
        }, delay);
      },
      fail(err) {
        setTimeout(() => {
          reject(err);
        }, delay);
      },
    });
  });
}

export default request;
