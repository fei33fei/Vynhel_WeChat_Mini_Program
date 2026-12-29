/**
 * 日期工具
 */

/**
 * 格式化为 YYYY-MM-DD
 * @param {Date} date
 * @returns {string}
 */
export function formatYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 格式化为 YYYY-MM
 */
export function formatYM(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * 两个日期是否同一天
 */
export function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

/**
 * 判断 dateStr "YYYY-MM-DD" 是否早于 today（仅日期维度，时分秒忽略）
 */
export function isBeforeToday(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return dateObj.getTime() < todayMidnight.getTime();
}

/**
 * 获取某月的月历矩阵（6 行 × 7 列 = 42 个 cell，便于布局对齐）
 * 每个 cell: { day: number|null, dateStr: string|null, isCurrentMonth: boolean }
 *
 * @param {number} year 如 2026
 * @param {number} month 0-11
 * @returns {Array<Array<{day, dateStr, isCurrentMonth}>>}
 */
export function getMonthMatrix(year, month) {
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay(); // 0=周日
  const lastDay = new Date(year, month + 1, 0).getDate();
  const prevLastDay = new Date(year, month, 0).getDate();

  const cells = [];
  // 上月尾巴
  for (let i = startWeekday - 1; i >= 0; i--) {
    cells.push({ day: prevLastDay - i, dateStr: null, isCurrentMonth: false });
  }
  // 当月
  for (let day = 1; day <= lastDay; day++) {
    const dateStr = formatYMD(new Date(year, month, day));
    cells.push({ day, dateStr, isCurrentMonth: true });
  }
  // 下月开头补齐到 42 个 cell
  let nextDay = 1;
  while (cells.length < 42) {
    cells.push({ day: nextDay++, dateStr: null, isCurrentMonth: false });
  }

  // 切成 6 行
  const matrix = [];
  for (let r = 0; r < 6; r++) {
    matrix.push(cells.slice(r * 7, (r + 1) * 7));
  }
  return matrix;
}

/**
 * 中文星期
 */
export const WEEKDAY_CN = ['日', '一', '二', '三', '四', '五', '六'];

/**
 * 获取一个 YYYY-MM 字符串对应的「中文年月」标题
 * @param {string} ym 如 "2026-08"
 * @returns {string} 如 "2026年8月"
 */
export function formatYMChinese(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${y}年${m}月`;
}
