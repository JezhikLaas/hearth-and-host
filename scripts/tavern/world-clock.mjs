/** Units of the world's calendar. */
export class WorldClock {
  static units() {
    const days = game.time.calendar?.days ?? {};
    const secondsPerMinute = days.secondsPerMinute ?? 60;
    const minutesPerHour = days.minutesPerHour ?? 60;
    const day = (days.hoursPerDay ?? 24) * minutesPerHour;
    return { secondsPerMinute, minutesPerHour, day, secondsPerDay: day * secondsPerMinute };
  }

  static minuteOfDay(worldTime = game.time.worldTime) {
    const time = game.time.calendar.timeToComponents(worldTime);
    return time.hour * WorldClock.units().minutesPerHour + time.minute;
  }
}
