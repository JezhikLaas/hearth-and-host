import { Hours } from "../logic/hours.mjs";
import { Restock } from "../logic/restock.mjs";
import { Rooms } from "../logic/rooms.mjs";
import { TavernStore } from "./tavern-store.mjs";
import { WorldClock } from "./world-clock.mjs";

/** Connects game time to opening hours, restocking and rooms. Runs on the active GM. */
export class TavernClock {
  /** Whether an automatic house should be open right now. */
  static isOpenNow(hours) {
    return Hours.isOpenAt(hours, WorldClock.minuteOfDay());
  }

  /** React to the world clock moving by `dt` seconds. */
  static tick(worldTime, dt) {
    const { secondsPerMinute, day, secondsPerDay } = WorldClock.units();
    const time = {
      before: WorldClock.minuteOfDay(worldTime - dt),
      now: WorldClock.minuteOfDay(worldTime),
      // Count minute boundaries, so many short steps (combat rounds) are not lost.
      elapsed: Math.floor(worldTime / secondsPerMinute) - Math.floor((worldTime - dt) / secondsPerMinute),
      day
    };
    return TavernStore.serialize(async () => {
      const closed = [];
      for (const { id, tavern } of TavernStore.list()) {
        let changed = Restock.tick(tavern, worldTime, secondsPerDay);
        const open = Hours.change(tavern.hours, time);
        if (open !== null && open !== tavern.open) {
          tavern.open = open;
          changed = true;
          if (!open) closed.push(id);
        }
        const bookings = Rooms.active(tavern.bookings, worldTime);
        if (bookings.length !== tavern.bookings.length) {
          tavern.bookings = bookings;
          changed = true;
        }
        if (changed) await TavernStore.write(id, tavern);
      }
      return closed;
    });
  }
}
