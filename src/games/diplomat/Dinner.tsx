import { useEffect, useMemo, useRef, useState } from "react";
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
    const flagPerf = Math.max(-3, Math.min(5, Math.round((flag - 60) / 8)));
    const flagMiss = flag >= 80 ? 0 : flag >= 60 ? 1 : 3;
    change({ perf: flagPerf + (n === 1 ? 7 : n === 2 ? 4 : -2), hp: -4 - Math.round(day.hp / 2), stress: 2 + Math.min(6, flagMiss + n) });
    if (flag >= 85) note("good", "태극기를 또렷하게 그렸어요.");
    else if (flag < 60) note("bad", "태극기가 많이 삐뚤었어요.");
    if (n === 1) note("good", "손님 모두가 편한 자리를 찾았어요.");
    else if (n > 2) note("bad", "손님 자리를 여러 번 바꿨어요.");
    note("hard", "저녁 식사도 일이라 긴장을 놓지 못했어요.");
  };
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal={phase === "seat" ? "다섯 손님에게 알맞은 자리를 찾아 줘요." : "만찬장에 걸 태극기를 그려요."} />
      {phase === "ready" && <Btn tone="primary" className="self-end" onClick={() => setPhase("flag")}>만찬장으로 가기</Btn>}
      {phase === "flag" && <Flag onDone={(n) => { setFlag(n); setPhase("seat"); }} />}
      {phase === "seat" && <Seats onDone={finish} />}
      {phase === "end" && (
        <>
          <Result tone={(flag >= 80 ? 1 : 2) + seats <= 3 ? "good" : "info"} title="만찬이 시작됐어요">{seats === 1 ? "손님들이 웃으며 이야기해요" : `자리를 ${seats}번 만에 정했어요`}</Result>
          <Callout title="실제로는 이래요">나라 사이의 행사에서는 국기와 자리 하나에도 예의를 갖춰요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>손님 배웅하기</Btn>
        </>
      )}
    </div>
  );
}


/** 태극기 도안. viewBox -36 -24 72 48 기준, 캔버스는 600×400 */
const RED = "#CD2E3A";
const BLUE = "#0047A0";
const INK = "#111111";
const W = 600;
const H = 400;
const barPaths = corners.flatMap((c) =>
  gwae[c.id].bars.map((on, i) => {
    const y = -4 + i * 3;
    return { c, d: on ? `M-6 ${y} h12 v2 h-12 z` : `M-6 ${y} h5.5 v2 h-5.5 z M0.5 ${y} h5.5 v2 h-5.5 z` };
  }),
);
const flagSvg = (fill: boolean) => {
  const f = (color: string) => `fill="${color}"`;
  if (!fill) {
    const dash = `fill="none" stroke="#8A93AD" stroke-width="0.5" stroke-dasharray="1.4 1"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-36 -24 72 48" width="${W}" height="${H}">
  <circle r="12" ${dash}/>
  ${corners.map((c) => `<rect x="-6" y="-4" width="12" height="8" transform="translate(${c.x * 18.3} ${c.y * 12.2}) rotate(${c.turn})" ${dash}/>`).join("")}
</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-36 -24 72 48" width="${W}" height="${H}">
  <rect x="-36" y="-24" width="72" height="48" fill="#fff"/>
  <g transform="rotate(-56.31)">
    <path d="M0 -12 A12 12 0 0 1 0 12 A6 6 0 0 1 0 0 A6 6 0 0 0 0 -12 Z" ${f(RED)}/>
    <path d="M0 -12 A12 12 0 0 0 0 12 A6 6 0 0 0 0 0 A6 6 0 0 1 0 -12 Z" ${f(BLUE)}/>
  </g>
  ${barPaths.map(({ c, d }) => `<path transform="translate(${c.x * 18.3} ${c.y * 12.2}) rotate(${c.turn})" d="${d}" ${f(INK)}/>`).join("")}
</svg>`;
};
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

type Tool = "red" | "blue" | "ink" | "erase";
const tools: { id: Tool; name: string; color: string; width: number }[] = [
  { id: "red", name: "빨강", color: RED, width: 46 },
  { id: "blue", name: "파랑", color: BLUE, width: 46 },
  { id: "ink", name: "검정", color: INK, width: 15 },
  { id: "erase", name: "지우개", color: "#fff", width: 40 },
];
/** 색 분류: 0 흰, 1 빨강, 2 파랑, 3 검정 */
const classOf = (r: number, g: number, b: number, a: number) => {
  if (a < 128) return 0;
  const pal = [[255, 255, 255], [205, 46, 58], [0, 71, 160], [17, 17, 17]];
  let best = 0;
  let bd = Infinity;
  pal.forEach(([pr, pg, pb], i) => {
    const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
};
/** 도안과 그림을 4px 격자로 비교. 한 칸 어긋난 것까지는 맞은 것으로 본다. */
function compare(drawn: ImageData, model: ImageData) {
  const S = 4;
  const cw = W / S;
  const ch = H / S;
  const grid = (img: ImageData) => {
    const g = new Uint8Array(cw * ch);
    for (let y = 0; y < ch; y++)
      for (let x = 0; x < cw; x++) {
        const i = ((y * S + 2) * W + x * S + 2) * 4;
        g[y * cw + x] = classOf(img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]);
      }
    return g;
  };
  const a = grid(drawn);
  const b = grid(model);
  const nearHas = (g: Uint8Array, x: number, y: number, c: number) => {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < cw && yy < ch && g[yy * cw + xx] === c) return true;
      }
    return false;
  };
  const score = (c: number) => {
    let tn = 0;
    let th = 0;
    let dn = 0;
    let dh = 0;
    for (let y = 0; y < ch; y++)
      for (let x = 0; x < cw; x++) {
        if (b[y * cw + x] === c) {
          tn++;
          if (nearHas(a, x, y, c)) th++;
        }
        if (a[y * cw + x] === c) {
          dn++;
          if (nearHas(b, x, y, c)) dh++;
        }
      }
    if (!tn || !dn) return 0;
    const cov = th / tn;
    const pre = dh / dn;
    return cov + pre ? (2 * cov * pre) / (cov + pre) : 0;
  };
  const parts = { red: score(1), blue: score(2), ink: score(3) };
  const total = Math.round(100 * (parts.red * 0.35 + parts.blue * 0.35 + parts.ink * 0.3));
  return { total, parts };
}

function Flag({ onDone }: { onDone: (acc: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useRef<ImageData | null>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<Tool>("red");
  const [drawn, setDrawn] = useState(false);
  const [res, setRes] = useState<ReturnType<typeof compare> | null>(null);
  const guide = useMemo(() => svgUrl(flagSvg(false)), []);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      const cx = off.getContext("2d")!;
      cx.drawImage(img, 0, 0, W, H);
      model.current = cx.getImageData(0, 0, W, H);
    };
    img.src = svgUrl(flagSvg(true));
  }, []);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const stroke = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const cx = canvas.current?.getContext("2d");
    if (!cx) return;
    const t = tools.find((x) => x.id === tool)!;
    cx.globalCompositeOperation = tool === "erase" ? "destination-out" : "source-over";
    cx.strokeStyle = t.color;
    cx.lineWidth = t.width;
    cx.lineCap = "round";
    cx.lineJoin = "round";
    cx.beginPath();
    cx.moveTo(from.x, from.y);
    cx.lineTo(to.x, to.y);
    cx.stroke();
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (res) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pos(e);
    last.current = p;
    stroke(p, { x: p.x + 0.01, y: p.y });
    setDrawn(true);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!last.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const p = pos(e);
    stroke(last.current, p);
    last.current = p;
  };
  const up = () => (last.current = null);
  const clear = () => {
    canvas.current?.getContext("2d")?.clearRect(0, 0, W, H);
    setDrawn(false);
  };
  const check = () => {
    const cx = canvas.current?.getContext("2d");
    if (!cx || !model.current) return;
    setRes(compare(cx.getImageData(0, 0, W, H), model.current));
  };
  const pct = (v: number) => Math.round(v * 100);

  return (
    <Board>
      <div className="rounded-3xl border-2 border-[#1B2559] bg-[#7A3E48] p-4 sm:p-6">
        <div className="relative aspect-[3/2] w-full bg-white shadow-[4px_4px_0_#1B2559]">
          <img src={guide} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
          {res && <img src={svgUrl(flagSvg(true))} alt="바른 태극기" className="pointer-events-none absolute inset-0 h-full w-full opacity-35" />}
          <canvas
            ref={canvas}
            width={W}
            height={H}
            data-flag-canvas
            role="img"
            aria-label="태극기를 그리는 종이"
            className={`relative block h-full w-full touch-none select-none ${res ? "" : "cursor-crosshair"}`}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          />
        </div>
      </div>
      {res ? (
        <>
          <Result tone={res.total >= 80 ? "good" : res.total >= 60 ? "info" : "bad"} title={`정확도 ${res.total}%`}>
            빨강 {pct(res.parts.red)} · 파랑 {pct(res.parts.blue)} · 검정 {pct(res.parts.ink)}
          </Result>
          <Btn data-act="next" tone="primary" className="self-end" onClick={() => onDone(res.total)}>자리 정하러 가기</Btn>
        </>
      ) : (
        <>
          <div className="flex items-center justify-center gap-3">
            <img src={svgUrl(flagSvg(true))} alt="견본 태극기" className="h-14 w-21 rounded border-2 border-[#1B2559]" />
            <p role="status" className="font-semibold">견본을 보고 점선 안에 그려요</p>
          </div>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="펜">
            {tools.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={tool === t.id} data-tool={t.id} onClick={() => setTool(t.id)} className={`flex items-center justify-center gap-2 rounded-2xl border-2 border-[#1B2559] py-3 font-bold focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${tool === t.id ? "bg-[#FFC93C]" : "bg-white"}`}>
                <span className="inline-block h-5 w-5 rounded-full border-2 border-[#1B2559]" style={{ background: t.color }} aria-hidden />
                {t.name}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Btn data-act="clear" className="flex-1" disabled={!drawn} onClick={clear}>전부 지우기</Btn>
            <Btn data-act="hang" tone="primary" className="flex-[2] !py-4" disabled={!drawn} onClick={check}>다 그렸어요</Btn>
          </div>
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
