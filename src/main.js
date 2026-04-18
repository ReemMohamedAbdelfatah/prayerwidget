// src/main.js
import {
  app,
  BrowserWindow,
  ipcMain,
  globalShortcut,
  Tray,
  Menu,
  session,
  shell,
  screen,
} from "electron";
import fs from "node:fs";
import path from "node:path";
import { setupLogging } from "./logger.js";

// Use __dirname directly - Vite will handle this when bundling to CJS
const isDev = !app.isPackaged;

const injectedDevServerUrl =
  typeof MAIN_WINDOW_VITE_DEV_SERVER_URL !== "undefined"
    ? MAIN_WINDOW_VITE_DEV_SERVER_URL
    : null;

function getDevServerUrl() {
  if (injectedDevServerUrl) return injectedDevServerUrl;

  const exact = process.env.MAIN_WINDOW_VITE_DEV_SERVER_URL;
  if (exact) return exact;

  // Fallback: find any Forge-provided Vite dev server URL env var.
  const key = Object.keys(process.env).find((k) =>
    k.endsWith("_VITE_DEV_SERVER_URL"),
  );
  return key ? process.env[key] : null;
}

// ------------------ LOGGER ------------------
const logger = setupLogging(isDev);

// ------------------ ICON PATH ------------------
function getIconPath() {
  const candidates = isDev
    ? [
        path.join(process.cwd(), "assets/shop/vector_mascot_clean_1.png"),
        path.join(process.cwd(), "assets/logo/logo.png"),
      ]
    : [
        path.join(
          process.resourcesPath,
          "app.asar/assets/shop/vector_mascot_clean_1.png",
        ),
        path.join(
          process.resourcesPath,
          "app/assets/shop/vector_mascot_clean_1.png",
        ),
        path.join(
          process.resourcesPath,
          "app.asar/.vite/renderer/main_window/logo/logo.png",
        ),
        path.join(
          process.resourcesPath,
          "app/.vite/renderer/main_window/logo/logo.png",
        ),
      ];

  return candidates.find((iconPath) => iconPath && fs.existsSync(iconPath));
}

// ------------------ WINDOWS ------------------
let mainWindow = null;
let miniWindow = null;
let tray = null;

function configureWindowsStartupLaunch() {
  // Enable startup only for installed Windows builds.
  if (process.platform !== "win32" || isDev) return;

  try {
    app.setLoginItemSettings({
      openAtLogin: true,
      path: process.execPath,
    });
  } catch (error) {
    logger.warn("Unable to configure startup launch", error);
  }
}

// ------------------ MAIN WINDOW ------------------
function createMainWindow() {
  const devServerUrl = getDevServerUrl();
  const screenHeight = screen.getPrimaryDisplay().workAreaSize.height;

  mainWindow = new BrowserWindow({
    width: 900,
    height: screenHeight,
    minWidth: 720,
    minHeight: 480,
    show: false,
    autoHideMenuBar: true,
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (isDev && devServerUrl) {
    mainWindow.loadURL(devServerUrl);
  } else if (!isDev) {
    mainWindow.loadFile(
      path.join(__dirname, "../renderer/main_window/index.html"),
    );
  } else {
    logger.error("No Vite dev server URL found in environment");
  }

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  mainWindow.on("close", (e) => {
    if (!app.isQuiting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

// ------------------ MINI WINDOW ------------------
function createMiniWindow() {
  if (miniWindow) return;

  const devServerUrl = getDevServerUrl();

  miniWindow = new BrowserWindow({
    width: 420,
    height: 370,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: true,
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (isDev && devServerUrl) {
    const miniUrl = new URL(devServerUrl);
    miniUrl.search = "mini=1";
    miniWindow.loadURL(miniUrl.toString());
  } else if (!isDev) {
    miniWindow.loadFile(
      path.join(__dirname, "../renderer/main_window/index.html"),
      {
        search: "mini=1",
      },
    );
  } else {
    logger.error("No Vite dev server URL found for mini window");
  }

  miniWindow.on("closed", () => {
    miniWindow = null;
  });
}

// ------------------ TRAY ------------------
function createTray() {
  tray = new Tray(getIconPath());

  const menu = Menu.buildFromTemplate([
    { label: "Open App", click: () => mainWindow?.show() },
    { label: "Mini Overlay", click: () => toggleMini() },
    { type: "separator" },
    {
      label: "Quit",
      click: () => {
        app.isQuiting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(menu);
}

// ------------------ MINI TOGGLE ------------------
function toggleMini() {
  if (!miniWindow) {
    createMiniWindow();
  } else {
    if (miniWindow.isVisible()) miniWindow.hide();
    else miniWindow.show();
  }
}

function showMini() {
  if (!miniWindow) {
    createMiniWindow();
    return;
  }

  if (!miniWindow.isVisible()) {
    miniWindow.show();
  }
}

// ------------------ IPC LOGGING ------------------
ipcMain.on("log-info", (e, msg, ...args) =>
  logger.info("[Renderer]", msg, ...args),
);
ipcMain.on("log-warn", (e, msg, ...args) =>
  logger.warn("[Renderer]", msg, ...args),
);
ipcMain.on("log-error", (e, msg, ...args) =>
  logger.error("[Renderer]", msg, ...args),
);

// ------------------ IPC WINDOW HANDLERS ------------------
ipcMain.handle("toggle-mini", () => {
  toggleMini();
  return true;
});

ipcMain.handle("show-mini", () => {
  showMini();
  return true;
});

ipcMain.handle("show-main", () => {
  if (mainWindow) mainWindow.show();
  return true;
});

ipcMain.handle("show-main-and-close-mini", () => {
  if (mainWindow) mainWindow.show();
  if (miniWindow && miniWindow.isVisible()) miniWindow.hide();
  return true;
});

ipcMain.handle("quit-app", () => {
  app.isQuiting = true;
  app.quit();
});

// Open external URLs safely (only HTTPS allowed)
ipcMain.handle("open-external", (event, url) => {
  if (typeof url === "string" && url.startsWith("https://")) {
    shell.openExternal(url);
  }
});

// ------------------ APP READY ------------------
app.whenReady().then(() => {
  configureWindowsStartupLaunch();

  session.defaultSession.setPermissionRequestHandler(
    (wc, permission, callback) => {
      if (permission === "geolocation") return callback(true);
      callback(false);
    },
  );

  createMainWindow();
  createTray();

  // Shortcuts
  globalShortcut.register("CommandOrControl+Shift+P", () => toggleMini());
});

// ------------------ QUIT BEHAVIOR ------------------
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  else mainWindow?.show();
});
