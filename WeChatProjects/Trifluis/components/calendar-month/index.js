import { getMonthMatrix, isBeforeToday, formatYMD, WEEKDAY_CN, formatYMChinese } from '~/utils/date';

Component({
  properties: {
    yearMonth: {
      type: String,
      value: '',
    },
    scheduleMap: {
      type: Object,
      value: {},
    },
    selectedDate: {
      type: String,
      value: '',
    },
  },
  data: {
    weekdays: WEEKDAY_CN,
    title: '',
    matrix: [], // 6 行 × 7 列，每 cell 已带 cellClass
    todayStr: '',
  },
  observers: {
    yearMonth(ym) {
      if (!ym) return;
      this.refreshMatrix();
    },
    scheduleMap() {
      if (this.data.yearMonth) this.refreshMatrix();
    },
    selectedDate() {
      if (this.data.yearMonth) this.refreshMatrix();
    },
  },
  methods: {
    refreshMatrix() {
      const ym = this.data.yearMonth;
      if (!ym) return;
      const [y, m] = ym.split('-').map(Number);
      const raw = getMonthMatrix(y, m - 1);
      const todayStr = formatYMD(new Date());
      const scheduleMap = this.data.scheduleMap || {};
      const selectedDate = this.data.selectedDate;

      const matrix = raw.map((row) => row.map((cell) => {
        const classes = ['cal-cell'];
        if (!cell.isCurrentMonth) {
          classes.push('other');
          return { ...cell, cellClass: classes.join(' '), available: false };
        }
        if (cell.dateStr === todayStr) classes.push('today');
        if (isBeforeToday(cell.dateStr)) classes.push('past');
        const sch = scheduleMap[cell.dateStr];
        if (sch && sch.available !== false && sch.slots && sch.slots.length > 0) classes.push('available');
        if (sch && (sch.available === false || (sch.slots && sch.slots.length === 0))) classes.push('unavailable');
        if (cell.dateStr === selectedDate) classes.push('selected');
        return { ...cell, cellClass: classes.join(' '), available: classes.includes('available') };
      }));

      this.setData({
        title: formatYMChinese(ym),
        matrix,
        todayStr,
      });
    },
    onPrev() {
      this.triggerEvent('monthchange', { delta: -1 });
    },
    onNext() {
      this.triggerEvent('monthchange', { delta: 1 });
    },
    onCellTap(e) {
      const { datestr } = e.currentTarget.dataset;
      if (!datestr) return;
      const schedule = this.data.scheduleMap[datestr];
      if (isBeforeToday(datestr)) {
        this.triggerEvent('dayselect', { dateStr: datestr, schedule: null, reason: 'past' });
        return;
      }
      if (schedule && (schedule.available === false || (schedule.slots && schedule.slots.length === 0))) {
        this.triggerEvent('dayselect', { dateStr: datestr, schedule: null, reason: 'unavailable' });
        return;
      }
      this.triggerEvent('dayselect', { dateStr: datestr, schedule: schedule || null, reason: schedule ? 'available' : 'empty' });
    },
  },
});
