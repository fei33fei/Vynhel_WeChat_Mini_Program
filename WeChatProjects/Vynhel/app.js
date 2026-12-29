// app.js
import config from '~/config';

App({
  onLaunch() {
    // 初始化云开发
    if (config.cloudEnvId && wx.cloud) {
      wx.cloud.init({
        env: config.cloudEnvId,
        traceUser: true,
      });
    }

    // 检查小程序更新
    const updateManager = wx.getUpdateManager();
    updateManager.onUpdateReady(() => {
      wx.showModal({
        title: '更新提示',
        content: '新版本已经准备好，是否重启应用？',
        success(res) {
          if (res.confirm) {
            updateManager.applyUpdate();
          }
        },
      });
    });
  },
  globalData: {
    // 全局共享的 profile 数据（首页拉取后缓存，供 tabbar 分享标题使用）
    profile: null,
    // 样片是否有变更（发布/删除后置 true，样片页 onShow 时据此刷新）
    samplesDirty: false,
  },
});
