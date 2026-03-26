// src/logger.js
import path from "node:path";
import { app } from "electron";
import log from "electron-log";

export function setupLogging(isDev) {
  log.initialize({ preload: true });

  // Log path: %APPDATA%/YourApp/logs/main.log
  log.transports.file.resolvePathFn = () =>
    path.join(app.getPath("userData"), "logs", "main.log");

  log.transports.file.maxSize = 5 * 1024 * 1024; // 5MB rotate

  // Dev: console verbose / Prod: console off
  log.transports.console.level = isDev ? "silly" : false;
  log.transports.file.level = isDev ? "debug" : "info";

  log.info("Logger initialized");
  log.info("Log file:", log.transports.file.getFile().path);

  // Catch crashes
  process.on("uncaughtException", (err) => log.error("UNCAUGHT:", err));
  process.on("unhandledRejection", (reason) =>
    log.error("UNHANDLED REJECTION:", reason)
  );

  return log;
}
