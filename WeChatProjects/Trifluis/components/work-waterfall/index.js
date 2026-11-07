/**
 * 双列瀑布流
 *
 * 小程序没有原生 masonry，这里用「两列 + 按卡片高度贪心分配」实现：
 * 1. 每个作品的封面高度 = 列宽 / coverRatio（上传时记下的真实宽高比）
 * 2. 文字区高度固定（标题 2 行 + 日期行 + 内边距），所以卡片高度可精确预估
 * 3. 依次把作品放进当前累计高度更矮的一列，形成交错感
 *
 * 左上角（第一列顶部）放「发布样片」占位格：1:1 正方形，面积约等于全屏 1/4。
 */

// ===== 布局常量（单位 rpx）=====
const PAGE_PADDING_RPX = 12; // 页面左右内边距
const COLUMN_GAP_RPX = 12; // 两列之间的横向间距
const CARD_GAP_RPX = 12; // 卡片之间的纵向间距
const TEXT_BLOCK_RPX = 132; // 卡片文字区高度（标题 2 行 72 + 日期 30 + 内边距 26）
const MIN_RATIO = 0.6; // 封面宽高比下限（避免超宽图把卡片压扁）
const MAX_RATIO = 1.8; // 封面宽高比上限（避免超长图把卡片撑太高）

function getMetrics() {
  const sys = wx.getSystemInfoSync();
  const rpx2px = sys.windowWidth / 750;
  const padding = PAGE_PADDING_RPX * rpx2px;
  const gap = COLUMN_GAP_RPX * rpx2px;
  return {
    colWidth: Math.floor((sys.windowWidth - padding * 2 - gap) / 2),
    cardGap: CARD_GAP_RPX * rpx2px,
    textBlock: TEXT_BLOCK_RPX * rpx2px,
  };
}

function clampRatio(ratio) {
  const value = Number(ratio);
  if (!value || value <= 0) return 0.75;
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, value));
}

Component({
  properties: {
    // 作品列表
    works: {
      type: Array,
      value: [],
    },
    // 是否展示左上角「发布样片」占位格（管理员）
    isAdmin: {
      type: Boolean,
      value: false,
    },
    // 首屏加载中（显示骨架屏）
    loading: {
      type: Boolean,
      value: false,
    },
    // 占位格加号下方的文案；留空 = 纯留白 + 居中加号（默认）
    publishText: {
      type: String,
      value: '',
    },
  },

  data: {
    leftCol: [],
    rightCol: [],
    skeleton: false,
  },

  observers: {
    'works, isAdmin, loading': function rebuild() {
      const { works, isAdmin, loading } = this.data;
      const list = works || [];

      // 首屏加载中且还没有数据 → 骨架屏
      if (loading && !list.length) {
        this.setData({ skeleton: true, leftCol: [], rightCol: [] });
        return;
      }

      const m = getMetrics();
      const cols = [[], []];
      const heights = [0, 0];

      // 左上角发布占位格：固定占住左列第一格
      if (isAdmin) {
        cols[0].push({ key: '__publish__', type: 'publish', size: m.colWidth });
        heights[0] = m.colWidth + m.cardGap;
      }

      list.forEach((work) => {
        const coverHeight = Math.round(m.colWidth / clampRatio(work.coverRatio));
        const item = { ...work, key: work._id || work.key, coverHeight };
        const index = heights[0] <= heights[1] ? 0 : 1;
        cols[index].push(item);
        heights[index] += coverHeight + m.textBlock + m.cardGap;
      });

      this.setData({ skeleton: false, leftCol: cols[0], rightCol: cols[1] });
    },
  },

  methods: {
    onPublishTap() {
      this.triggerEvent('publish');
    },

    onOpen(e) {
      this.triggerEvent('open', e.detail);
    },
  },
});
