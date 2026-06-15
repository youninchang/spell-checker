import { useState, useEffect } from "react";
import SpellChecker from "./SpellChecker.jsx";
import { Pin, Minus, X } from "lucide-react";

// Electron 환경 여부 확인
const isElectron = typeof window !== "undefined" && !!window.electronAPI;
const isMac = isElectron ? window.electronAPI.platform === "darwin" : false;

/* ── 커스텀 타이틀바 (Windows 전용, Mac은 네이티브 트래픽 라이트 사용) ── */
function TitleBar({ alwaysOnTop, onTogglePin, onMinimize, onClose }) {
  if (isMac) {
    // Mac은 hiddenInset 모드로 네이티브 트래픽 라이트 사용
    // 드래그 가능한 영역만 제공
    return (
      <div
        className="titlebar-drag flex-shrink-0 h-10 flex items-center justify-end px-4 bg-white border-b border-neutral-100"
        style={{ WebkitAppRegion: "drag" }}
      >
        <button
          onClick={onTogglePin}
          style={{ WebkitAppRegion: "no-drag" }}
          title={alwaysOnTop ? "항상 위에 고정 해제" : "항상 위에 고정"}
          className={`w-6 h-6 rounded-md flex items-center justify-center transition-all
            ${alwaysOnTop
              ? "bg-neutral-900 text-white"
              : "text-neutral-300 hover:text-neutral-600 hover:bg-neutral-100"}`}
        >
          <Pin className="w-3 h-3" />
        </button>
      </div>
    );
  }

  // Windows 커스텀 타이틀바
  return (
    <div
      className="flex-shrink-0 h-9 flex items-center justify-between bg-neutral-900 select-none"
      style={{ WebkitAppRegion: "drag" }}
    >
      {/* 앱 이름 */}
      <div className="flex items-center gap-2 px-3">
        <div className="w-4 h-4 bg-white rounded-sm flex items-center justify-center">
          <span className="text-[8px] font-black text-neutral-900">맞</span>
        </div>
        <span className="text-white text-xs font-semibold">맞춤법 검사기</span>
      </div>

      {/* 창 컨트롤 버튼 */}
      <div className="flex items-center" style={{ WebkitAppRegion: "no-drag" }}>
        {/* 핀 (Always on Top) */}
        <button
          onClick={onTogglePin}
          title={alwaysOnTop ? "항상 위에 고정 해제" : "항상 위에 고정"}
          className={`w-10 h-9 flex items-center justify-center transition-colors
            ${alwaysOnTop ? "text-yellow-400" : "text-neutral-500 hover:text-white hover:bg-neutral-700"}`}
        >
          <Pin className="w-3.5 h-3.5" />
        </button>
        {/* 최소화 */}
        <button
          onClick={onMinimize}
          className="w-10 h-9 flex items-center justify-center text-neutral-500 hover:text-white hover:bg-neutral-700 transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        {/* 닫기 (트레이로 숨김) */}
        <button
          onClick={onClose}
          className="w-10 h-9 flex items-center justify-center text-neutral-500 hover:text-white hover:bg-red-600 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ── 메인 App ── */
export default function App() {
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);

  // 초기 alwaysOnTop 상태 동기화
  useEffect(() => {
    if (isElectron) {
      window.electronAPI.getAlwaysOnTop().then(setAlwaysOnTop);
    }
  }, []);

  async function handleTogglePin() {
    if (isElectron) {
      const next = await window.electronAPI.toggleAlwaysOnTop();
      setAlwaysOnTop(next);
    }
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white">
      {/* 타이틀바 (Electron 환경에서만 표시) */}
      {isElectron && (
        <TitleBar
          alwaysOnTop={alwaysOnTop}
          onTogglePin={handleTogglePin}
          onMinimize={() => window.electronAPI.minimize()}
          onClose={() => window.electronAPI.hide()}
        />
      )}

      {/* 기존 맞춤법 검사기 UI */}
      <div className="flex-1 overflow-hidden">
        <SpellChecker />
      </div>
    </div>
  );
}
