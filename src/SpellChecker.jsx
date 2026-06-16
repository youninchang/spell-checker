import { useState, useRef, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  CheckCircle2, Loader2, Sparkles, RotateCcw,
  ArrowRight, Copy, Check, FileText, Wand2,
  ChevronDown, ChevronUp, X, PenLine, SpellCheck2
} from "lucide-react";

/* ──────────────────────────────────────
   상수
────────────────────────────────────── */
const TAG_META = {
  띄어쓰기: { bg:"bg-rose-50",    text:"text-rose-700",    border:"border-rose-200",    dot:"bg-rose-400"    },
  어미:     { bg:"bg-amber-50",   text:"text-amber-700",   border:"border-amber-200",   dot:"bg-amber-400"   },
  받침:     { bg:"bg-blue-50",    text:"text-blue-700",    border:"border-blue-200",    dot:"bg-blue-400"    },
  외래어:   { bg:"bg-violet-50",  text:"text-violet-700",  border:"border-violet-200",  dot:"bg-violet-400"  },
  브랜드:   { bg:"bg-emerald-50", text:"text-emerald-700", border:"border-emerald-200", dot:"bg-emerald-400" },
  중복:     { bg:"bg-pink-50",    text:"text-pink-700",    border:"border-pink-200",    dot:"bg-pink-400"    },
  오타:     { bg:"bg-red-50",     text:"text-red-700",     border:"border-red-200",     dot:"bg-red-400"     },
  기타:     { bg:"bg-neutral-50", text:"text-neutral-600", border:"border-neutral-200", dot:"bg-neutral-400" },
};
const ALL_TAGS = ["전체","띄어쓰기","어미","받침","외래어","브랜드","중복","오타","기타"];
const LOAD_STEPS = ["규칙 기반 패턴 분석","맞춤법·문법 전범위 검토","과교정 검증 필터 적용"];

const TONE_PRESETS = [
  { id:"formal",    label:"정중한",     emoji:"🎩", desc:"상사·거래처 메일, 공식 문서" },
  { id:"polite",    label:"공손한",     emoji:"🙏", desc:"부탁·요청·감사 메시지" },
  { id:"concise",   label:"간결한",     emoji:"⚡", desc:"핵심만 짧고 명확하게" },
  { id:"friendly",  label:"친근한",     emoji:"😊", desc:"동료·팀 내부 소통" },
  { id:"persuade",  label:"설득력 있는",emoji:"💬", desc:"제안서·기획서·프레젠테이션" },
  { id:"soft",      label:"부드러운",   emoji:"🌸", desc:"민감한 상황, 거절·사과" },
];

const EXAMPLES = [
  { label:"확인중이에요",  text:"확인중이에요" },
  { label:"보여져요",      text:"가까운 순으로 보여져요" },
  { label:"사진첨부",      text:"사진첨부 (0/2)" },
  { label:"답변대기",      text:"답변대기 / 답변완료" },
  { label:"안되요·않해요", text:"안되요, 않해요" },
  { label:"받침 오류",     text:"괜찬아, 읽엇어" },
  { label:"어미 오류",     text:"할께, 할수있어" },
  { label:"단위 표기",     text:"0 개, 121 mg" },
  { label:"복합 예시",     text:"이용중일 경우 탈퇴가 불가합니다" },
  { label:"오타",          text:"개인정보 제 3자 제공 / MAMBERSHIP" },
];

const SPELL_SYSTEM = `당신은 한국어 맞춤법 교정 AI입니다.
핵심 원칙: 원문 의미·어미·문체 보존, 맞춤법·띄어쓰기 오류만 교정, 과교정 금지.
교정 범위: 띄어쓰기(의존명사·보조동사), 어미(되/돼·안/않·할게/할께), 받침, 피동 이중표현, 외래어, 오타.
응답 형식 — 순수 JSON만, 마크다운 없이:
{"issues":[{"id":1,"tag":"띄어쓰기","before":"원문 문자열","after":"교정 문자열","reason":"이유","rule":"규칙","overCorrection":false}],"correctedText":"전체 교정 텍스트"}`;

/* ──────────────────────────────────────
   IssueCard
────────────────────────────────────── */
function IssueCard({ issue, index, applied, selected, onSelect, onApply }) {
  const meta = TAG_META[issue.tag] || TAG_META["기타"];
  const [expanded, setExpanded] = useState(false);
  return (
    <Card
      onClick={() => onSelect(issue.id)}
      className={`cursor-pointer transition-all duration-150 border overflow-hidden
        ${applied ? "opacity-35 pointer-events-none" : ""}
        ${selected ? "border-neutral-800 shadow-md ring-1 ring-neutral-800/10"
                   : "border-neutral-150 hover:border-neutral-300 hover:shadow-sm"}`}
    >
      <CardContent className="p-0">
        <div className={`flex items-center justify-between px-3.5 py-2 ${meta.bg} border-b ${meta.border}`}>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
            <span className={`text-[11px] font-bold tracking-wide ${meta.text}`}>{issue.tag}</span>
          </div>
          <span className="text-[10px] text-neutral-400 font-mono font-medium">#{String(index+1).padStart(2,"0")}</span>
        </div>
        <div className="px-3.5 py-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-red-50 border border-red-100 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 line-through break-all leading-relaxed">{issue.before}</div>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-300 flex-shrink-0" />
            <div className="flex-1 bg-emerald-50 border border-emerald-100 rounded-md px-2.5 py-1.5 text-xs font-semibold text-emerald-700 break-all leading-relaxed">{issue.after}</div>
          </div>
          <button
            className="mt-2.5 w-full flex items-center justify-between text-left group"
            onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}
          >
            <span className="text-[11px] text-neutral-400 font-medium group-hover:text-neutral-600 transition-colors truncate pr-2">{issue.reason}</span>
            {expanded ? <ChevronUp className="w-3 h-3 text-neutral-300 flex-shrink-0" />
                      : <ChevronDown className="w-3 h-3 text-neutral-300 flex-shrink-0" />}
          </button>
          {expanded && (
            <div className="mt-2 space-y-1.5">
              <Separator />
              <p className="text-xs text-neutral-500 leading-relaxed pt-1">{issue.reason}</p>
              {issue.rule && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-neutral-400">규칙</span>
                  <code className="text-[10px] bg-neutral-100 text-neutral-500 px-1.5 py-0.5 rounded font-mono">{issue.rule}</code>
                </div>
              )}
            </div>
          )}
        </div>
        {!applied && (
          <div className="px-3.5 pb-3">
            <Button size="sm" variant="outline"
              className="w-full h-7 text-[11px] font-semibold border-neutral-200 text-neutral-500 hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-all"
              onClick={e => { e.stopPropagation(); onApply(issue.id); }}>
              이 항목 적용
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ──────────────────────────────────────
   StatPill
────────────────────────────────────── */
function StatPill({ value, label, accent }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-neutral-50 rounded-xl border border-neutral-100 py-3 px-2">
      <span className={`text-2xl font-black leading-none tabular-nums ${accent || "text-neutral-800"}`}>{value}</span>
      <span className="text-[10px] text-neutral-400 font-semibold mt-1.5 uppercase tracking-wide">{label}</span>
    </div>
  );
}

/* ──────────────────────────────────────
   EmptyPreview
────────────────────────────────────── */
function EmptyPreview({ text }) {
  return (
    <div className="flex flex-col items-center justify-center h-40 gap-2 select-none">
      <FileText className="w-7 h-7 text-neutral-200" />
      <p className="text-xs text-neutral-300 text-center leading-relaxed">{text}</p>
    </div>
  );
}

/* ──────────────────────────────────────
   InlineSpellEditor — 오타 강조 입력창
────────────────────────────────────── */
function InlineSpellEditor({ value, onChange, onCheck, typos, textareaRef }) {
  const [activeTypo, setActiveTypo] = useState(null);
  const [popoverPos, setPopoverPos] = useState({ x: 0, y: 0 });
  const mirrorRef = useRef(null);
  const wrapRef = useRef(null);

  // 오타가 포함된 위치별 세그먼트로 분리
  function buildSegments(text, typoList) {
    if (!typoList?.length) return [{ text, isTypo: false }];
    let result = [];
    let remaining = text;
    let offset = 0;
    const sorted = [...typoList].sort((a, b) => text.indexOf(a.before) - text.indexOf(b.before));
    const used = new Set();

    for (const typo of sorted) {
      const idx = remaining.indexOf(typo.before);
      if (idx === -1 || used.has(typo.before)) continue;
      used.add(typo.before);
      if (idx > 0) result.push({ text: remaining.slice(0, idx), isTypo: false });
      result.push({ text: typo.before, isTypo: true, typo });
      remaining = remaining.slice(idx + typo.before.length);
    }
    if (remaining) result.push({ text: remaining, isTypo: false });
    return result;
  }

  const segments = buildSegments(value, typos);

  function handleMarkClick(e, typo) {
    e.stopPropagation();
    const rect = e.target.getBoundingClientRect();
    const wrapRect = wrapRef.current?.getBoundingClientRect() || { left: 0, top: 0 };
    setPopoverPos({ x: rect.left - wrapRect.left, y: rect.top - wrapRect.top - 8 });
    setActiveTypo(prev => prev?.before === typo.before ? null : typo);
  }

  function applyTypo(typo) {
    onChange(value.replace(typo.before, typo.after));
    setActiveTypo(null);
  }

  return (
    <div ref={wrapRef} className="relative" onClick={() => setActiveTypo(null)}>
      {/* 오타 강조 오버레이 (읽기 전용 미러) */}
      {value && typos?.length > 0 && (
        <div
          ref={mirrorRef}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none rounded-xl px-3 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words overflow-hidden"
          style={{ fontFamily: "inherit", letterSpacing: "inherit", color: "transparent" }}
        >
          {segments.map((seg, i) =>
            seg.isTypo ? (
              <mark
                key={i}
                className="pointer-events-auto cursor-pointer rounded-sm"
                style={{
                  background: "transparent",
                  borderBottom: "2px solid #EF4444",
                  color: "transparent",
                  position: "relative",
                }}
                onClick={(e) => handleMarkClick(e, seg.typo)}
              >
                {seg.text}
              </mark>
            ) : (
              <span key={i}>{seg.text}</span>
            )
          )}
        </div>
      )}

      {/* 실제 입력 textarea */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onCheck(); }}
        placeholder="텍스트를 입력하세요  ·  Cmd+Enter로 맞춤법 검사  ·  글 다듬기 탭에서 문장 개선"
        rows={2}
        className="w-full min-h-[52px] max-h-[120px] resize-none text-sm leading-relaxed border border-neutral-200 rounded-xl px-3 py-3 focus:outline-none focus:ring-1 focus:ring-neutral-400 focus:border-neutral-400 bg-neutral-50 placeholder:text-neutral-300 font-[inherit]"
        style={{ caretColor: "#1A1A1A", color: typos?.length > 0 && value ? "rgba(0,0,0,0.85)" : undefined }}
      />

      {/* 오타 클릭 팝오버 */}
      {activeTypo && (
        <div
          className="absolute z-50 bg-white border border-neutral-200 rounded-xl shadow-lg p-3 min-w-[180px]"
          style={{ left: popoverPos.x, top: popoverPos.y, transform: "translateY(-100%)" }}
          onClick={e => e.stopPropagation()}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-2">교정 제안</p>
          <div className="flex items-center gap-2 mb-2.5">
            <span className="text-xs text-red-500 line-through font-medium">{activeTypo.before}</span>
            <ArrowRight className="w-3 h-3 text-neutral-300 flex-shrink-0" />
            <span className="text-xs text-emerald-600 font-bold">{activeTypo.after}</span>
          </div>
          {activeTypo.tag && (
            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-2
              ${activeTypo.tag === "띄어쓰기" ? "bg-rose-50 text-rose-600" :
                activeTypo.tag === "어미" ? "bg-amber-50 text-amber-600" :
                activeTypo.tag === "받침" ? "bg-blue-50 text-blue-600" :
                activeTypo.tag === "오타" ? "bg-red-50 text-red-600" :
                "bg-neutral-100 text-neutral-500"}`}>
              {activeTypo.tag}
            </span>
          )}
          <button
            onClick={() => applyTypo(activeTypo)}
            className="w-full text-xs font-semibold bg-neutral-900 text-white rounded-lg py-1.5 hover:bg-neutral-700 transition-colors"
          >
            적용하기
          </button>
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────────────────
   SuggestionBar — 실시간 교정 칩
────────────────────────────────────── */
function SuggestionBar({ suggestions, loading, inputLen, onApply, onDismiss }) {
  const TAG_COLOR = {
    띄어쓰기:"bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100",
    어미:    "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100",
    받침:    "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100",
    외래어:  "bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100",
    오타:    "bg-red-50 text-red-700 border-red-200 hover:bg-red-100",
    기타:    "bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100",
  };
  if (inputLen < 4) return null;
  return (
    <div className="px-5 pb-3 min-h-[36px] flex items-center">
      {loading ? (
        <div className="flex items-center gap-2">
          <Loader2 className="w-3 h-3 text-neutral-300 animate-spin flex-shrink-0" />
          <div className="flex gap-1.5">
            {[64,80,56].map((w,i) => (
              <div key={i} className="h-6 rounded-full bg-neutral-100 animate-pulse" style={{width:w}} />
            ))}
          </div>
        </div>
      ) : suggestions.length === 0 ? (
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 flex-shrink-0" />
          <span className="text-[11px] text-neutral-300 font-medium">자동 추천 없음</span>
        </div>
      ) : (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 flex-shrink-0 flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5" />추천
          </span>
          {suggestions.map((sug,i) => {
            const cls = TAG_COLOR[sug.tag] || TAG_COLOR["기타"];
            return (
              <div key={i} className={`group flex items-center gap-0 border rounded-full text-[11px] font-semibold overflow-hidden transition-all ${cls}`}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button onClick={() => onApply(sug)} className="flex items-center gap-1.5 pl-2.5 pr-2 py-1 hover:opacity-80 transition-opacity">
                      <span className="line-through opacity-50">{sug.before}</span>
                      <ArrowRight className="w-2.5 h-2.5 opacity-60 flex-shrink-0" />
                      <span>{sug.after}</span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" sideOffset={6}>
                    <p className="text-xs font-semibold">{sug.tag} 교정</p>
                    <p className="text-[11px] text-neutral-300 mt-0.5">클릭하면 즉시 적용돼요</p>
                  </TooltipContent>
                </Tooltip>
                <button onClick={() => onDismiss(sug)} className="pr-2 pl-0.5 py-1 opacity-40 hover:opacity-80 transition-opacity" aria-label="무시">
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────────────────
   RefinePanel — 글 다듬기 패널
────────────────────────────────────── */
function RefinePanel({ input }) {
  const [selectedTone, setSelectedTone] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);   // { refined, changes[] }
  const [copied, setCopied] = useState(false);
  const [useInput, setUseInput] = useState(true); // 입력창 원문 사용 여부

  async function refine(tone) {
    const text = input.trim();
    if (!text) return;
    setSelectedTone(tone.id);
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/chat", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({
          model:"claude-sonnet-4-6",
          max_tokens:1000,
          system:`당신은 한국어 글쓰기 전문 편집자입니다.
사용자의 텍스트를 요청한 톤/스타일로 다듬어 주세요.

## 다듬기 원칙
1. 원문의 핵심 의미와 정보는 반드시 보존합니다
2. 어순 재구성, 문장 분리/합치기, 어휘 교체 등을 활용합니다
3. 불필요한 중복·군더더기 표현을 제거합니다
4. 맥락에 맞게 존댓말 수준을 조정합니다
5. 너무 과하게 바꾸지 말고 자연스럽게 다듬습니다

## 톤별 가이드
- formal(정중한): 격식체, 높임말 완성, 비즈니스 문서 수준
- polite(공손한): 부탁·요청 시 완곡하고 예의 바른 표현
- concise(간결한): 핵심만, 불필요한 수식어 제거, 짧은 문장
- friendly(친근한): 딱딱함 제거, 자연스럽고 편안한 어조
- persuade(설득력 있는): 논리적 흐름, 강조 표현, 행동 유도
- soft(부드러운): 완곡 표현, 감정 배려, 거절·사과에 적합

## 응답 형식 — 순수 JSON만, 마크다운 없이:
{"refined":"다듬어진 전체 텍스트","changes":["주요 변경 사항 1","주요 변경 사항 2","주요 변경 사항 3"]}
changes는 최대 4개, 핵심 변경점만 간결하게.`,
          messages:[{ role:"user", content:`톤: ${tone.id}(${tone.label})\n\n원문:\n${text}` }],
        }),
      });
      const data = await res.json();
      const raw = data.content[0].text.trim().replace(/```json|```/g,"").trim();
      const parsed = JSON.parse(raw);
      setResult(parsed);
    } catch {
      setResult({ refined: "", changes: [] });
    } finally {
      setLoading(false);
    }
  }

  function copyResult() {
    if (!result?.refined) return;
    navigator.clipboard.writeText(result.refined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const curTone = TONE_PRESETS.find(t => t.id === selectedTone);

  return (
    <div className="flex flex-col h-full">

      {/* 톤 선택 영역 */}
      <div className="flex-shrink-0 px-4 pt-4 pb-3 border-b border-neutral-100">
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400 mb-3">톤 선택</p>
        <div className="grid grid-cols-2 gap-1.5">
          {TONE_PRESETS.map(tone => {
            const active = selectedTone === tone.id;
            return (
              <Tooltip key={tone.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => !loading && refine(tone)}
                    disabled={!input.trim() || loading}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all
                      ${active
                        ? "bg-neutral-900 border-neutral-900 text-white shadow-sm"
                        : "bg-white border-neutral-200 text-neutral-600 hover:border-neutral-400 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed"
                      }`}
                  >
                    <span className="text-base leading-none flex-shrink-0">{tone.emoji}</span>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate leading-tight ${active ? "text-white" : "text-neutral-700"}`}>
                        {tone.label}
                      </p>
                    </div>
                    {active && loading && <Loader2 className="w-3 h-3 animate-spin ml-auto flex-shrink-0 text-white/70" />}
                    {active && !loading && result && <Check className="w-3 h-3 ml-auto flex-shrink-0 text-emerald-300" />}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={4}>
                  <p className="text-xs">{tone.desc}</p>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </div>

      {/* 결과 영역 */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          {/* 로딩 */}
          {loading && (
            <div className="flex flex-col items-center justify-center h-40 gap-3">
              <div className="w-10 h-10 rounded-2xl bg-neutral-100 flex items-center justify-center">
                <PenLine className="w-4 h-4 text-neutral-400 animate-pulse" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-neutral-600">글을 다듬는 중...</p>
                <p className="text-xs text-neutral-400 mt-1">{curTone?.label} 스타일로 재구성하고 있어요</p>
              </div>
            </div>
          )}

          {/* 결과 없음 */}
          {!loading && !result && (
            <div className="flex flex-col items-center justify-center h-40 gap-2 select-none">
              <div className="w-10 h-10 rounded-2xl bg-neutral-100 flex items-center justify-center">
                <PenLine className="w-4 h-4 text-neutral-300" />
              </div>
              <p className="text-xs text-neutral-400 text-center leading-relaxed">
                {input.trim() ? "위에서 톤을 선택하면\n글을 다듬어 드려요" : "먼저 입력창에\n텍스트를 입력해 주세요"}
              </p>
            </div>
          )}

          {/* 결과 표시 */}
          {!loading && result && (
            <div className="space-y-4">
              {/* 다듬어진 텍스트 */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">{curTone?.emoji}</span>
                    <span className="text-xs font-bold text-neutral-700">{curTone?.label} 버전</span>
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon" variant="ghost"
                        className="h-6 w-6 text-neutral-400 hover:text-neutral-700"
                        onClick={copyResult}>
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left" sideOffset={4}><p className="text-xs">복사</p></TooltipContent>
                  </Tooltip>
                </div>
                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5">
                  <p className="text-sm text-neutral-700 leading-loose whitespace-pre-wrap break-words">
                    {result.refined || "다듬기 결과를 불러오지 못했습니다."}
                  </p>
                </div>
              </div>

              {/* 주요 변경 사항 */}
              {result.changes?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-neutral-400 uppercase tracking-widest mb-2">주요 변경</p>
                  <div className="space-y-1.5">
                    {result.changes.map((c, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-neutral-100 text-neutral-500 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i+1}</span>
                        <p className="text-xs text-neutral-500 leading-relaxed">{c}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 다른 톤 안내 */}
              <p className="text-[11px] text-neutral-300 text-center">다른 톤을 선택하면 다시 다듬어 드려요</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

/* ──────────────────────────────────────
   메인 컴포넌트
────────────────────────────────────── */
export default function SpellChecker() {
  const [input, setInput] = useState("");
  const [mainTab, setMainTab] = useState("spell"); // "spell" | "refine"

  // 맞춤법 검사
  const [issues, setIssues] = useState([]);
  const [corrected, setCorrected] = useState("");
  const [original, setOriginal] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadStep, setLoadStep] = useState(0);
  const [activeFilter, setActiveFilter] = useState("전체");
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [selectedId, setSelectedId] = useState(null);
  const [copiedOriginal, setCopiedOriginal] = useState(false);
  const [copiedCorrected, setCopiedCorrected] = useState(false);
  const [hasResult, setHasResult] = useState(false);

  // 실시간 추천
  const [suggestions, setSuggestions] = useState([]);
  const [sugLoading, setSugLoading] = useState(false);
  const debounceRef = useRef(null);
  const abortRef = useRef(null);
  const textareaRef = useRef(null);

  /* 로딩 스텝 */
  useEffect(() => {
    if (!loading) { setLoadStep(0); return; }
    const t = setInterval(() => setLoadStep(s => Math.min(s+1,2)), 750);
    return () => clearInterval(t);
  }, [loading]);

  /* 실시간 자동 추천 */
  useEffect(() => {
    const text = input.trim();
    if (text.length < 4) { setSuggestions([]); setSugLoading(false); return; }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setSugLoading(true);
      try {
        const res = await fetch("/api/spell", {
          method:"POST", signal:ctrl.signal,
          headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({ text }),
        });
        const parsed = await res.json();
        const sugs = (parsed.issues||[]).map(i => ({ before:i.before, after:i.after, tag:i.tag }));
        setSuggestions(sugs.filter(s => s.before && s.after && s.before!==s.after && text.includes(s.before)));
      } catch(e) { if (e.name!=="AbortError") setSuggestions([]); }
      finally { setSugLoading(false); }
    }, 900);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [input]);

  function applySuggestion(sug) {
    setInput(prev => prev.replace(sug.before, sug.after));
    setSuggestions(prev => prev.filter(s => s.before !== sug.before));
  }
  function dismissSuggestion(sug) { setSuggestions(prev => prev.filter(s => s.before !== sug.before)); }

  const filteredIssues = activeFilter === "전체" ? issues : issues.filter(i => i.tag === activeFilter);
  const tagCount = useCallback((tag) => tag==="전체" ? issues.length : issues.filter(i=>i.tag===tag).length, [issues]);

  /* 맞춤법 검사 — 부산대 맞춤법 검사기 (무료) */
  async function runCheck() {
    const text = input.trim();
    if (!text) return;
    setOriginal(text); setAppliedIds(new Set()); setSelectedId(null);
    setLoading(true); setHasResult(false); setIssues([]); setActiveFilter("전체");
    try {
      const res = await fetch("/api/spell", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ text }),
      });
      const parsed = await res.json();
      setIssues(parsed.issues || []);
      setCorrected(parsed.correctedText || text);
      setHasResult(true);
    } catch { setHasResult(true); }
    finally { setLoading(false); }
  }

  function applyOne(id) {
    const issue = issues.find(i => i.id===id);
    if (!issue || !input.includes(issue.before)) return;
    setInput(prev => prev.replace(issue.before, issue.after));
    setCorrected(prev => prev.replace(issue.before, issue.after));
    setAppliedIds(prev => new Set([...prev, id]));
  }
  function applyAll() {
    setInput(corrected); setAppliedIds(new Set(issues.map(i=>i.id)));
    setIssues([]); setHasResult(false);
  }
  function clearAll() {
    setInput(""); setIssues([]); setCorrected(""); setOriginal("");
    setHasResult(false); setAppliedIds(new Set()); setSelectedId(null); setActiveFilter("전체");
    setSuggestions([]);
  }
  function copy(text, setter) {
    navigator.clipboard.writeText(text); setter(true);
    setTimeout(() => setter(false), 1800);
  }

  const remainingCount = issues.filter(i => !appliedIds.has(i.id)).length;

  return (
    <TooltipProvider>
    <div className="h-screen flex flex-col bg-neutral-50 overflow-hidden"
      style={{ fontFamily:"'Pretendard','Apple SD Gothic Neo',-apple-system,sans-serif" }}>

      {/* ── 헤더 ── */}
      <header className="flex-shrink-0 h-12 bg-white border-b border-neutral-100 px-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-neutral-900 rounded-lg flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-sm font-bold text-neutral-800 tracking-tight">맞춤법 검사기</span>
        </div>
        <div className="flex items-center gap-3">
          {hasResult && issues.length > 0 && mainTab==="spell" && (
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
              <span className="text-xs text-neutral-500">교정 항목 <span className="font-bold text-neutral-800">{issues.length}개</span></span>
            </div>
          )}
          {hasResult && issues.length===0 && mainTab==="spell" && (
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-xs font-semibold text-emerald-600">오류 없음</span>
            </div>
          )}
        </div>
      </header>

      {/* ── 상단: 좌(메인 탭) + 우(미리보기) ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── 좌: 맞춤법 / 글 다듬기 탭 ── */}
        <Tabs value={mainTab} onValueChange={setMainTab} className="flex flex-col flex-1 overflow-hidden border-r border-neutral-100 bg-white">

          {/* 탭 헤더 */}
          <div className="flex-shrink-0 px-4 pt-3 pb-0 border-b border-neutral-100">
            <TabsList className="h-9 bg-neutral-100 rounded-lg p-1 w-auto inline-flex">
              <TabsTrigger value="spell"
                className="h-7 px-3.5 text-xs font-semibold rounded-md gap-1.5
                  data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm
                  text-neutral-500">
                <SpellCheck2 className="w-3.5 h-3.5" />
                맞춤법 검사
                {hasResult && issues.length > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 flex-shrink-0" />
                )}
              </TabsTrigger>
              <TabsTrigger value="refine"
                className="h-7 px-3.5 text-xs font-semibold rounded-md gap-1.5
                  data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm
                  text-neutral-500">
                <PenLine className="w-3.5 h-3.5" />
                글 다듬기
              </TabsTrigger>
            </TabsList>
            <div className="h-3" />
          </div>

          {/* ── 맞춤법 탭 콘텐츠 ── */}
          <TabsContent value="spell" className="flex-1 overflow-hidden mt-0 flex flex-col data-[state=inactive]:hidden">

            {/* 결과 헤더 */}
            <div className="flex-shrink-0 px-5 pt-4 pb-3 border-b border-neutral-100">
              {loading ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-neutral-400" />
                    <span className="text-sm font-semibold text-neutral-700">검사 중...</span>
                  </div>
                  <div className="space-y-1.5">
                    {LOAD_STEPS.map((s,i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className={`w-1 h-1 rounded-full transition-all ${i<loadStep?"bg-emerald-400":i===loadStep?"bg-neutral-400 animate-pulse":"bg-neutral-200"}`} />
                        <span className={`text-xs transition-colors ${i<loadStep?"text-emerald-500 line-through":i===loadStep?"text-neutral-700 font-medium":"text-neutral-300"}`}>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : !hasResult ? (
                <div className="flex items-center gap-2 text-neutral-400">
                  <FileText className="w-4 h-4" />
                  <span className="text-sm">아래에 텍스트를 입력하고 검사하세요</span>
                </div>
              ) : issues.length===0 ? (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <div>
                    <p className="text-sm font-bold text-neutral-800">교정 사항이 없습니다</p>
                    <p className="text-xs text-neutral-400 mt-0.5">입력하신 텍스트가 올바릅니다</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400 mb-1">검사 결과</p>
                    <p className="text-base font-bold text-neutral-900 tracking-tight">{issues.length}개 교정 항목 발견</p>
                  </div>
                  <div className="flex gap-2">
                    <StatPill value={issues.length} label="전체 오류" accent="text-rose-600" />
                    <StatPill value={[...new Set(issues.map(i=>i.tag))].length} label="오류 유형" />
                    <StatPill value={original.length} label="글자 수" />
                  </div>
                </div>
              )}
            </div>

            {/* 필터 탭 */}
            {hasResult && issues.length > 0 && (
              <div className="flex-shrink-0 px-4 py-2 border-b border-neutral-100 flex gap-1 flex-wrap">
                {ALL_TAGS.filter(t => t==="전체" || tagCount(t)>0).map(tag => (
                  <button key={tag} onClick={() => setActiveFilter(tag)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all
                      ${activeFilter===tag ? "bg-neutral-900 text-white border-neutral-900"
                                          : "bg-white text-neutral-500 border-neutral-200 hover:border-neutral-400"}`}>
                    {tag!=="전체" && <span className={`w-1 h-1 rounded-full ${activeFilter===tag?"bg-white/60":(TAG_META[tag]?.dot||"bg-neutral-300")}`} />}
                    {tag}
                    <span className={`text-[10px] font-bold px-1 rounded-full ${activeFilter===tag?"bg-white/20 text-white":"bg-neutral-100 text-neutral-400"}`}>
                      {tagCount(tag)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* 카드 목록 */}
            <ScrollArea className="flex-1">
              <div className="p-3 space-y-2">
                {loading ? (
                  <div className="flex flex-col items-center justify-center h-48 gap-3">
                    {[0,1,2].map(i => (
                      <div key={i} className="h-16 rounded-xl bg-neutral-100 w-full animate-pulse" style={{opacity:1-i*0.25}} />
                    ))}
                  </div>
                ) : !hasResult ? (
                  <div className="flex flex-col items-center justify-center h-56 gap-3 select-none">
                    <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center">
                      <SpellCheck2 className="w-5 h-5 text-neutral-300" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-semibold text-neutral-400">검사 대기 중</p>
                      <p className="text-xs text-neutral-300 mt-1">아래 입력창에 텍스트를 입력하세요</p>
                    </div>
                  </div>
                ) : issues.length===0 ? (
                  <div className="flex flex-col items-center justify-center h-56 gap-3 select-none">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-semibold text-neutral-600">오류 없음</p>
                      <p className="text-xs text-neutral-400 mt-1">맞춤법이 모두 정확합니다</p>
                    </div>
                  </div>
                ) : filteredIssues.length===0 ? (
                  <div className="flex flex-col items-center justify-center h-32 gap-2 text-neutral-300 select-none">
                    <p className="text-sm">이 유형의 오류가 없습니다</p>
                  </div>
                ) : (
                  filteredIssues.map((issue,idx) => (
                    <IssueCard key={issue.id} issue={issue} index={idx}
                      applied={appliedIds.has(issue.id)} selected={selectedId===issue.id}
                      onSelect={id => setSelectedId(prev => prev===id ? null : id)}
                      onApply={applyOne} />
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* ── 글 다듬기 탭 콘텐츠 ── */}
          <TabsContent value="refine" className="flex-1 overflow-hidden mt-0 data-[state=inactive]:hidden">
            <RefinePanel input={input} />
          </TabsContent>
        </Tabs>

        {/* ── 우: 미리보기 패널 ── */}
        <div className="w-[300px] flex-shrink-0 flex flex-col bg-white overflow-hidden">
          <Tabs defaultValue="original" className="flex flex-col h-full">
            <div className="flex-shrink-0 border-b border-neutral-100">
              <div className="flex items-center justify-between px-4 pt-4 pb-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">미리보기</p>
                <div className="flex items-center gap-0.5">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon" variant="ghost"
                        className="h-7 w-7 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 disabled:opacity-30"
                        onClick={() => copy(original, setCopiedOriginal)} disabled={!original}>
                        {copiedOriginal ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <FileText className="w-3.5 h-3.5" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" sideOffset={4}><p className="text-xs">원문 복사</p></TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon" variant="ghost"
                        className="h-7 w-7 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 disabled:opacity-30"
                        onClick={() => copy(corrected, setCopiedCorrected)} disabled={!corrected}>
                        {copiedCorrected ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" sideOffset={4}><p className="text-xs">교정본 복사</p></TooltipContent>
                  </Tooltip>
                </div>
              </div>
              <div className="px-4 pb-0">
                <TabsList className="w-full h-9 bg-neutral-100 rounded-lg p-1">
                  <TabsTrigger value="original"
                    className="flex-1 h-7 text-xs font-semibold rounded-md
                      data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm text-neutral-500">
                    원문
                  </TabsTrigger>
                  <TabsTrigger value="corrected" disabled={!hasResult}
                    className="flex-1 h-7 text-xs font-semibold rounded-md
                      data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm
                      text-neutral-500 disabled:opacity-40 gap-1.5">
                    교정본
                    {hasResult && issues.length>0 && <span className="w-1.5 h-1.5 rounded-full bg-rose-400 flex-shrink-0" />}
                    {hasResult && issues.length===0 && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />}
                  </TabsTrigger>
                </TabsList>
              </div>
              <div className="h-3" />
            </div>

            <TabsContent value="original" className="flex-1 overflow-hidden mt-0 data-[state=inactive]:hidden">
              <ScrollArea className="h-full">
                <div className="p-4">
                  {original ? (
                    <p className="text-sm leading-loose text-neutral-700 whitespace-pre-wrap break-words">{original}</p>
                  ) : (
                    <EmptyPreview text="검사 후 원문이 표시됩니다" />
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
            <TabsContent value="corrected" className="flex-1 overflow-hidden mt-0 data-[state=inactive]:hidden">
              <ScrollArea className="h-full">
                <div className="p-4">
                  {corrected ? (
                    <p className="text-sm leading-loose text-neutral-700 whitespace-pre-wrap break-words">{corrected}</p>
                  ) : (
                    <EmptyPreview text="검사 후 교정본이 표시됩니다" />
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            {hasResult && remainingCount>0 && (
              <div className="flex-shrink-0 p-3 border-t border-neutral-100">
                <Button className="w-full h-10 bg-neutral-900 hover:bg-neutral-700 text-white font-bold text-sm gap-2 rounded-xl"
                  onClick={applyAll}>
                  <Wand2 className="w-4 h-4" />
                  교정 {remainingCount}개 모두 적용
                </Button>
              </div>
            )}
          </Tabs>
        </div>
      </div>

      {/* ── 하단: 입력 패널 ── */}
      <div className="flex-shrink-0 bg-white border-t border-neutral-200 shadow-[0_-4px_20px_rgba(0,0,0,0.04)]">
        {/* 예시 칩 */}
        <div className="px-5 pt-3 pb-2.5 border-b border-neutral-100 bg-neutral-50/80">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">예시</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto" style={{scrollbarWidth:"none"}}>
            {EXAMPLES.map(ex => (
              <button key={ex.label} onClick={() => setInput(ex.text)}
                className="flex-shrink-0 text-[11px] px-2.5 py-1 bg-white border border-neutral-200 rounded-full text-neutral-500 font-medium hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-all whitespace-nowrap">
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        {/* 입력창 + 버튼 */}
        <div className="flex items-end gap-3 px-5 pt-3 pb-2">
          <div className="flex-1 space-y-1.5">
            <InlineSpellEditor
              value={input}
              onChange={setInput}
              onCheck={runCheck}
              typos={suggestions}
              textareaRef={textareaRef}
            />
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] text-neutral-300 tabular-nums">{input.length.toLocaleString()}자</span>
              {input.length>0 && (
                <button onClick={() => setInput("")} className="text-[10px] text-neutral-300 hover:text-neutral-500 transition-colors">지우기</button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 flex-shrink-0 pb-6">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={clearAll}
                  className="h-9 w-9 border-neutral-200 text-neutral-400 hover:text-neutral-600 rounded-xl">
                  <RotateCcw className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">전체 초기화</TooltipContent>
            </Tooltip>
            <Button onClick={runCheck} disabled={loading||!input.trim()}
              className="h-9 px-4 text-xs font-bold bg-neutral-900 hover:bg-neutral-700 text-white rounded-xl gap-1.5">
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                       : <><SpellCheck2 className="w-3.5 h-3.5" />검사</>}
            </Button>
          </div>
        </div>

        {/* 실시간 교정 칩 */}
        <SuggestionBar suggestions={suggestions} loading={sugLoading}
          inputLen={input.trim().length} onApply={applySuggestion} onDismiss={dismissSuggestion} />
      </div>

    </div>
    </TooltipProvider>
  );
}
