// 自定义 Tabbar：首页 / 样片 / 日程
Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/home/index', text: '首页', iconKey: 'home' },
      { pagePath: '/pages/samples/index', text: '样片', iconKey: 'samples' },
      { pagePath: '/pages/schedule/index', text: '日程', iconKey: 'schedule' },
    ],
  },
  lifetimes: {
    ready() {
      const pages = getCurrentPages();
      const curPage = pages[pages.length - 1];
      if (!curPage) return;
      const route = curPage.route;
      const idx = this.data.list.findIndex((t) => t.pagePath === `/${route}`);
      if (idx >= 0) this.setData({ selected: idx });
    },
  },
  methods: {
    onTabTap(e) {
      const { index } = e.currentTarget.dataset;
      const item = this.data.list[index];
      if (this.data.selected === index) return;
      wx.switchTab({ url: item.pagePath });
    },
  },
});
