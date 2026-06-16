process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = 'true';
const { app, BrowserWindow, Tray, Menu, shell, ipcMain, nativeTheme } = require("electron");
const { app, BrowserWindow, Tray, Menu, shell, ipcMain, nativeTheme } = require("electron");
const path = require("path");

const isDev = process.env.NODE_ENV === "development";
const isMac = process.platform === "darwin";

let mainWindow = null;
let tray = null;
let isAlwaysOnTop = false;

/* ── 메인 창 생성 ── */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 800,
    minHeight: 600,
    title: "맞춤법 검사기",
    titleBarStyle: isMac ? "hiddenInset" : "default", // Mac: 트래픽 라이트 통합
    trafficLightPosition: { x: 16, y: 16 },
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#0a0a0a" : "#ffffff",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false, // ready-to-show 이벤트까지 숨김
    icon: path.join(__dirname, "../public/icon.png"),
  });

  // 로드
  if (isDev) {
    mainWindow.loadURL("http://localhost:5174");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  // 준비되면 부드럽게 표시
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    mainWindow.focus();
  });

  // 닫기 버튼 → 숨기기 (트레이에 상주)
  mainWindow.on("close", (e) => {
    if (!app.isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on("closed", () => { mainWindow = null; });
}

/* ── 시스템 트레이 ── */
function createTray() {
  // Mac: Template 이미지(자동 다크모드), Win: .ico
  const iconName = isMac ? "tray-icon-mac.png" : "tray-icon-win.png";
  const iconPath = path.join(__dirname, "../public", iconName);

  tray = new Tray(iconPath);
  tray.setToolTip("맞춤법 검사기");

  updateTrayMenu();

  // Mac: 클릭으로 창 토글
  tray.on("click", () => toggleWindow());
  // Windows: 더블클릭으로 창 열기
  tray.on("double-click", () => showWindow());
}

function updateTrayMenu() {
  const contextMenu = Menu.buildFromTemplate([
    {
      label: "맞춤법 검사기 열기",
      click: () => showWindow(),
    },
    { type: "separator" },
    {
      label: "항상 위에 표시",
      type: "checkbox",
      checked: isAlwaysOnTop,
      click: (item) => {
        isAlwaysOnTop = item.checked;
        if (mainWindow) mainWindow.setAlwaysOnTop(isAlwaysOnTop);
        updateTrayMenu();
      },
    },
    { type: "separator" },
    {
      label: "종료",
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(contextMenu);
}

function showWindow() {
  if (!mainWindow) createWindow();
  mainWindow.show();
  mainWindow.focus();
  if (isMac) app.dock.show();
}

function toggleWindow() {
  if (mainWindow?.isVisible()) {
    mainWindow.hide();
    if (isMac) app.dock.hide();
  } else {
    showWindow();
  }
}

/* ── 앱 메뉴 (Mac 메뉴바) ── */
function createAppMenu() {
  const template = [
    ...(isMac ? [{
      label: app.name,
      submenu: [
        { role: "about", label: "맞춤법 검사기 정보" },
        { type: "separator" },
        { role: "hide", label: "숨기기" },
        { role: "hideOthers", label: "다른 앱 숨기기" },
        { type: "separator" },
        { role: "quit", label: "종료" },
      ],
    }] : []),
    {
      label: "편집",
      submenu: [
        { role: "undo", label: "실행 취소" },
        { role: "redo", label: "다시 실행" },
        { type: "separator" },
        { role: "cut", label: "잘라내기" },
        { role: "copy", label: "복사" },
        { role: "paste", label: "붙여넣기" },
        { role: "selectAll", label: "전체 선택" },
      ],
    },
    {
      label: "보기",
      submenu: [
        {
          label: "항상 위에 표시",
          type: "checkbox",
          checked: false,
          accelerator: "CmdOrCtrl+Shift+T",
          click: (item) => {
            isAlwaysOnTop = item.checked;
            mainWindow?.setAlwaysOnTop(isAlwaysOnTop);
            updateTrayMenu();
          },
        },
        { type: "separator" },
        { role: "reload", label: "새로고침" },
        { role: "toggleDevTools", label: "개발자 도구" },
        { type: "separator" },
        { role: "resetZoom", label: "기본 크기" },
        { role: "zoomIn", label: "확대" },
        { role: "zoomOut", label: "축소" },
        { type: "separator" },
        { role: "togglefullscreen", label: "전체 화면" },
      ],
    },
    {
      label: "창",
      submenu: [
        { role: "minimize", label: "최소화" },
        ...(isMac ? [
          { type: "separator" },
          { role: "front", label: "모든 창 앞으로" },
        ] : [
          { role: "close", label: "닫기" },
        ]),
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ── IPC 핸들러 (렌더러 ↔ 메인 통신) ── */
ipcMain.handle("toggle-always-on-top", () => {
  isAlwaysOnTop = !isAlwaysOnTop;
  mainWindow?.setAlwaysOnTop(isAlwaysOnTop);
  updateTrayMenu();
  return isAlwaysOnTop;
});

ipcMain.handle("get-always-on-top", () => isAlwaysOnTop);

ipcMain.handle("minimize-window", () => mainWindow?.minimize());
ipcMain.handle("hide-window",     () => mainWindow?.hide());

/* ── 앱 생명주기 ── */
app.whenReady().then(() => {
  createWindow();
  createTray();
  createAppMenu();

  // Mac: Dock 아이콘 클릭 시 창 복원
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else showWindow();
  });
});

// 모든 창 닫혀도 앱 유지 (트레이 상주)
app.on("window-all-closed", () => {
  if (!isMac) {
    // Windows는 트레이에 계속 상주
  }
});

app.on("before-quit", () => { app.isQuitting = true; });
