/**
 * 管理员身份判定
 *
 * 开发期：config.allowGuestUpload = true → 谁都能看到「发布样片」入口并上传
 * 正式版：config.allowGuestUpload = false
 *        → 调 cloudfunctions/getOpenId 拿到当前用户 openid，
 *          命中 config.adminOpenids 才算管理员，其他人只能浏览
 */
import config from '~/config';

export function checkAdmin() {
  if (config.allowGuestUpload) {
    return Promise.resolve({ isAdmin: true, openid: '', mode: 'guest' });
  }
  if (!wx.cloud) {
    return Promise.resolve({ isAdmin: false, openid: '', mode: 'no-cloud' });
  }
  return wx.cloud
    .callFunction({ name: 'getOpenId' })
    .then((res) => {
      const openid = (res && res.result && res.result.openid) || '';
      const whitelist = config.adminOpenids || [];
      const isAdmin = !!openid && whitelist.indexOf(openid) > -1;
      return { isAdmin, openid, mode: 'openid' };
    })
    .catch((err) => {
      // 云函数没部署时会走到这里：保守处理成「非管理员」
      console.error('[admin] getOpenId 调用失败：', err);
      return { isAdmin: false, openid: '', mode: 'error' };
    });
}
