/** Pure room rules. A booking `{id, entryId, actorUuid, actorName, until}` holds one room until `until`. */
export class Rooms {
  /** @returns {object[]} Bookings that still hold a room. */
  static active(bookings, now) {
    return bookings.filter(b => b.until > now);
  }

  /** @returns {number|null} Free rooms of a menu entry; null means unlimited. */
  static free(entry, bookings, now) {
    if (entry.qty === null) return null;
    return Math.max(0, entry.qty - Rooms.active(bookings, now).filter(b => b.entryId === entry.id).length);
  }

  /**
   * World time at which a booking made now ends: the check-out time after the last night.
   * @param {object} time `now` in world seconds, `minute` of day now, `checkout` minute of day,
   *   `day` minutes per day, `secondsPerMinute`.
   */
  static until(nights, { now, minute, checkout, day, secondsPerMinute }) {
    const next = (checkout - minute + day) % day || day;
    return now + (next + (nights - 1) * day) * secondsPerMinute;
  }

  /** Nights still to come, counting a started one. */
  static nightsLeft(booking, now, secondsPerDay) {
    return Math.max(0, Math.ceil((booking.until - now) / secondsPerDay));
  }
}
