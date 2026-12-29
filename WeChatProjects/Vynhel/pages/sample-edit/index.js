import { uploadImage, createWork } from '~/api/works';
import { checkAdmin } from '~/utils/admin';

const MAX_IMAGES = 20; // 一个作品最多 20 张
const MAX_TITLE = 30; // 标题最多 30 字

Page({
  data: {
    images: [], // [{ localPath, width, height, ratio }]
    title: '',
    titleLength: 0,
    submitting: false,
    maxImages: MAX_IMAGES,
    maxTitle: MAX_TITLE,
  },

  onLoad() {
    checkAdmin().then(({ isAdmin }) => {
      if (isAdmin) return;
      wx.showToast({ title: '仅管理员可发布', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
    });
  },

  /** 选图（可多次追加） */
  onChooseImages() {
    const remain = MAX_IMAGES - this.data.images.length;
    if (remain <= 0) {
      wx.showToast({ title: `最多 ${MAX_IMAGES} 张`, icon: 'none' });
      return;
    }
    wx.chooseMedia({
      count: Math.min(9, remain),
      mediaType: ['image'],
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.appendImages(res.tempFiles || []);
      },
    });
  },

  /** 追加图片并读取真实宽高比（瀑布流按它算卡片高度） */
  async appendImages(files) {
    const items = await Promise.all(files.map((file) => this.readImageInfo(file)));
    this.setData({ images: [...this.data.images, ...items] });
  },

  /**
   * 读取图片信息，拿到宽高比
   * @param {Object} file chooseMedia 返回的临时文件
   * @returns {Promise<Object>}
   */
  readImageInfo(file) {
    return new Promise((resolve) => {
      wx.getImageInfo({
        src: file.tempFilePath,
        success: (info) => {
          resolve({
            localPath: file.tempFilePath,
            width: info.width,
            height: info.height,
            ratio: info.width / info.height,
          });
        },
        fail: () => {
          resolve({ localPath: file.tempFilePath, width: 0, height: 0, ratio: 0.75 });
        },
      });
    });
  },

  /** 移除某张 */
  onRemoveImage(e) {
    const index = Number(e.currentTarget.dataset.index);
    const images = [...this.data.images];
    images.splice(index, 1);
    this.setData({ images });
  },

  /** 预览已选图片 */
  onPreviewImage(e) {
    const index = Number(e.currentTarget.dataset.index);
    const urls = this.data.images.map((item) => item.localPath);
    if (!urls.length) return;
    wx.previewImage({ current: urls[index] || urls[0], urls });
  },

  onTitleInput(e) {
    const value = e.detail.value || '';
    this.setData({ title: value, titleLength: value.length });
  },

  /** 提交发布 */
  async onSubmit() {
    const { images, title } = this.data;
    const trimmed = (title || '').trim();

    if (!images.length) {
      wx.showToast({ title: '请先选择照片', icon: 'none' });
      return;
    }
    if (!trimmed) {
      wx.showToast({ title: '给这组作品起个标题吧', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    wx.showLoading({ title: '上传中', mask: true });
    try {
      // 串行上传：避免一次并发几十个请求把云存储打满
      const uploaded = [];
      await images.reduce(
        (chain, img) =>
          chain
            .then(() => uploadImage(img.localPath))
            .then((fileID) => {
              uploaded.push({ fileID, ratio: img.ratio });
            }),
        Promise.resolve(),
      );
      await createWork({ title: trimmed, images: uploaded });

      wx.hideLoading();
      const app = getApp();
      if (app) app.globalData.samplesDirty = true;
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 700);
    } catch (err) {
      console.error('[sample-edit] submit failed:', err);
      wx.hideLoading();
      wx.showToast({ title: '发布失败，请重试', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  },
});
