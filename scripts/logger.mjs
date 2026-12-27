import { MODULE_ID } from "./constants.mjs";

/** Console logger that prefixes every message with the module id. */
export class Logger {
  static info(...args) { console.info(`${MODULE_ID} |`, ...args); }
  static warn(...args) { console.warn(`${MODULE_ID} |`, ...args); }
  static error(...args) { console.error(`${MODULE_ID} |`, ...args); }
}
