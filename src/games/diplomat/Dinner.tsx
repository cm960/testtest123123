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
    const flagPerf = [-3, -1, 2, 5][flag];
    const flagMiss = 3 - flag;
    change({ perf: flagPerf + (n === 1 ? 7 : n === 2 ? 4 : -2), hp: -4 - Math.round(day.hp / 2), stress: 2 + Math.min(6, flagMiss + n) });
    if (flag === 3) note("good", "국기 세 장을 모두 바르게 걸었어요.");
    else if (flag < 2) note("bad", "국기를 잘못 걸었어요.");
    if (n === 1) note("good", "손님 모두가 편한 자리를 찾았어요.");
    else if (n > 2) note("bad", "손님 자리를 여러 번 바꿨어요.");
    note("hard", "저녁 식사도 일이라 긴장을 놓지 못했어요.");
  };
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal={phase === "seat" ? "다섯 손님에게 알맞은 자리를 찾아 줘요." : "손님 나라의 국기를 바르게 걸어요."} />
      {phase === "ready" && <Btn tone="primary" className="self-end" onClick={() => setPhase("flag")}>만찬장으로 가기</Btn>}
      {phase === "flag" && <Flag onDone={(n) => { setFlag(n); setPhase("seat"); }} />}
      {phase === "seat" && <Seats onDone={finish} />}
      {phase === "end" && (
        <>
          <Result tone={(flag >= 2 ? 1 : 2) + seats <= 3 ? "good" : "info"} title="만찬이 시작됐어요">{seats === 1 ? "손님들이 웃으며 이야기해요" : `자리를 ${seats}번 만에 정했어요`}</Result>
          <Callout title="실제로는 이래요">나라 사이의 행사에서는 국기와 자리 하나에도 예의를 갖춰요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>손님 배웅하기</Btn>
        </>
      )}
    </div>
  );
}


/** 태극기 그림. viewBox -36 -24 72 48 */
const RED = "#CD2E3A";
const BLUE = "#0047A0";
const INK = "#111111";
/** swap: 빨강·파랑 바뀜, mirror: 태극 좌우 뒤집힘, down: 위아래 뒤집힘, at: 네 귀퉁이에 놓인 괘 */
type FlagOpt = { swap?: boolean; mirror?: boolean; down?: boolean; at?: string[] };
const flagSvg = ({ swap, mirror, down, at }: FlagOpt = {}) => {
  const bars = corners.flatMap((c, j) =>
    gwae[at ? at[j] : c.id].bars.map((on, i) => {
      const y = -4 + i * 3;
      const d = on ? `M-6 ${y} h12 v2 h-12 z` : `M-6 ${y} h5.5 v2 h-5.5 z M0.5 ${y} h5.5 v2 h-5.5 z`;
      return `<path transform="translate(${c.x * 18.3} ${c.y * 12.2}) rotate(${c.turn})" d="${d}" fill="${INK}"/>`;
    }),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-36 -24 72 48" width="360" height="240">
  <rect x="-36" y="-24" width="72" height="48" fill="#fff"/>
  <g transform="${down ? "rotate(180)" : ""}">
    <g transform="${mirror ? "scale(-1 1) " : ""}rotate(33.69)">
      <path d="M-12 0 A12 12 0 0 1 12 0 A6 6 0 0 0 0 0 A6 6 0 0 1 -12 0 Z" fill="${swap ? BLUE : RED}"/>
      <path d="M-12 0 A12 12 0 0 0 12 0 A6 6 0 0 0 0 0 A6 6 0 0 1 -12 0 Z" fill="${swap ? RED : BLUE}"/>
    </g>
    ${bars.join("")}
  </g>
</svg>`;
};
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** 다른 나라 국기. viewBox 0 0 72 48, 비율은 모두 3:2로 맞춤 */
const box = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 48" width="360" height="240">${inner}</svg>`;
const bg = (c: string) => `<rect width="72" height="48" fill="${c}"/>`;
const rows = (...cs: string[]) => cs.map((c, i) => `<rect y="${(i * 48) / cs.length}" width="72" height="${48 / cs.length + 0.2}" fill="${c}"/>`).join("");
const cols = (...cs: string[]) => cs.map((c, i) => `<rect x="${(i * 72) / cs.length}" width="${72 / cs.length + 0.2}" height="48" fill="${c}"/>`).join("");
const cross = (back: string, c: string, x: number, w: number, y: number, h: number) => `${bg(back)}<rect x="${x}" width="${w}" height="48" fill="${c}"/><rect y="${y}" width="72" height="${h}" fill="${c}"/>`;
const star = (cx: number, cy: number, r: number, color: string, rot = 0) => {
  const pts = Array.from({ length: 10 }, (_, k) => {
    const a = ((rot - 90 + k * 36) * Math.PI) / 180;
    const d = k % 2 ? r * 0.382 : r;
    return `${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`;
  });
  return `<polygon points="${pts.join(" ")}" fill="${color}"/>`;
};
const usStars = Array.from({ length: 9 }, (_, r) => Array.from({ length: r % 2 ? 5 : 6 }, (_, i) => star(2.4 + (r % 2 ? 2.4 : 0) + i * 4.8, 2.6 + r * 2.58, 1.15, "#fff")).join("")).join("");
const cnStars = [[24, 4.8], [28.8, 9.6], [28.8, 16.8], [24, 21.6]].map(([x, y]) => star(x, y, 2.4, "#FFDE00", (Math.atan2(12 - y, 12 - x) * 180) / Math.PI + 90)).join("");
/** ask: 문제로 나오는 나라. group: 헷갈리기 쉬운 국기끼리 묶음 */
const world: { id: string; name: string; group: string; ask?: boolean; art: string }[] = [
  { id: "jp", name: "일본", group: "a", ask: true, art: `${bg("#fff")}<circle cx="36" cy="24" r="14.4" fill="#BC002D"/>` },
  { id: "bd", name: "방글라데시", group: "a", art: `${bg("#006A4E")}<circle cx="32.4" cy="24" r="14.4" fill="#F42A41"/>` },
  { id: "cn", name: "중국", group: "b", ask: true, art: `${bg("#EE1C25")}${star(12, 12, 7.2, "#FFDE00")}${cnStars}` },
  { id: "vn", name: "베트남", group: "b", ask: true, art: `${bg("#DA251D")}${star(36, 24, 14.4, "#FFDE00")}` },
  { id: "fr", name: "프랑스", group: "c", ask: true, art: cols("#0055A4", "#fff", "#EF4135") },
  { id: "it", name: "이탈리아", group: "c", ask: true, art: cols("#009246", "#fff", "#CE2B37") },
  { id: "nl", name: "네덜란드", group: "c", art: rows("#AE1C28", "#fff", "#21468B") },
  { id: "ru", name: "러시아", group: "c", ask: true, art: rows("#fff", "#0039A6", "#D52B1E") },
  { id: "de", name: "독일", group: "d", ask: true, art: rows("#000", "#DD0000", "#FFCE00") },
  { id: "be", name: "벨기에", group: "d", art: cols("#000", "#FAE042", "#ED2939") },
  { id: "id", name: "인도네시아", group: "e", ask: true, art: rows("#E70011", "#fff") },
  { id: "pl", name: "폴란드", group: "e", art: rows("#fff", "#DC143C") },
  { id: "se", name: "스웨덴", group: "f", art: cross("#006AA7", "#FECC00", 22.5, 9, 19.2, 9.6) },
  { id: "fi", name: "핀란드", group: "f", art: cross("#fff", "#003580", 20, 12, 17.45, 13.1) },
  { id: "dk", name: "덴마크", group: "f", art: cross("#C8102E", "#fff", 23.35, 7.8, 20.57, 6.86) },
  { id: "us", name: "미국", group: "g", ask: true, art: `${rows(...Array.from({ length: 13 }, (_, i) => (i % 2 ? "#fff" : "#B22234")))}<rect width="28.8" height="25.85" fill="#3C3B6E"/>${usStars}` },
  { id: "th", name: "태국", group: "g", ask: true, art: `${bg("#A51931")}<rect y="8" width="72" height="32" fill="#fff"/><rect y="16" width="72" height="16" fill="#2D2A4A"/>` },
];

type FlagCard = { id: string; ok: boolean; said: string; svg: string };
type FlagAsk = { name: string; cards: FlagCard[] };
const wrongKorea: { id: string; why: string; opt: FlagOpt }[] = [
  { id: "color", why: "빨강이 위, 파랑이 아래여야 해요", opt: { swap: true } },
  { id: "mirror", why: "태극 무늬가 좌우로 뒤집혀 있었어요", opt: { mirror: true } },
  { id: "down", why: "위아래가 뒤집힌 태극기였어요", opt: { down: true } },
  { id: "geon", why: "세 줄이 모두 이어진 무늬는 왼쪽 위예요", opt: { at: ["gon", "gam", "ri", "geon"] } },
  { id: "gam", why: "가운데 줄만 이어진 무늬는 오른쪽 위예요", opt: { at: ["geon", "ri", "gam", "gon"] } },
];
/** 첫 문제는 태극기, 나머지 둘은 다른 나라 */
const makeAsks = (): FlagAsk[] => {
  const korea: FlagAsk = {
    name: "대한민국",
    cards: shuffle([
      { id: "ok", ok: true, said: "빨강이 위, 세 줄 무늬가 왼쪽 위예요", svg: flagSvg() },
      ...shuffle(wrongKorea).slice(0, 3).map((w) => ({ id: w.id, ok: false, said: w.why, svg: flagSvg(w.opt) })),
    ]),
  };
  const others = shuffle(world.filter((f) => f.ask)).slice(0, 2).map((t) => {
    const rest = world.filter((f) => f.id !== t.id);
    const alike = [...shuffle(rest.filter((f) => f.group === t.group)), ...shuffle(rest.filter((f) => f.group !== t.group))].slice(0, 3);
    return {
      name: t.name,
      cards: shuffle([t, ...alike].map((f) => ({ id: f.id, ok: f.id === t.id, said: f.id === t.id ? `${f.name} 국기예요` : `고른 것은 ${f.name} 국기예요`, svg: box(f.art) }))),
    };
  });
  return [korea, ...others];
};

function Flag({ onDone }: { onDone: (right: number) => void }) {
  const asks = useMemo(makeAsks, []);
  const [n, setN] = useState(0);
  const [right, setRight] = useState(0);
  const [picked, setPicked] = useState<FlagCard | null>(null);
  const ask = asks[n];
  const choose = (c: FlagCard) => {
    setPicked(c);
    if (c.ok) setRight(right + 1);
  };
  const next = () => {
    if (n + 1 >= asks.length) return onDone(right);
    setPicked(null);
    setN(n + 1);
  };
  return (
    <Board>
      <p role="status" className="flex items-baseline justify-center gap-2 text-xl font-bold" data-flag-ask={ask.name}>
        <span className="text-sm text-[#5A6486]">{n + 1}/{asks.length}</span>
        {ask.name} 국기
      </p>
      <div className="grid grid-cols-2 gap-3 rounded-3xl border-2 border-[#1B2559] bg-[#7A3E48] p-3 sm:gap-5 sm:p-6" role="group" aria-label="국기 네 장">
        {ask.cards.map((c, i) => {
          const mark = !picked ? "" : c.ok ? "outline-4 outline-[#1E8E55]" : c === picked ? "outline-4 outline-[#C22F1D]" : "opacity-40";
          return (
            <button key={`${n}-${c.id}`} type="button" data-flag={c.ok ? "ok" : c.id} disabled={!!picked} aria-label={`${i + 1}번 국기`} onClick={() => choose(c)} className={`relative block bg-white shadow-[4px_4px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-[#FFC93C] ${picked ? "" : "cursor-pointer active:translate-y-0.5"} ${mark}`}>
              <img src={svgUrl(c.svg)} alt="" className="pointer-events-none block aspect-[3/2] w-full" />
              {picked && (c.ok || c === picked) && (
                <span className={`absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full border-2 border-[#1B2559] font-bold text-white ${c.ok ? "bg-[#1E8E55]" : "bg-[#C22F1D]"}`} aria-hidden>{c.ok ? "○" : "✕"}</span>
              )}
            </button>
          );
        })}
      </div>
      {picked && (
        <>
          <Result tone={picked.ok ? "good" : "bad"} title={picked.ok ? "바르게 걸었어요" : "틀린 국기를 골랐어요"}>{picked.said}</Result>
          <Btn data-act="next" tone="primary" className="self-end" onClick={next}>{n + 1 >= asks.length ? "자리 정하러 가기" : "다음 국기"}</Btn>
        </>
      )}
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
