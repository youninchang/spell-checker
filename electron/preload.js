const { contextBridge, ipcRenderer } = require("electron");

// 렌더러(React)에서 안전하게 Electron API 사용하기 위한 브릿지
contextBridge.exposeInMainWorld("electronAPI", {
  // 항상 위에 표시 토글
  toggleAlwaysOnTop: () => ipcRenderer.invoke("toggle-always-on-top"),
  getAlwaysOnTop:    () => ipcRenderer.invoke("get-always-on-top"),

  // 창 제어
  minimize: () => ipcRenderer.invoke("minimize-window"),
  hide:     () => ipcRenderer.invoke("hide-window"),

  // 플랫폼 정보
  platform: process.platform, // "darwin" | "win32"
});
