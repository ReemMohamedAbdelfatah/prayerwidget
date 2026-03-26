# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Prayer Widget is an Electron desktop application that displays Islamic prayer times using IP-based geolocation. It features a main window with full prayer times and a mini overlay mode that sits on top of other applications.

## Build System

This project uses Electron Forge with Vite for building:

- **Development**: `npm start` - Runs the app in dev mode with HMR on port 5173
- **Package**: `npm run package` - Creates distributable package
- **Make**: `npm run make` - Creates platform-specific installers (Squirrel for Windows, Zip, Deb, RPM)
- **Publish**: `npm run publish` - Publishes built artifacts
- **Lint**: `npm run lint` - Currently no linting configured

Build output locations:
- Main process: `.vite/build/main.js`
- Preload script: `.vite/build/preload.cjs`
- Renderer: `.vite/renderer/main_window/`

## Architecture

### Multi-Process Electron Architecture

The app follows Electron's multi-process architecture with three distinct processes:

1. **Main Process** ([src/main.js](src/main.js)): Manages app lifecycle, windows, tray, and IPC handlers
2. **Preload Script** ([src/preload.cjs](src/preload.cjs)): Bridges renderer and main via contextBridge (exposes `electronAPI` and `logger`)
3. **Renderer Process** ([src/renderer.js](src/renderer.js)): Handles UI logic and user interactions

### Window System

The app manages two distinct window types:

- **Main Window**: Full-featured 900x620 window showing all prayer times, controlled by `createMainWindow()` in [src/main.js:33](src/main.js#L33)
- **Mini Window**: Frameless, always-on-top 260x95 overlay showing next prayer only, controlled by `createMiniWindow()` in [src/main.js:73](src/main.js#L73)

Both windows load the same HTML ([index.html](index.html)) but render different templates based on the `?mini=1` query parameter. The renderer checks `isMini` and mounts either `tpl-normal` or `tpl-mini` template from index.html.

### IPC Communication

IPC channels exposed to renderer via `window.electronAPI`:
- `toggle-mini`: Toggle mini overlay window visibility
- `show-main`: Show the main window
- `quit-app`: Quit the entire application
- `log-info`, `log-warn`, `log-error`: Renderer logging to main process (via `window.logger`)

All handlers are implemented in [src/main.js](src/main.js) (lines 141-165) and exposed in [src/preload.cjs](src/preload.cjs).

### Prayer Time Calculation

Prayer times are calculated using the `adhan` library ([src/prayerTimes.js](src/prayerTimes.js)):

1. Location detected via IP geolocation APIs (ipapi.co, ipinfo.io fallback) in [src/location.js](src/location.js)
2. Calculation method auto-selected based on country code using `guessCalculationMethod()` in [src/location.js:78](src/location.js#L78)
3. Prayer times computed with user's coordinates and selected method via `getPrayerTimes()` in [src/prayerTimes.js:13](src/prayerTimes.js#L13)
4. Next prayer determined by comparing current time against today's prayer times
5. If all prayers passed, returns tomorrow's Fajr

### Athan (Call to Prayer)

The app plays an athan sound ([assets/SalehAlJafarawi.mp3](assets/SalehAlJafarawi.mp3)) automatically when prayer time arrives:
- Scheduled via `setTimeout()` for all remaining prayers in `scheduleAthanForAllPrayers()` in [src/renderer.js:285](src/renderer.js#L285)
- Countdown timer in `startCountdown()` checks every second if prayer time arrived (within 1 second window) in [src/renderer.js:252](src/renderer.js#L252)
- Manual test button available in main window

## Key Technical Details

### Dev vs Production Paths

The app has different path resolution in development vs production:
- Dev mode uses Vite dev server (`http://localhost:5173`)
- Production uses bundled files from `.vite/` directories
- Asset paths differ: dev uses `process.cwd()/assets`, production uses `process.resourcesPath/app/assets`
- Icon path handled by `getIconPath()` function in [src/main.js:21](src/main.js#L21)

### Logging System

Centralized logging via electron-log ([src/logger.js](src/logger.js)):
- Log file location: `%APPDATA%/Prayer Widget/logs/main.log`
- Console output verbose in dev, disabled in production
- Renderer logs forwarded to main process via IPC
- Renderer accesses logger via `window.logger` (exposed in preload)

### Window Behavior

- Main window hides on close instead of quitting (unless `app.isQuiting` flag is set)
- Tray icon provides menu access to show windows and quit
- Global shortcut: `Ctrl+Shift+P` (or `Cmd+Shift+P`) toggles mini overlay
- Mini window is frameless with custom drag regions using `-webkit-app-region: drag`

### Security Configuration

- CSP policy in [index.html:8](index.html#L8) allows localhost:5173 for Vite dev server
- Allows HTTPS connections for IP location APIs
- Context isolation enabled with preload script
- Node integration disabled for security

### Preload Script Files

The project has two preload files:
- `src/preload.js` - Incomplete ESM version (not used in build)
- `src/preload.cjs` - Complete CommonJS version with all APIs (this is what gets built)

The Vite config ([vite.preload.config.mjs:8](vite.preload.config.mjs#L8)) explicitly references `src/preload.cjs` as the entry point and outputs it as `preload.cjs`.

## UI Structure

### Main Window Template
- Located in [index.html](index.html) as `<template id="tpl-normal">`
- Includes header with greeting, date display, next prayer card, character avatar, inner peace progress bar, prayer list, and bottom navigation
- Styled in [src/index.css](src/index.css)

### Mini Window Template
- Located in [index.html](index.html) as `<template id="tpl-mini">`
- Compact 260x95px frameless overlay with next prayer info and basic controls
- Features custom drag regions for window positioning
