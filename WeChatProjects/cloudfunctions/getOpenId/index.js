/**
 * 获取当前登录用户的 openid
 *
 * 用途：样片页「发布样片」入口的管理员鉴权
 *   - utils/admin.js 调本函数拿 openid
 *   - 命中 config.adminOpenids 才展示发布入口
 *
 * 部署：微信开发者工具 → 云开发 → 云函数 → 右键本目录 → 「上传并部署：云端安装依赖」
 */
exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  return {
    openid: OPENID || '',
  };
};
