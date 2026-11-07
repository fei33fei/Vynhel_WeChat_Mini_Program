/**
 * 全局配置
 *
 * cloudEnvId: 微信云开发环境 ID
 *   - 在微信开发者工具 → 云开发 控制台中查看，形如 "trifluis-0gxxxxxx"
 *   - 未填写时，api/*.js 自动回退到 mock 数据，便于无云环境开发
 *
 * useMock: 是否强制使用 mock 数据
 *   - true: 永远走 mock，不查云数据库（开发期联调 UI 用）
 *   - false: 优先走云数据库，无 cloudEnvId 时回退 mock
 */
const config = {
  cloudEnvId: 'cloud1-d8gmzkxz71524019e', // 已填入云开发环境 ID（spec §八 Q1）
  useMock: false, // 调试阶段用 mock，确认没问题后改 false 走云开发
  baseUrl: '', // 兜底 HTTP 基址（仅 api/request.js 外部接口场景使用，当前业务走云开发/mock）

  // ===== 管理员权限（样片页「发布样片」入口）=====
  // 开发期：true → 任何人都能看到左上角占位格并上传，便于联调
  // 上线前：改成 false → 只有 adminOpenids 里的 openid 能看到并上传
  allowGuestUpload: true,
  // 正式版管理员 openid 列表：
  // 1) 部署 cloudfunctions/getOpenId
  // 2) 用自己的微信号打开小程序 → 云开发控制台 → 云函数日志 → 复制返回的 openid
  // 3) 填到这里，例如 ['oXXXXXXXXXXXXXXXXXXXX']
  adminOpenids: [],

  // ===== 作品集合名（云开发）=====
  workCollection: 'sample_works',
};

export default config;
