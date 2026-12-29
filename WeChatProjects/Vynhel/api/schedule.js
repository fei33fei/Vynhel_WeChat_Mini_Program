/**
 * 日程 API
 */
import config from '~/config';
import { getMockScheduleByMonthRange } from '~/mock/portfolio';

function getDb() {
  return wx.cloud && wx.cloud.database ? wx.cloud.database() : null;
}

function shouldUseMock() {
  return config.useMock || !config.cloudEnvId || !wx.cloud;
}

/**
 * 拉取一段月份范围内的日程记录
 * @param {string} startYM 形如 "2026-08"
 * @param {string} endYM 形如 "2026-10"
 * @returns {Promise<Array<{_id, date, city, slots, available, note}>>}
 */
export function getScheduleByMonthRange(startYM, endYM) {
  if (shouldUseMock()) return getMockScheduleByMonthRange(startYM, endYM);

  const db = getDb();
  const _ = db.command;
  const startDate = `${startYM}-01`;
  const endYearMonth = endYM.split('-');
  const endDateObj = new Date(Number(endYearMonth[0]), Number(endYearMonth[1]), 0);
  const endDate = `${endYM}-${String(endDateObj.getDate()).padStart(2, '0')}`;

  return db.collection('schedule')
    .where({
      date: _.gte(startDate).and(_.lte(endDate)),
    })
    .get()
    .then((res) => {
      const list = res.data || [];
      return list.map((item) => ({
        ...item,
        slots: Array.isArray(item.slots)
          ? item.slots
          : String(item.slots || '').split(',').map((s) => s.trim()).filter(Boolean),
      }));
    });
}
