import { getScheduleByMonthRange } from '~/api/schedule';
import { formatYMD, formatYM, WEEKDAY_CN } from '~/utils/date';

Page({
  data: {
    yearMonth: '', // 当前展示的月份 "2026-08"
    scheduleMap: {}, // { "2026-08-20": { city, slots, available } }
    loadedMonths: {}, // 已加载过的月份 { "2026-08": true }
    selectedDate: '',
    // 详情区
    detailDate: '',
    detailWeekday: '',
    detailCity: '',
    detailSlots: [],
    detailReason: '', // 'available' / 'unavailable' / 'empty' / 'past'
    hasSchedule: false,
  },

  onLoad() {
    const today = new Date();
    const ym = formatYM(today);
    this.setData({ yearMonth: ym });
    this.prefetchMonths(ym);
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
  },

  onShareAppMessage() {
    const app = getApp();
    const p = app.globalData.profile || {};
    return {
      title: `三水 Trifluis · ${p.slogan || '陪拍作品展示'}`,
      path: '/pages/schedule/index',
    };
  },

  /**
   * 预取当前月 + 后两月
   */
  async prefetchMonths(startYM) {
    const [y, m] = startYM.split('-').map(Number);
    const next1 = new Date(y, m, 1); // m 为 +1，所以 new Date(y, m, 1) 即下个月1号
    const next2 = new Date(y, m + 1, 1);
    const months = [startYM, formatYM(next1), formatYM(next2)];
    try {
      const ranges = await Promise.all(months.map((ym) => getScheduleByMonthRange(ym, ym)));
      const map = { ...this.data.scheduleMap };
      const loaded = { ...this.data.loadedMonths };
      ranges.forEach((list, idx) => {
        const ym = months[idx];
        loaded[ym] = true;
        (list || []).forEach((item) => {
          map[item.date] = item;
        });
      });
      this.setData({ scheduleMap: map, loadedMonths: loaded });
    } catch (err) {
      console.error('[schedule] prefetch failed:', err);
      wx.showToast({ title: '日程加载失败', icon: 'none' });
    }
  },

  /**
   * 切换月份
   */
  async onMonthChange(e) {
    const { delta } = e.detail;
    const [y, m] = this.data.yearMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    const newYm = formatYM(d);
    this.setData({
      yearMonth: newYm,
      selectedDate: '',
      detailDate: '',
      detailCity: '',
      detailSlots: [],
      hasSchedule: false,
    });
    // 若该月未加载，按需拉取（含前后月作为上下文）
    if (!this.data.loadedMonths[newYm]) {
      const [yy, mm] = newYm.split('-').map(Number);
      const prev = formatYM(new Date(yy, mm - 2, 1));
      const next = formatYM(new Date(yy, mm, 1));
      const months = [prev, newYm, next].filter((x) => !this.data.loadedMonths[x]);
      if (months.length) {
        try {
          const ranges = await Promise.all(months.map((ym) => getScheduleByMonthRange(ym, ym)));
          const map = { ...this.data.scheduleMap };
          const loaded = { ...this.data.loadedMonths };
          ranges.forEach((list, idx) => {
            const ym = months[idx];
            loaded[ym] = true;
            (list || []).forEach((item) => {
              map[item.date] = item;
            });
          });
          this.setData({ scheduleMap: map, loadedMonths: loaded });
        } catch (err) {
          console.error('[schedule] changeMonth load failed:', err);
        }
      }
    }
  },

  /**
   * 点击日期
   */
  onDaySelect(e) {
    const { dateStr, schedule, reason } = e.detail;
    if (reason === 'past') {
      wx.showToast({ title: '该日期已过期', icon: 'none' });
      return;
    }
    this.setData({ selectedDate: dateStr });

    // 解析日期信息
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const weekday = WEEKDAY_CN[dateObj.getDay()];

    if (!schedule) {
      this.setData({
        detailDate: `${m}月${d}日`,
        detailWeekday: `星期${weekday}`,
        detailCity: '',
        detailSlots: [],
        hasSchedule: false,
        detailReason: reason,
      });
      return;
    }
    this.setData({
      detailDate: `${m}月${d}日`,
      detailWeekday: `星期${weekday}`,
      detailCity: schedule.city,
      detailSlots: schedule.slots || [],
      hasSchedule: true,
      detailReason: reason,
    });
  },
});
