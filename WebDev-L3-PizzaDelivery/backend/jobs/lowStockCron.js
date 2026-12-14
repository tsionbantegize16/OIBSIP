const cron = require("node-cron");
const env = require("../config/env");
const { checkAndSendLowStockAlerts } = require("../services/inventoryService");

const DEFAULT_SCHEDULE = "0 */1 * * *"; // every hour, on the hour

let task = null;
let running = false;

const runCheck = async () => {
  if (running) return; // skip if the previous run is still going
  running = true;
  try {
    const r = await checkAndSendLowStockAlerts();
    if (r.lowStockCount === 0) {
      console.log("[cron] Low-stock check: all ingredients above threshold");
    } else {
      console.log(
        `[cron] Low-stock check: ${r.lowStockCount} item(s) low - alert ${
          r.alertSent ? `sent to ${r.recipient}${r.preview ? " (dev preview)" : ""}` : `NOT sent (${r.error})`
        }`
      );
    }
  } catch (err) {
    // Never let a cron failure crash the server.
    console.error("[cron] Low-stock check failed:", err.message);
  } finally {
    running = false;
  }
};

/** Starts the low-stock alert job. Call after the DB is connected. */
const startLowStockCron = () => {
  if (task) return task;

  let schedule = env.CRON_SCHEDULE;
  if (!cron.validate(schedule)) {
    console.warn(`[cron] Invalid CRON_SCHEDULE "${schedule}" - using "${DEFAULT_SCHEDULE}"`);
    schedule = DEFAULT_SCHEDULE;
  }

  task = cron.schedule(schedule, runCheck, { name: "low-stock-alerts" });
  console.log(`[cron] Low-stock alerts scheduled: "${schedule}"`);
  return task;
};

const stopLowStockCron = () => {
  if (task) task.stop();
  task = null;
};

module.exports = { startLowStockCron, stopLowStockCron, runCheck };
