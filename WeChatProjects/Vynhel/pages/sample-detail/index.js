import { getWorkById, deleteWork } from '~/api/works';
import { checkAdmin } from '~/utils/admin';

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
    work: null,
    loading: true,
    isAdmin: false,
  },

  onLoad(options) {
    this.workId = (options && options.id) || '';
    checkAdmin().then(({ isAdmin }) => {
      this.setData({ isAdmin });
    });
    this.loadWork();
  },

  async loadWork() {
    if (!this.workId) {
      this.setData({ loading: false });
      return;
    }
    try {
      const work = await getWorkById(this.workId);
      this.setData({
        work: work ? { ...work, dateText: formatDateText(work.createdAt) } : null,
        loading: false,
      });
    } catch (err) {
      console.error('[sample-detail] loadWork failed:', err);
      this.setData({ loading: false });
    }
  },

  /** 点击图片 → 全屏预览这一组 */
  onPreviewImage(e) {
    const index = Number(e.currentTarget.dataset.index);
    const { work } = this.data;
    if (!work || !work.imageFileIds.length) return;
    wx.previewImage({
      current: work.imageFileIds[index] || work.imageFileIds[0],
      urls: work.imageFileIds,
    });
  },

  /** 管理员删除作品 */
  onDelete() {
    wx.showModal({
      title: '删除作品',
      content: '删除后无法恢复，确认删除这组作品？',
      confirmColor: '#c0392b',
      success: (res) => {
        if (res.confirm) this.doDelete();
      },
    });
  },

  async doDelete() {
    try {
      await deleteWork(this.workId);
      const app = getApp();
      if (app) app.globalData.samplesDirty = true;
      wx.showToast({ title: '已删除', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 600);
    } catch (err) {
      console.error('[sample-detail] delete failed:', err);
      wx.showToast({ title: '删除失败', icon: 'none' });
    }
  },
});
