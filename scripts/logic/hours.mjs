/** Pure opening-hour rules. Times are minutes since midnight of the game world. */
export class Hours {
  /** @returns {number|null} Minutes for "HH:MM", or null. */
  static parse(text) {
    const match = /^(\d{1,2}):(\d{2})/.exec(text ?? "");
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  }

  static isAuto(hours) {
    return !!hours?.auto && Hours.parse(hours.from) !== null && Hours.parse(hours.to) !== null;
  }

  /** Open from `from` up to but not including `to`; may span midnight. Equal times mean always open. */
  static isOpenAt(hours, minute) {
    const from = Hours.parse(hours.from);
    const to = Hours.parse(hours.to);
    if (from === to) return true;
    return from < to ? minute >= from && minute < to : minute >= from || minute < to;
  }

  /**
   * The open state the schedule dictates after time moved, or null if nothing changes.
   * Only passing an opening or closing time counts, so a manual toggle lasts until then.
   * @param {object} time `before` and `now` minute of day, `elapsed` minutes, `day` minutes per day.
   */
  static change(hours, { before, now, elapsed, day }) {
    if (!Hours.isAuto(hours) || !elapsed) return null;
    const passed = text => {
      const distance = (Hours.parse(text) - before + day) % day;
      return distance > 0 && distance <= elapsed;
    };
    if (elapsed < 0 || elapsed >= day || passed(hours.from) || passed(hours.to)) return Hours.isOpenAt(hours, now);
    return null;
  }
}
