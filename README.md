# 맞춤법 검사기 — 데스크탑 앱

Mac / Windows 모두 지원하는 Electron 기반 맞춤법 검사기입니다.

---

## 📁 프로젝트 구조

```
spell-checker-app/
├── electron/
│   ├── main.js          # Electron 메인 프로세스 (창 관리, 트레이)
│   └── preload.js       # 보안 브릿지 (React ↔ Electron IPC)
├── src/
│   ├── App.jsx          # 타이틀바 + SpellChecker 연결
│   ├── SpellChecker.jsx # 기존 맞춤법 검사기 컴포넌트 (여기에 붙여넣기)
│   ├── main.jsx         # React 진입점
│   ├── index.css        # Tailwind + 전역 스타일
│   └── lib/
│       └── utils.js     # shadcn 유틸
├── public/
│   ├── icon.png         # 앱 아이콘 (512x512 권장)
│   ├── icon.icns        # Mac 아이콘 (아래 변환 방법 참고)
│   ├── icon.ico         # Windows 아이콘
│   ├── tray-icon-mac.png   # 트레이 아이콘 Mac (22x22, 흑백 Template)
│   └── tray-icon-win.png   # 트레이 아이콘 Win (32x32)
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── components.json
└── package.json
```

---

## 🚀 시작하기

### 1. 의존성 설치

```bash
cd spell-checker-app
npm install
```

### 2. shadcn/ui 컴포넌트 설치

```bash
npx shadcn@latest init
npx shadcn@latest add button card badge scroll-area separator tabs textarea tooltip
```

### 3. SpellChecker 컴포넌트 배치

`spell-checker.jsx` 파일(Claude Artifacts에서 받은 파일)을 아래 경로에 복사:

```
src/SpellChecker.jsx
```

그리고 파일 맨 윗줄 import 경로를 확인:
```jsx
// 이미 올바른 경로라면 변경 불필요
import { Button } from "@/components/ui/button";
```

### 4. 개발 모드 실행

```bash
npm run dev
```

Vite 서버(포트 5173) + Electron 창이 함께 열립니다.

---

## 📦 배포용 빌드

### Mac (.dmg)

```bash
npm run dist:mac
```

`dist-electron/` 폴더에 `.dmg` 파일 생성됩니다.

### Windows (.exe 설치파일)

```bash
npm run dist:win
```

`dist-electron/` 폴더에 NSIS 설치 파일(`.exe`) 생성됩니다.

### Mac + Windows 동시

```bash
npm run dist:all
```

> ⚠️ **주의**: Mac에서 Windows 빌드는 cross-compile 제한으로 `.exe`가 아닌 `.zip`으로 나올 수 있습니다.
> Windows 빌드는 Windows 환경에서 하는 걸 권장합니다.

---

## 🖼️ 아이콘 만들기

### Mac `.icns` 변환 (Mac 터미널)

```bash
# 512x512 PNG → icns
mkdir icon.iconset
sips -z 512 512 icon.png --out icon.iconset/icon_512x512.png
sips -z 256 256 icon.png --out icon.iconset/icon_256x256.png
sips -z 128 128 icon.png --out icon.iconset/icon_128x128.png
sips -z 64 64   icon.png --out icon.iconset/icon_64x64.png
sips -z 32 32   icon.png --out icon.iconset/icon_32x32.png
sips -z 16 16   icon.png --out icon.iconset/icon_16x16.png
iconutil -c icns icon.iconset
# → icon.icns 생성됨
```

### Windows `.ico` 변환

온라인 도구 사용: https://convertio.co/png-ico/
(256x256 PNG → .ico)

### 트레이 아이콘

- Mac: 22×22 흑백 PNG (파일명에 `Template` 포함 시 자동 다크모드 대응)
- Windows: 32×32 컬러 PNG

---

## ✨ 주요 기능

| 기능 | 단축키 |
|------|--------|
| 맞춤법 검사 | `Cmd/Ctrl + Enter` |
| 항상 위에 고정 | `Cmd/Ctrl + Shift + T` (메뉴) 또는 핀 버튼 |
| 창 숨기기 | 닫기 버튼 (트레이에 상주) |
| 완전 종료 | 트레이 우클릭 → 종료 |

---

## 🔧 팀 배포 방법

빌드 후 생성된 파일을 팀 드라이브나 Slack으로 공유:

- **Mac**: `dist-electron/맞춤법 검사기-1.0.0.dmg`
- **Windows**: `dist-electron/맞춤법 검사기 Setup 1.0.0.exe`

수신자는 파일을 받아 설치만 하면 됩니다. 별도 서버나 계정 불필요.

---

## 💰 비용

| 항목 | 비용 |
|------|------|
| Electron | 무료 (오픈소스) |
| electron-builder | 무료 (오픈소스) |
| 팀 내부 배포 | 무료 (파일 공유) |
| App Store 등록 | 선택사항 (팀 내부 배포 시 불필요) |

---

## ❓ 자주 묻는 문제

**Q. Mac에서 "개발자를 확인할 수 없습니다" 오류**
```
시스템 환경설정 → 보안 및 개인 정보 보호 → "확인 없이 열기"
또는: xattr -cr /Applications/맞춤법\ 검사기.app
```

**Q. Windows에서 "Windows가 PC를 보호했습니다" 경고**
```
"추가 정보" 클릭 → "실행" 버튼 클릭
(코드 서명 없는 내부 앱에서 정상적으로 나타나는 경고)
```
