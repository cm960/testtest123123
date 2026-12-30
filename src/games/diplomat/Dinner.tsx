import { useMemo, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, Face, Ghost, Guide, todayOf, useCarry, type Look } from "./Parts";

const N = "#1B2559";
/** 괘의 세 줄. 1은 이어진 줄, 0은 끊긴 줄 */
const gwae: Record<string, { name: string; bars: number[] }> = {
  geon: { name: "건", bars: [1, 1, 1] },
  gam: { name: "감", bars: [0, 1, 0] },
  ri: { name: "리", bars: [1, 0, 1] },
  gon: { name: "곤", bars: [0, 0, 0] },
};
/** 네 귀퉁이의 바른 괘와 기울기 */
const corners = [
  { id: "geon", label: "왼쪽 위", x: -1, y: -1, turn: -56.31, hint: "왼쪽 위는 세 줄 모두 이어졌어요" },
  { id: "gam", label: "오른쪽 위", x: 1, y: -1, turn: 56.31, hint: "오른쪽 위는 가운데 줄만 이어졌어요" },
  { id: "ri", label: "왼쪽 아래", x: -1, y: 1, turn: 56.31, hint: "왼쪽 아래는 가운데 줄만 끊겼어요" },
  { id: "gon", label: "오른쪽 아래", x: 1, y: 1, turn: -56.31, hint: "오른쪽 아래는 세 줄 모두 끊겼어요" },
];

type Rule = { kind: "near" | "far" | "face"; a: string; b: string; text: string };
type Guest = { id: string; name: string; look: Look };
const L = (skin: string, hair: string, top: string, cut: Look["cut"], glasses = false): Look => ({ skin, hair, top, cut, glasses });
const host: Guest = { id: "host", name: "대사님", look: L("#FFE0C2", "#A9A9B5", "#1B2559", 0) };
const minister: Guest = { id: "min", name: "장관", look: L("#D9A074", "#2C2430", "#5A6486", 3) };
const interp: Guest = { id: "int", name: "통역사", look: L("#FFE0C2", "#2C2430", "#2BB673", 1) };
const near = (a: string, b: string, text: string): Rule => ({ kind: "near", a, b, text });
const basic = [near("min", "host", "장관은 대사님 바로 옆"), near("int", "min", "통역사는 장관 바로 옆")];
const parties: { guests: Guest[]; rules: Rule[] }[] = [
  {
    guests: [minister, interp, { id: "n", name: "북섬 대사", look: L("#F6CDA8", "#8A5A2B", "#E8705A", 0, true) }, { id: "s", name: "남섬 대사", look: L("#A56E48", "#2C2430", "#3A7BFF", 2) }, { id: "sing", name: "가수", look: L("#FFE0C2", "#8A5A2B", "#FFC93C", 1) }],
    rules: [...basic, { kind: "far", a: "n", b: "s", text: "북섬과 남섬 대사는 다퉈서 떨어뜨리기" }, near("sing", "n", "북섬 대사는 가수 옆에 앉고 싶어 해요")],
  },
  {
    guests: [minister, interp, { id: "boss", name: "사장", look: L("#F6CDA8", "#5B3A29", "#E8705A", 0, true) }, { id: "press", name: "기자", look: L("#A56E48", "#2C2430", "#3A7BFF", 2) }, { id: "prof", name: "교수", look: L("#FFE0C2", "#A9A9B5", "#D79BEA", 1, true) }],
    rules: [...basic, { kind: "face", a: "boss", b: "host", text: "사장은 대사님과 마주 보게" }, near("prof", "host", "교수는 대사님의 오랜 친구라 바로 옆")],
  },
  {
    guests: [minister, interp, { id: "run", name: "선수", look: L("#A56E48", "#2C2430", "#E8705A", 0) }, { id: "cook", name: "요리사", look: L("#F6CDA8", "#5B3A29", "#FFFFFF", 2) }, { id: "art", name: "화가", look: L("#FFE0C2", "#8A5A2B", "#FFC93C", 3, true) }],
    rules: [...basic, { kind: "face", a: "run", b: "min", text: "장관은 선수의 팬이라 마주 보게" }, near("art", "host", "화가는 대사님 바로 옆")],
  },
];
/** 여섯 자리. 0번은 대사님 */
const chairs = [[50, 15], [83, 31], [83, 69], [50, 85], [17, 69], [17, 31]];
const holds = (r: Rule, seat: Record<string, number>) => {
  const d = Math.abs(seat[r.a] - seat[r.b]);
  const gap = Math.min(d, 6 - d);
  return r.kind === "near" ? gap === 1 : r.kind === "far" ? gap > 1 : gap === 3;
};

export default function Dinner({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const [phase, setPhase] = useState<"ready" | "flag" | "seat" | "end">("ready");
  const [flag, setFlag] = useState(0);
  const [seats, setSeats] = useState(0);
  const finish = (n: number) => {
    setSeats(n);
    setPhase("end");
    change({ perf: (flag === 1 ? 5 : flag === 2 ? 2 : -3) + (n === 1 ? 7 : n === 2 ? 4 : -2), hp: -4 - Math.round(day.hp / 2), stress: 2 + Math.min(6, flag + n) });
    if (flag === 1) note("good", "태극기를 한 번에 바르게 달았어요.");
    else if (flag > 2) note("bad", "태극기를 여러 번 고쳐 달았어요.");
    if (n === 1) note("good", "손님 모두가 편한 자리를 찾았어요.");
    else if (n > 2) note("bad", "손님 자리를 여러 번 바꿨어요.");
    note("hard", "저녁 식사도 일이라 긴장을 놓지 못했어요.");
  };
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal={phase === "seat" ? "다섯 손님에게 알맞은 자리를 찾아 줘요." : "만찬장에 걸 태극기를 완성해요."} />
      {phase === "ready" && <Btn tone="primary" className="self-end" onClick={() => setPhase("flag")}>만찬장으로 가기</Btn>}
      {phase === "flag" && <Flag onDone={(n) => { setFlag(n); setPhase("seat"); }} />}
      {phase === "seat" && <Seats onDone={finish} />}
      {phase === "end" && (
        <>
          <Result tone={flag + seats <= 3 ? "good" : "info"} title="만찬이 시작됐어요">{seats === 1 ? "손님들이 웃으며 이야기해요" : `자리를 ${seats}번 만에 정했어요`}</Result>
          <Callout title="실제로는 이래요">나라 사이의 행사에서는 국기와 자리 하나에도 예의를 갖춰요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>손님 배웅하기</Btn>
        </>
      )}
    </div>
  );
}

function Bars({ id }: { id: string }) {
  return (
    <>
      {gwae[id].bars.map((on, i) => {
        const y = -4 + i * 3;
        return on ? <rect key={i} x={-6} y={y} width={12} height={2} fill="#111" /> : <path key={i} d={`M-6 ${y} h5.5 v2 h-5.5 z M0.5 ${y} h5.5 v2 h-5.5 z`} fill="#111" />;
      })}
    </>
  );
}
const Piece = ({ id }: { id: string }) => (
  <svg viewBox="-8 -6 16 12" className="h-10 w-full" aria-hidden>
    <Bars id={id} />
  </svg>
);

function Flag({ onDone }: { onDone: (tries: number) => void }) {
  const pieces = useMemo(() => shuffle(Object.keys(gwae)), []);
  const [set, setSet] = useState<Record<string, string>>({}); // 귀퉁이 → 괘
  const [tries, setTries] = useState(0);
  const [msg, setMsg] = useState("괘를 끌어 귀퉁이에 놓아요");
  const [bad, setBad] = useState<string[]>([]);
  const { held, drag, grab, put } = useCarry((item, place) => {
    setBad([]);
    setSet((s) => {
      const next = Object.fromEntries(Object.entries(s).filter(([, v]) => v !== item));
      if (place !== "tray") next[place] = item;
      return next;
    });
  });
  const full = Object.keys(set).length === 4;
  const check = () => {
    const wrong = corners.filter((c) => set[c.id] !== c.id);
    setTries(tries + 1);
    if (!wrong.length) return onDone(tries + 1);
    setBad(wrong.map((c) => c.id));
    setMsg(`${wrong.length}개가 틀렸어요. ${wrong[0].hint}`);
  };
  return (
    <Board>
      <div className="relative rounded-3xl border-2 border-[#1B2559] bg-[#7A3E48] p-4 sm:p-6">
        <div className="relative">
          <svg viewBox="-36 -24 72 48" className="block w-full bg-white shadow-[4px_4px_0_#1B2559]" role="img" aria-label="괘를 놓을 태극기">
            <g transform="rotate(-56.31)">
              <path d="M0 -12 A12 12 0 0 1 0 12 Z" fill="#CD2E3A" />
              <path d="M0 -12 A12 12 0 0 0 0 12 A6 6 0 0 0 0 0 Z" fill="#0047A0" />
              <circle cy={-6} r={6} fill="#CD2E3A" />
              <circle cy={6} r={6} fill="#0047A0" />
            </g>
            {corners.map((c) => (
              <g key={c.id} transform={`translate(${c.x * 18.3} ${c.y * 12.2}) rotate(${c.turn})`}>
                {set[c.id] ? <Bars id={set[c.id]} /> : <rect x={-7} y={-5} width={14} height={10} rx={1.5} fill="#EEF2FA" stroke={N} strokeWidth={0.5} strokeDasharray="1.6 1.2" />}
                {bad.includes(c.id) && <rect x={-8} y={-6} width={16} height={12} rx={2} fill="none" stroke="#E0412E" strokeWidth={0.9} />}
              </g>
            ))}
          </svg>
          {corners.map((c) => (
            <button
              key={c.id}
              type="button"
              data-drop={c.id}
              aria-label={`${c.label}${set[c.id] ? `, ${gwae[set[c.id]].name}` : ", 비어 있음"}`}
              onClick={() => (held ? put(c.id) : setSet((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== c.id))))}
              className="absolute h-1/2 w-[32%] rounded-lg focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#3A7BFF]"
              style={{ left: c.x < 0 ? 0 : "68%", top: c.y < 0 ? 0 : "50%" }}
            />
          ))}
        </div>
      </div>
      <p role="status" className="min-h-6 text-center font-semibold">{msg}</p>
      <div data-drop="tray" className="grid grid-cols-4 gap-2">
        {pieces.map((id) => {
          const used = Object.values(set).includes(id);
          return (
            <button key={id} type="button" data-piece={id} aria-label={`${gwae[id].name} 괘`} aria-pressed={held === id} disabled={used} {...grab(id)} className={`cursor-grab touch-none select-none rounded-2xl border-2 border-[#1B2559] p-2 disabled:opacity-25 focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${held === id ? "bg-[#FFC93C]" : "bg-white"} ${drag?.id === id ? "opacity-30" : ""}`}>
              <Piece id={id} />
            </button>
          );
        })}
      </div>
      <Btn data-act="hang" tone="primary" className="!py-4" disabled={!full} onClick={check}>태극기 달기</Btn>
      <Ghost at={drag}>
        <div className="w-24"><svg viewBox="-8 -6 16 12" aria-hidden>{drag && <Bars id={drag.id} />}</svg></div>
      </Ghost>
    </Board>
  );
}

function Seats({ onDone }: { onDone: (tries: number) => void }) {
  const party = useMemo(() => {
    const p = pick(parties);
    return { guests: shuffle(p.guests), rules: shuffle(p.rules) };
  }, []);
  const [seat, setSeat] = useState<Record<string, number>>({ host: 0 });
  const [tries, setTries] = useState(0);
  const [bad, setBad] = useState<string[]>([]);
  const { held, drag, grab, put } = useCarry((id, place) => {
    setBad([]);
    setSeat((s) => {
      const next = { ...s };
      const was = next[id];
      delete next[id];
      if (place === "tray") return next;
      const to = +place;
      const sitting = Object.keys(next).find((k) => next[k] === to);
      if (sitting) {
        if (was === undefined) delete next[sitting];
        else next[sitting] = was;
      }
      next[id] = to;
      return next;
    });
  });
  const full = Object.keys(seat).length === 6;
  const wait = party.guests.filter((g) => seat[g.id] === undefined);
  const upset = new Set(party.rules.filter((r) => bad.includes(r.text)).flatMap((r) => [r.a, r.b]));
  const check = () => {
    const broken = party.rules.filter((r) => !holds(r, seat)).map((r) => r.text);
    setTries(tries + 1);
    setBad(broken);
    if (!broken.length) onDone(tries + 1);
  };
  const dragged = party.guests.find((g) => g.id === drag?.id);
  const tag = (g: Guest) => (
    <>
      <Face look={g.look} mood={upset.has(g.id) && g.id !== "host" ? "mad" : "calm"} className="mx-auto h-12 sm:h-14" />
      <span className="block whitespace-nowrap rounded-full border-2 border-[#1B2559] bg-white px-1 text-xs font-bold leading-snug">{g.name}</span>
    </>
  );
  return (
    <Board>
      <ul className="grid gap-1 rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-2.5 text-[15px] font-semibold" data-rules={JSON.stringify(party.rules.map(({ kind, a, b }) => [kind, a, b]))}>
        {party.rules.map((r) => (
          <li key={r.text} className={bad.includes(r.text) ? "text-[#C22F1D]" : ""}>
            {bad.includes(r.text) ? "✕" : "·"} {r.text}
          </li>
        ))}
      </ul>
      <div className="relative aspect-[10/8] rounded-3xl border-2 border-[#1B2559] bg-[#F3DCC0]">
        <div className="absolute inset-x-[27%] inset-y-[30%] rounded-[50%] border-2 border-[#1B2559] bg-white shadow-[0_4px_0_#1B2559]" aria-hidden>
          <svg viewBox="0 0 100 60" className="h-full w-full"><path d="M50 40 V26 M50 30 q-9 -2 -10 -10 q9 0 10 10 M50 28 q9 -2 10 -10 q-9 0 -10 10" fill="#8ADBA9" stroke={N} strokeWidth={1.6} /><circle cx={50} cy={17} r={5} fill="#FF9CC2" stroke={N} strokeWidth={1.6} /><path d="M43 38 h14 l-2 11 h-10 z" fill="#8FD3F4" stroke={N} strokeWidth={1.6} /></svg>
        </div>
        {chairs.map(([x, y], i) => {
          const g = i === 0 ? host : party.guests.find((p) => seat[p.id] === i);
          const box = "absolute w-[25%] -translate-1/2 text-center";
          const at = { left: `${x}%`, top: `${y}%` };
          if (i === 0) return <div key={i} className={box} style={at}>{tag(host)}</div>;
          return g ? (
            <button key={i} type="button" data-drop={i} data-guest={g.id} aria-pressed={held === g.id} {...grab(g.id)} onClick={() => (held && held !== g.id ? put(String(i)) : grab(g.id).onClick())} className={`${box} cursor-grab touch-none select-none rounded-xl focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${held === g.id ? "bg-[#FFC93C]" : ""} ${drag?.id === g.id ? "opacity-30" : ""}`} style={at}>
              {tag(g)}
            </button>
          ) : (
            <button key={i} type="button" data-drop={i} aria-label={`${i}번 빈자리`} onClick={() => put(String(i))} className={`${box} h-[27%] rounded-2xl border-2 border-dashed border-[#1B2559] focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${held ? "bg-[#FFF6D6]" : "bg-white/50"}`} style={at} />
          );
        })}
      </div>
      <div data-drop="tray" className="grid min-h-20 grid-cols-5 items-center gap-1">
        {wait.map((g) => (
          <button key={g.id} type="button" data-guest={g.id} aria-pressed={held === g.id} {...grab(g.id)} className={`cursor-grab touch-none select-none rounded-xl py-1 focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${held === g.id ? "bg-[#FFC93C]" : ""} ${drag?.id === g.id ? "opacity-30" : ""}`}>
            {tag(g)}
          </button>
        ))}
        {full && <p role="status" className={`col-span-5 text-center font-semibold ${bad.length ? "text-[#C22F1D]" : ""}`}>{bad.length ? "불편해하는 손님이 있어요" : "모두 앉았어요"}</p>}
      </div>
      <Btn data-act="seat" tone="primary" disabled={!full} onClick={check}>손님 맞이하기</Btn>
      <Ghost at={drag}>{dragged && <div className="w-20 text-center">{tag(dragged)}</div>}</Ghost>
    </Board>
  );
}
