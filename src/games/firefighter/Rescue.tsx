import { useEffect, useRef, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { SirenBar } from "./Fx";

const COLS = 4;
const ROWS = 3;
const N = COLS * ROWS;
const EXIT = (ROWS - 1) * COLS; // 왼쪽 아래
const ALARM = 30;
const MAX_AIR = 120;
const SPREAD_MS = 9000;
const BREATH_MS = 5000;
const MAX_FIRES = 5;

type G = {
  fire: number[];
  people: (string | null)[];
  seen: boolean[];
  heard: boolean[];
  pos: number;
  carry: string | null;
  air: number;
  saved: string[];
  outs: number;
  msg: { tone: "good" | "bad" | "info"; title: string; text?: string } | null;
  over: null | "exit" | "out";
  quake: number;
};

const rc = (i: number) => [Math.floor(i / COLS), i % COLS] as const;
function neighbors(i: number) {
  const [r, c] = rc(i);
  const n: number[] = [];
  if (r > 0) n.push(i - COLS);
  if (r < ROWS - 1) n.push(i + COLS);
  if (c > 0) n.push(i - 1);
  if (c < COLS - 1) n.push(i + 1);
  return n;
}
const isAdj = (a: number, b: number) => neighbors(a).includes(b);
/** 대각선까지 주위 8칸 */
function around(i: number) {
  const [r, c] = rc(i);
  const n: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) n.push(rr * COLS + cc);
    }
  return n;
}
function dirName(from: number, to: number) {
  const [fr, fc] = rc(from);
  const [tr, tc] = rc(to);
  const v = tr < fr ? "위" : tr > fr ? "아래" : "";
  const h = tc < fc ? "왼쪽" : tc > fc ? "오른쪽" : "";
  return v && h ? `${h} ${v}` : v ? `${v}쪽` : h;
}

function makeGame(): G {
  const near = new Set([EXIT, ...neighbors(EXIT)]);
  const cells = shuffle(Array.from({ length: N }, (_, i) => i).filter((i) => !near.has(i)));
  const fire = Array(N).fill(0);
  cells.slice(0, 3).forEach((i, k) => (fire[i] = k === 0 ? 2 : pick([1, 2])));
  const people: (string | null)[] = Array(N).fill(null);
  const spots = shuffle(Array.from({ length: N }, (_, i) => i).filter((i) => i !== EXIT && fire[i] === 0));
  ["🧒", "👵", "🧑"].forEach((p, k) => (people[spots[k]] = p));
  const seen = Array(N).fill(false);
  seen[EXIT] = true;
  return { fire, people, seen, heard: Array(N).fill(false), pos: EXIT, carry: null, air: MAX_AIR, saved: [], outs: 0, msg: null, over: null, quake: 0 };
}

export default function Rescue({ change, note, done, mem }: StageProps) {
  const gRef = useRef<G>(null as unknown as G);
  if (!gRef.current) gRef.current = makeGame();
  const [g, setG] = useState<G>(gRef.current);
  const put = (n: G) => {
    gRef.current = n;
    setG(n);
  };
  const endedRef = useRef(false);

  // 불이 천천히 번져요
  useEffect(() => {
    if (g.over) return;
    const t = window.setInterval(() => {
      const cur = gRef.current;
      if (cur.over) return;
      const fires = cur.fire.map((f, i) => (f > 0 ? i : -1)).filter((i) => i >= 0);
      const canIgnite = (i: number) => cur.fire[i] === 0 && !cur.people[i] && i !== cur.pos && i !== EXIT;
      const fire = [...cur.fire];
      const growable = fires.filter((i) => fire[i] < 2);
      const spreadFrom = fires.filter((i) => neighbors(i).some(canIgnite));
      let text = "";
      if (spreadFrom.length && fires.length < MAX_FIRES && (Math.random() < 0.6 || !growable.length)) {
        const from = pick(spreadFrom);
        const to = pick(neighbors(from).filter(canIgnite));
        fire[to] = 1;
        text = "불이 옆방으로 번졌어요!";
      } else if (growable.length) {
        fire[pick(growable)] = 2;
        text = "불길이 더 세졌어요!";
      } else return;
      put({ ...cur, fire, quake: Date.now(), msg: { tone: "bad", title: text, text: "서둘러요!" } });
    }, SPREAD_MS);
    return () => window.clearInterval(t);
  }, [g.over]);

  // 가만히 있어도 숨은 쉬어요: 공기가 조금씩 줄어요
  useEffect(() => {
    if (g.over) return;
    const t = window.setInterval(() => {
      const cur = gRef.current;
      if (cur.over) return;
      const air = cur.air - 1;
      if (air <= 0) finish({ ...cur, air: 0, over: "out" });
      else put({ ...cur, air });
    }, BREATH_MS);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.over]);

  const finish = (n: G) => {
    put(n);
    if (endedRef.current) return;
    endedRef.current = true;
    mem.rescued = n.saved.length;
    const left = 3 - n.saved.length;
    if (n.over === "out") {
      change({ hp: -15, perf: -10, stress: 10 });
      note("bad", "공기가 다 떨어져 동료가 나를 끌어내야 했어요. 공기량을 늘 확인해야 해요.");
    } else if (n.saved.length > 0 || n.air <= ALARM) {
      change({ stress: -3 });
      if (n.air <= ALARM) note("good", "공기 경보가 울리자 욕심내지 않고 탈출했어요.");
    }
    if (n.saved.length === 3) note("good", "연기 속에서 세 사람을 모두 찾아 구조했어요.");
    else if (left > 0) {
      change({ perf: -4 * left, ...(n.saved.length === 0 && n.air > ALARM ? { stress: 5 } : {}) });
      note("hard", "연기 속에서 공기가 모자라 모두를 직접 구하지는 못했어요. 동료 팀이 남은 사람을 구조했어요.");
    }
  };

  const after = (n: G) => {
    if (n.air <= 0) finish({ ...n, air: 0, over: "out" });
    else put(n);
  };

  const tap = (i: number) => {
    const cur = gRef.current;
    if (cur.over || !isAdj(cur.pos, i)) return;
    if (cur.fire[i] > 0) {
      const fire = [...cur.fire];
      fire[i] -= 1;
      const out = fire[i] === 0;
      change({ hp: -1, ...(out && cur.outs < 3 ? { perf: 2 } : {}) });
      after({ ...cur, fire, outs: cur.outs + (out ? 1 : 0), air: cur.air - 4, msg: fire[i] === 0 ? { tone: "good", title: "불을 껐어요!", text: "이제 들어갈 수 있어요." } : { tone: "info", title: "불길이 약해졌어요", text: "한 번 더 뿌려요!" } });
      return;
    }
    const seen = [...cur.seen];
    seen[i] = true;
    const heard = [...cur.heard];
    heard[i] = false;
    const people = [...cur.people];
    let carry = cur.carry;
    let msg: G["msg"] = null;
    const p = people[i];
    if (p && !carry) {
      carry = p;
      people[i] = null;
      msg = { tone: "good", title: `${p} 사람을 찾았어요!`, text: "출구로 모셔 가요." };
    } else if (p && carry) {
      msg = { tone: "info", title: `${p} 여기도 사람이!`, text: "한 명씩만 모실 수 있어요. 먼저 나갔다 와요." };
    } else if (i === EXIT && carry) {
      msg = { tone: "info", title: "출구 도착!", text: "'밖으로 데리고 나가기'를 눌러요." };
    }
    change({ hp: carry ? -2 : -1 });
    after({ ...cur, seen, heard, people, carry, pos: i, air: cur.air - (cur.carry ? 7 : 5), msg });
  };

  const shout = () => {
    const cur = gRef.current;
    if (cur.over) return;
    const found = around(cur.pos).filter((n) => cur.people[n]);
    const heard = [...cur.heard];
    found.forEach((n) => (heard[n] = true));
    const msg: G["msg"] = found.length
      ? { tone: "good", title: "\"살려 주세요!\"", text: `${found.map((n) => dirName(cur.pos, n)).join(", ")} 방에서 소리가 나요.` }
      : { tone: "info", title: "대답이 없어요", text: "주위 8칸에는 사람이 없어요." };
    after({ ...cur, heard, air: cur.air - 2, msg });
  };

  const bringOut = () => {
    const cur = gRef.current;
    if (cur.over || cur.pos !== EXIT || !cur.carry) return;
    change({ perf: 6 });
    put({ ...cur, saved: [...cur.saved, cur.carry], carry: null, msg: { tone: "good", title: `${cur.carry} 구조 성공!`, text: "구급대원에게 넘겼어요." } });
  };

  const escape = () => {
    const cur = gRef.current;
    if (cur.over || cur.pos !== EXIT) return;
    finish({ ...cur, over: "exit", msg: null });
  };

  if (g.over) {
    const left = 3 - g.saved.length;
    return (
      <div className="flex flex-col gap-4">
        {g.over === "out" ? (
          <Result tone="bad" title="공기가 떨어졌어요!" emoji="😵">
            동료가 나를 끌어냈어요. 경보가 울리면 바로 나와야 해요.
          </Result>
        ) : (
          <Result tone={g.saved.length === 3 ? "good" : "info"} title={g.saved.length === 3 ? "모두 구조 완료!" : "무사히 탈출!"} emoji="🚪">
            {g.air <= ALARM ? "경보를 듣고 제때 나왔어요." : `공기 ${g.air} 남기고 나왔어요.`}
          </Result>
        )}
        <Panel>
          <p className="font-bold">내가 구한 사람 {g.saved.length}명</p>
          <p className="mt-1 text-3xl" aria-hidden>{g.saved.length ? g.saved.join(" ") : "–"}</p>
          {left > 0 && <p className="mt-2 break-keep">남은 {left}명은 동료 팀이 구조했어요. 소방관은 팀으로 일해요.</p>}
        </Panel>
        <Btn tone="primary" onClick={done} className="self-end">
          현장 정리하기
        </Btn>
      </div>
    );
  }

  const alarm = g.air <= ALARM;
  const atExit = g.pos === EXIT;
  const airColor = g.air > 72 ? "#2BB673" : g.air > ALARM ? "#F5A623" : "#E0412E";

  const task = alarm
    ? "🚨 지금 바로 출구로 가서 탈출해요"
    : g.carry
      ? atExit
        ? "🚪 '밖으로 데리고 나가기'를 눌러요"
        : `${g.carry} 업었어요. 왼쪽 아래 출구로 가요`
      : g.saved.length === 3
        ? "🎉 모두 구했어요! 출구에서 탈출해요"
        : "🔍 방을 눌러 이동하며 사람을 찾아요";

  return (
    <div className={`flex flex-col gap-3 rounded-3xl ${alarm ? "ff-vignette" : ""}`}>
      <p className="font-bold">{task}</p>
      <Panel className="p-3 sm:p-4">
        <SirenBar className="mb-3" />
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-bold">🎒 공기호흡기 공기량</span>
          <span className={`text-2xl font-bold tabular-nums ${alarm ? "text-[#E0412E]" : ""}`}>{g.air}</span>
        </div>
        <div className="mt-1 h-5 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
          <div className="h-full transition-[width] duration-300" style={{ width: `${(g.air / MAX_AIR) * 100}%`, background: airColor }} />
        </div>
        <p className="mt-2 text-sm text-[#1B2559]/70">
          구조 {g.saved.length} / 3{g.carry ? ` · 업은 사람 ${g.carry}` : ""}
        </p>
      </Panel>

      {alarm && (
        <div role="alert" className="animate-pulse rounded-2xl border-2 border-[#E0412E] bg-[#E0412E] px-4 py-3 text-center font-bold text-white">
          🚨 공기 경보! 지금 나가야 해요
        </div>
      )}

      <div key={g.quake} className={`rounded-3xl border-2 border-[#1B2559] bg-[#2E3350] p-2 shadow-[4px_4px_0_#1B2559] ${g.quake ? "ff-quake" : ""}`}>
        <div className="grid grid-cols-4 gap-1.5">
          {g.fire.map((f, i) => {
            const here = g.pos === i;
            const adj = isAdj(g.pos, i);
            const seen = g.seen[i];
            const person = seen && g.people[i];
            const bg = f > 0 ? (f >= 2 ? "bg-[#FF7A1A]" : "bg-[#FFB347]") : seen ? "bg-[#F3F0E8]" : "bg-[#5A607A]";
            const label = here ? "내 위치" : f > 0 ? `불 ${f}단계${adj ? ", 눌러서 물 뿌리기" : ""}` : seen ? (person ? "사람이 있는 방" : "살펴본 방") : "연기로 안 보이는 방";
            return (
              <button
                key={i}
                onClick={() => tap(i)}
                disabled={!adj}
                aria-label={`위에서 ${rc(i)[0] + 1}번째 줄, 왼쪽에서 ${rc(i)[1] + 1}번째 방: ${label}`}
                className={`relative flex aspect-square min-h-16 flex-col items-center justify-center rounded-xl border-2 text-2xl transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${bg} ${
                  here ? "border-[#3A7BFF] ring-4 ring-[#3A7BFF]/50" : adj ? "border-white active:scale-95" : "border-transparent"
                } ${f > 0 ? "shadow-[0_0_14px_#FF7A1A]" : ""}`}
              >
                {i === EXIT && <span className="absolute top-0.5 left-1 text-[10px] font-bold text-[#1E8E55]">🚪출구</span>}
                {here ? (
                  <span aria-hidden>
                    🧑‍🚒{g.carry && <span className="text-lg">{g.carry}</span>}
                  </span>
                ) : f > 0 ? (
                  <span aria-hidden className="flicker">{f >= 2 ? "🔥🔥" : "🔥"}</span>
                ) : person ? (
                  <span aria-hidden className="wave">{g.people[i]}</span>
                ) : !seen ? (
                  <span aria-hidden className="text-xl font-bold text-white/70">{g.heard[i] ? "🗣️" : "💨?"}</span>
                ) : null}
                {adj && f > 0 && <span className="absolute bottom-0.5 rounded-md bg-white/90 px-1 text-[10px] font-bold text-[#1B2559]">💦 뿌리기</span>}
                {adj && f === 0 && !here && <span className="absolute bottom-0.5 text-[10px] font-bold text-[#3A7BFF]">{seen ? "이동" : "이동 ▸"}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-sm text-[#1B2559]/70 break-keep">흰 테두리 방 = 이동, 🔥 방 = 물 뿌리기. 숨만 쉬어도 공기가 줄어요. 서둘러요!</p>

      <div className="grid grid-cols-2 gap-2">
        <Btn onClick={shout} className="px-2">
          📣 소리쳐 부르기 <span className="text-xs font-normal">(주위 8칸)</span>
        </Btn>
        {atExit && g.carry ? (
          <Btn tone="primary" onClick={bringOut} className="px-2">
            밖으로 데리고 나가기
          </Btn>
        ) : (
          <Btn onClick={escape} disabled={!atExit} className={`px-2 ${alarm && atExit ? "bg-[#E0412E] text-white" : ""}`}>
            🚪 탈출하기
          </Btn>
        )}
      </div>
      {!atExit && <p className="text-xs text-[#1B2559]/60">탈출하려면 왼쪽 아래 출구로 돌아와요.</p>}

      {g.msg && (
        <Result key={g.msg.title + g.air} tone={g.msg.tone} title={g.msg.title} emoji={g.msg.tone === "good" ? "✨" : g.msg.tone === "bad" ? "⚠️" : "👀"}>
          {g.msg.text}
        </Result>
      )}
    </div>
  );
}
