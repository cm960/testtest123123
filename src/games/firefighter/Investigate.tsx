import { useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";

/* ---------- 단서 ---------- */
type Clue = { id: string; name: string; x: number; y: number; zoom: string; obs: string; mean: string };
const clues: Clue[] = [
  { id: "pan", name: "가스레인지 냄비", x: 20, y: 54, zoom: "🍳", obs: "냄비 안이 새까맣고 기름 찌꺼기가 눌어붙었어요. 가스 손잡이는 '켜짐'에 있어요.", mean: "기름이 올려진 채 불이 켜져 있었어요." },
  { id: "wall", name: "냄비 위 벽", x: 16, y: 14, zoom: "🔺", obs: "냄비 바로 위부터 그을음이 V자로 넓게 퍼져 천장까지 올라갔어요. 이 집에서 제일 심하게 탔어요.", mean: "불은 V자의 뾰족한 아래쪽, 즉 냄비에서 시작했어요." },
  { id: "curtain", name: "창가 커튼", x: 77, y: 26, zoom: "🪟", obs: "커튼은 위쪽만 탔고 아래쪽은 멀쩡해요. 바닥엔 탄 자국이 없어요.", mean: "불이 천장을 타고 와서 위에서 옮겨붙었어요. 여기서 시작한 게 아니에요." },
  { id: "fridge", name: "냉장고", x: 60, y: 44, zoom: "🧊", obs: "가스레인지 쪽 옆면만 그을렸고 안쪽 음식은 멀쩡해요.", mean: "옆에서 온 열에 그을린 것뿐이에요." },
  { id: "candle", name: "식탁 위 초", x: 86, y: 62, zoom: "🕯️", obs: "심지가 하얀 새것이에요. 녹아내린 자국이 없어요.", mean: "한 번도 켜지 않았어요. 원인이 아니에요." },
  { id: "plug", name: "바닥 멀티탭", x: 43, y: 84, zoom: "🔌", obs: "플러그가 뽑혀 있고 플라스틱이 녹지 않았어요. 차단기도 내려가지 않았어요.", mean: "전기 불이었다면 녹거나 차단기가 내려갔을 거예요." },
];
const witness = { id: "witness", name: "집주인 이야기", obs: "\"기름 두르고 전 부치다가 전화가 와서 거실에 잠깐 나갔어요. 5분쯤? 돌아오니 연기가…\"", mean: "기름 냄비를 불 위에 두고 자리를 비웠어요." };
const NEED = 4;

/* ---------- 추리 ---------- */
type Q = { key: "where" | "why" | "how"; q: string; opts: { t: string; ok: boolean; by: string; via: string }[] };
const questions: Q[] = [
  {
    key: "where",
    q: "① 불은 어디서 시작됐을까?",
    opts: [
      { t: "가스레인지 냄비", ok: true, by: "냄비 위 벽의 V자 그을음이 냄비를 가리켜요.", via: "wall" },
      { t: "창가 커튼", ok: false, by: "커튼은 위쪽만 탔어요. 시작점이면 아래부터 탔을 거예요.", via: "curtain" },
      { t: "바닥 멀티탭", ok: false, by: "플러그가 뽑혀 있고 녹지도 않았어요.", via: "plug" },
      { t: "식탁 위 초", ok: false, by: "심지가 새것, 켠 적이 없어요.", via: "candle" },
    ],
  },
  {
    key: "why",
    q: "② 왜 불이 났을까?",
    opts: [
      { t: "기름을 올려 둔 채 자리를 비워 과열됐다", ok: true, by: "냄비에 기름 찌꺼기, 손잡이는 켜짐, 집주인이 5분 자리를 비웠어요.", via: "pan" },
      { t: "전기 합선", ok: false, by: "멀티탭은 뽑혀 있었고 차단기도 멀쩡했어요.", via: "plug" },
      { t: "촛불이 쓰러졌다", ok: false, by: "초는 켠 적이 없어요.", via: "candle" },
      { t: "냉장고가 터졌다", ok: false, by: "냉장고는 겉만 그을렸어요.", via: "fridge" },
    ],
  },
  {
    key: "how",
    q: "③ 불은 어떻게 번졌을까?",
    opts: [
      { t: "벽을 타고 천장으로 → 커튼에 옮겨붙음", ok: true, by: "V자 그을음이 천장까지 가고, 커튼은 위쪽만 탔어요.", via: "wall" },
      { t: "바닥을 따라 멀티탭 → 커튼 아래로", ok: false, by: "바닥엔 탄 자국이 없고 커튼 아래는 멀쩡해요.", via: "curtain" },
      { t: "냉장고 안에서 터져 사방으로", ok: false, by: "냉장고 안은 멀쩡했어요.", via: "fridge" },
    ],
  },
];

/* ---------- 주방 그림 ---------- */
function Kitchen({ seen }: { seen: string[] }) {
  const dim = (id: string) => (seen.includes(id) ? 1 : 0.92);
  return (
    <svg viewBox="0 0 400 300" className="block h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="soot" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#15161C" stopOpacity=".95" />
          <stop offset=".7" stopColor="#15161C" stopOpacity=".55" />
          <stop offset="1" stopColor="#15161C" stopOpacity=".25" />
        </linearGradient>
        <linearGradient id="charTop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#15161C" stopOpacity=".95" />
          <stop offset=".45" stopColor="#15161C" stopOpacity=".5" />
          <stop offset=".6" stopColor="#15161C" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="fridgeSoot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#15161C" stopOpacity=".7" />
          <stop offset=".5" stopColor="#15161C" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* 벽·바닥 */}
      <rect width="400" height="205" fill="#EADDC7" />
      {Array.from({ length: 10 }).map((_, i) => (
        <line key={i} x1={i * 44} y1="0" x2={i * 44} y2="205" stroke="#D9C8AC" strokeWidth="2" />
      ))}
      {[70, 140].map((y) => (
        <line key={y} x1="0" y1={y} x2="400" y2={y} stroke="#D9C8AC" strokeWidth="2" />
      ))}
      <rect y="205" width="400" height="95" fill="#B08A62" />
      {[225, 250, 275].map((y) => (
        <line key={y} x1="0" y1={y} x2="400" y2={y} stroke="#8F6E4B" strokeWidth="2" />
      ))}
      {/* 천장 그을음 (전체) */}
      <rect width="400" height="40" fill="url(#charTop)" opacity=".8" />
      {/* 냉장고 */}
      <g opacity={dim("fridge")}>
        <rect x="212" y="58" width="62" height="172" rx="6" fill="#D7DCE6" stroke="#1B2559" strokeWidth="3" />
        <line x1="212" y1="125" x2="274" y2="125" stroke="#1B2559" strokeWidth="3" />
        <rect x="262" y="80" width="5" height="30" rx="2" fill="#1B2559" />
        <rect x="262" y="140" width="5" height="40" rx="2" fill="#1B2559" />
        <rect x="212" y="58" width="62" height="172" rx="6" fill="url(#fridgeSoot)" />
      </g>
      {/* 창문 + 커튼 */}
      <g opacity={dim("curtain")}>
        <rect x="292" y="40" width="88" height="90" fill="#BFE3FF" stroke="#6B5B4A" strokeWidth="6" />
        <line x1="336" y1="40" x2="336" y2="130" stroke="#6B5B4A" strokeWidth="4" />
        <line x1="292" y1="85" x2="380" y2="85" stroke="#6B5B4A" strokeWidth="4" />
        <path d="M284 34 h34 v110 q-17 8 -34 0 z" fill="#E8734A" />
        <path d="M284 34 h34 v110 q-17 8 -34 0 z" fill="url(#charTop)" />
        <path d="M286 36 q6 -10 12 0 t12 0 t10 0" fill="none" stroke="#1B2559" strokeWidth="2" />
      </g>
      {/* 식탁 + 초 */}
      <g opacity={dim("candle")}>
        <rect x="300" y="190" width="94" height="12" rx="3" fill="#8B5A2B" stroke="#1B2559" strokeWidth="2" />
        <rect x="308" y="202" width="8" height="60" fill="#6B4423" />
        <rect x="378" y="202" width="8" height="60" fill="#6B4423" />
        <rect x="338" y="162" width="14" height="28" rx="2" fill="#FFF8E7" stroke="#1B2559" strokeWidth="2" />
        <line x1="345" y1="162" x2="345" y2="156" stroke="#1B2559" strokeWidth="2" />
        <ellipse cx="345" cy="191" rx="14" ry="4" fill="#C9A66B" />
      </g>
      {/* 조리대 + 가스레인지 */}
      <g opacity={dim("pan")}>
        <rect x="128" y="172" width="78" height="60" fill="#9A6B3E" stroke="#1B2559" strokeWidth="3" />
        <rect x="26" y="165" width="104" height="67" rx="3" fill="#4C5270" stroke="#1B2559" strokeWidth="3" />
        <rect x="26" y="160" width="104" height="10" fill="#2E3350" stroke="#1B2559" strokeWidth="3" />
        {[45, 75, 105].map((x) => (
          <circle key={x} cx={x} cy="200" r="6" fill="#1B2559" />
        ))}
        <circle cx="45" cy="200" r="3" fill="#E0412E" />
        {/* 냄비 */}
        <ellipse cx="80" cy="158" rx="30" ry="9" fill="#101216" stroke="#1B2559" strokeWidth="3" />
        <path d="M110 157 l26 -8" stroke="#1B2559" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="80" cy="156" rx="20" ry="4" fill="#3A2A1A" />
      </g>
      {/* V자 그을음 */}
      <g opacity={dim("wall")}>
        <polygon points="80,150 -20,0 180,0" fill="url(#soot)" />
        <polygon points="80,150 20,0 140,0" fill="#15161C" opacity=".55" />
        <ellipse cx="60" cy="60" rx="18" ry="30" fill="#15161C" opacity=".35" />
        <ellipse cx="105" cy="45" rx="14" ry="26" fill="#15161C" opacity=".3" />
      </g>
      {/* 멀티탭 */}
      <g opacity={dim("plug")}>
        <path d="M172 232 q0 20 -10 24" fill="none" stroke="#1B2559" strokeWidth="3" />
        <rect x="150" y="252" width="56" height="12" rx="3" fill="#F6F6F6" stroke="#1B2559" strokeWidth="2" />
        {[160, 176, 192].map((x) => (
          <g key={x}>
            <circle cx={x - 3} cy="258" r="1.5" fill="#1B2559" />
            <circle cx={x + 3} cy="258" r="1.5" fill="#1B2559" />
          </g>
        ))}
        <rect x="126" y="262" width="14" height="10" rx="2" fill="#E8E8E8" stroke="#1B2559" strokeWidth="2" />
        <path d="M133 272 q-6 10 -14 8" fill="none" stroke="#1B2559" strokeWidth="2" />
      </g>
      {/* 바닥 그을음 없음 표시용 물웅덩이 */}
      <ellipse cx="90" cy="268" rx="40" ry="8" fill="#6FA8DC" opacity=".5" />
    </svg>
  );
}

/* ---------- 단계 ---------- */
export default function Investigate({ change, note, done, mem }: StageProps) {
  const [seen, setSeen] = useState<string[]>([]);
  const [zoom, setZoom] = useState<(Clue | typeof witness) | null>(null);
  const [phase, setPhase] = useState<"scene" | "deduce" | "end">("scene");
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);

  const look = (c: Clue | typeof witness) => {
    setZoom(c);
    if (!seen.includes(c.id)) {
      setSeen([...seen, c.id]);
      change({ hp: -1 });
    }
  };

  const q = questions[qi];
  const choose = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    const o = q.opts[k];
    if (o.ok) {
      setRight((r) => r + 1);
      change({ perf: 4 });
    } else change({ perf: -3, stress: 3 });
  };
  const nextQ = () => {
    setPicked(null);
    if (qi + 1 >= questions.length) {
      const r = right;
      mem.fireCause = "주방 기름 냄비";
      if (r === 3) note("good", "단서를 모아 화재 원인을 정확히 추리했어요: 자리를 비운 기름 냄비.");
      else if (r <= 1) note("bad", "화재 원인 추리가 단서와 맞지 않아 조사관이 다시 조사했어요.");
      setPhase("end");
    } else setQi(qi + 1);
  };

  const clueName = (id: string) => (id === "witness" ? witness.name : clues.find((c) => c.id === id)?.name ?? "");

  if (phase === "end") {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={right === 3 ? "good" : right === 2 ? "info" : "bad"} title={right === 3 ? "명탐정 소방관!" : `3문제 중 ${right}개 추리 성공`} emoji="🕵️">
          결론: 기름 냄비를 불 위에 둔 채 자리를 비워 과열 → 벽을 타고 천장으로 → 커튼에 옮겨붙음.
        </Result>
        <Callout title="실제로는 이래요">불이 시작된 곳은 가장 심하게 타고, 그 위로 그을음이 V자로 번져요. 화재 조사는 이런 자국과 목격자 이야기를 맞춰 보며 원인을 찾아요. 집에서는 기름 요리 중 자리를 비우지 않는 게 제일 중요해요.</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          소방서로 복귀하기
        </Btn>
      </div>
    );
  }

  if (phase === "deduce") {
    const o = picked === null ? null : q.opts[picked];
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[#1B2559]/70">
          추리 {qi + 1} / {questions.length}
        </p>
        <Panel className="bg-[#FFFDF2]">
          <p className="text-xs font-bold text-[#1B2559]/60">🗒️ 내 수첩의 단서</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {seen.map((id) => (
              <li key={id} className="rounded-lg border border-[#1B2559]/40 bg-white px-2 py-0.5 text-xs font-semibold">
                {clueName(id)}
              </li>
            ))}
          </ul>
        </Panel>
        <h3 className="text-xl font-bold">{q.q}</h3>
        <div className="grid gap-3">
          {q.opts.map((op, k) => {
            const isP = picked === k;
            return (
              <Btn key={op.t} tone={isP ? "on" : "plain"} disabled={picked !== null} onClick={() => choose(k)} className={`text-left ${picked !== null && !isP ? "opacity-40" : ""} ${isP ? "!opacity-100" : ""}`}>
                {op.t}
              </Btn>
            );
          })}
        </div>
        {o && (
          <>
            <Result tone={o.ok ? "good" : "bad"} title={o.ok ? "단서와 맞아요!" : "단서와 어긋나요"} emoji={o.ok ? "🔎" : "❌"}>
              <span className="font-semibold">[{clueName(o.via)}]</span> {o.by}
              {!seen.includes(o.via) && <span className="mt-1 block text-sm opacity-90">이 단서는 현장에서 안 봤어요. 꼼꼼히 보면 더 쉬워요.</span>}
            </Result>
            <Btn tone="primary" onClick={nextQ} className="self-end">
              {qi + 1 >= questions.length ? "결론 내리기" : "다음 추리"}
            </Btn>
          </>
        )}
      </div>
    );
  }

  const ready = seen.length >= NEED;
  return (
    <div className="flex flex-col gap-3">
      <p className="font-bold">🔍 돋보기 자리를 눌러 단서를 모아요 ({seen.length} / {clues.length + 1})</p>

      <div className="relative overflow-hidden rounded-3xl border-2 border-[#1B2559] shadow-[4px_4px_0_#1B2559]" style={{ aspectRatio: "4 / 3" }}>
        <Kitchen seen={seen} />
        {clues.map((c) => {
          const did = seen.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => look(c)}
              aria-label={`${c.name} 살펴보기`}
              className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]`}
              style={{ left: `${c.x}%`, top: `${c.y}%` }}
            >
              <span className={`grid size-10 place-items-center rounded-full border-2 text-xl shadow-[2px_2px_0_#1B2559] ${did ? "border-[#1E8E55] bg-[#1E8E55] text-white" : "animate-pulse border-[#1B2559] bg-[#FFD54A]"}`} aria-hidden>
                {did ? "✓" : "🔍"}
              </span>
              <span className="mt-0.5 rounded-md bg-[#1B2559]/85 px-1.5 py-0.5 text-[10px] font-bold text-white">{c.name}</span>
            </button>
          );
        })}
        <span className="absolute right-2 bottom-2 rounded-md bg-[#1B2559]/80 px-2 py-0.5 text-xs font-bold text-white">3층 주방 · 진압 후</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Btn onClick={() => look(witness)} className={`px-3 py-2 text-sm ${seen.includes("witness") ? "opacity-60" : ""}`}>
          🗣️ 집주인 이야기 듣기{seen.includes("witness") && " ✓"}
        </Btn>
        <Btn tone="primary" onClick={() => setPhase("deduce")} disabled={!ready}>
          {ready ? "🕵️ 추리 시작" : `단서 ${NEED - seen.length}개 더 모으기`}
        </Btn>
      </div>

      {zoom && (
        <Panel key={zoom.id} className="slide-in">
          <div className="flex gap-4">
            <div className="grid size-20 shrink-0 place-items-center rounded-2xl border-2 border-[#1B2559] bg-[#F3F0E8] text-5xl" aria-hidden>
              {"zoom" in zoom ? zoom.zoom : "🗣️"}
            </div>
            <div className="min-w-0">
              <p className="font-bold">{zoom.name}</p>
              <p className="mt-1 leading-relaxed break-keep">{zoom.obs}</p>
              <p className="mt-1 text-sm font-semibold text-[#3A7BFF] break-keep">→ {zoom.mean}</p>
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}
