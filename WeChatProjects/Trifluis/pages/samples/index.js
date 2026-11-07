import { getWorks } from '~/api/works';
import { checkAdmin } from '~/utils/admin';

/**
 * 日期文案（小红书风格的 MM-DD）
 * @param {Date|string|number} date
 * @returns {string}
 */
function formatDateText(date) {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${m}-${day}`;
}

Page({
  data: {
    works: [],
    isAdmin: false, // 管理员才看得到左上角「发布样片」占位格
    publishText: '', // 占位格加号下方的文案；留空 = 纯留白 + 居中加号
    loading: true,
    refreshing: false,
    hasMore: false,
    page: 0,
    pageSize: 20,
  },

  onLoad() {
    this.loadAdmin();
    this.loadWorks(true);
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    // 发布作品后回到本页 → 重新拉一次
    const app = getApp();
    if (app && app.globalData.samplesDirty) {
      app.globalData.samplesDirty = false;
      this.loadWorks(true);
    }
  },

  onShareAppMessage() {
    const app = getApp();
    const p = (app && app.globalData.profile) || {};
    return {
      title: `三水 Trifluis · ${p.slogan || '陪拍作品展示'}`,
      path: '/pages/samples/index',
    };
  },

  /**
   * 判定当前用户是不是管理员
   */
  loadAdmin() {
    checkAdmin().then(({ isAdmin }) => {
      this.setData({ isAdmin });
    });
  },

  /**
   * 拉取作品组
   * @param {boolean} reset 是否重置（刷新 / 首次加载传 true）
   */
  async loadWorks(reset = false) {
    if (!reset && (this.data.loading || !this.data.hasMore)) return;
    const page = reset ? 0 : this.data.page + 1;
    this.setData({ loading: true });
    try {
      const res = await getWorks(page, this.data.pageSize);
      const list = (res.list || []).map((work) => ({ ...work, dateText: formatDateText(work.createdAt) }));
      const works = reset ? list : [...this.data.works, ...list];
      this.setData({ works, page, hasMore: !!res.hasMore });
    } catch (err) {
      console.error('[samples] loadWorks failed:', err);
      wx.showToast({ title: '作品加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false, refreshing: false });
    }
  },

  /** 滚动到底加载下一页 */
  onScrollToLower() {
    this.loadWorks(false);
  },

  /** 下拉刷新 */
  onRefresh() {
    this.setData({ refreshing: true });
    this.loadWorks(true);
  },

  /** 点击左上角占位格 → 去发布页 */
  onPublishTap() {
    wx.navigateTo({ url: '/pages/sample-edit/index' });
  },

  /** 点击作品 → 去详情页看这一组图片 */
  onOpenWork(e) {
    const { id } = e.detail;
    if (!id) return;
    wx.navigateTo({ url: `/pages/sample-detail/index?id=${id}` });
  },
});
