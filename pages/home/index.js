import { getProfile, getHomeArticles } from '~/api/home';

const WECHAT_ID = 'san_shui_photo'; // TODO: 替换为真实微信号（spec §八 Q2）

Page({
  data: {
    profile: null,
    articles: [],
    loading: true,
  },

  onLoad() {
    this.fetchData();
  },

  onShow() {
    // 同步 tabbar 选中态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
  },

  onPullDownRefresh() {
    this.fetchData().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  onShareAppMessage() {
    const p = this.data.profile || {};
    return {
      title: `三水 Trifluis · ${p.slogan || '陪拍作品展示'}`,
      path: '/pages/home/index',
    };
  },

  // 把 cloud:// 开头的 fileID 转换成 https 链接
  async resolveCloudUrls(urls) {
    if (!wx.cloud) return urls;
    const cloudIds = urls.filter((u) => u && u.startsWith('cloud://'));
    if (!cloudIds.length) return urls;
    try {
      const r = await wx.cloud.getTempFileURL({ fileList: cloudIds });
      const map = {};
      (r.fileList || []).forEach((f) => { if (f.status === 0) map[f.fileID] = f.tempFileURL; });
      return urls.map((u) => (u && u.startsWith('cloud://') ? map[u] || u : u));
    } catch (e) {
      console.warn('[home] resolveCloudUrls failed:', e);
      return urls;
    }
  },

  async fetchData() {
    this.setData({ loading: true });
    try {
      const [profile, articles] = await Promise.all([getProfile(), getHomeArticles()]);

      // 转换头像 fileID
      let avatarUrl = (profile && profile.avatarFileId) || '';
      if (avatarUrl.startsWith('cloud://')) {
        const urls = await this.resolveCloudUrls([avatarUrl]);
        avatarUrl = urls[0] || avatarUrl;
      }

      const next = {
        profile: profile ? { ...profile, avatarFileId: avatarUrl } : null,
        articles: articles || [],
      };
      this.setData(next);
      // 缓存到全局，供 tabbar 分享等使用
      const app = getApp();
      app.globalData.profile = next.profile;
    } catch (err) {
      console.error('[home] fetchData failed:', err);
      wx.showToast({ title: '加载失败，下拉重试', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onContactTap() {
    wx.setClipboardData({
      data: WECHAT_ID,
      success: () => {
        wx.showToast({ title: '微信号已复制', icon: 'success' });
      },
    });
  },
});
