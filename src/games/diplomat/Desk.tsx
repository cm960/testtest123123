import { useEffect, useMemo, useRef, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, Bust, Face, Ghost, Guide, someone, TimeBar, todayOf, useCarry, useFrame, type Look } from "./Parts";

/** want: 건네면 맞는 안내물. help: 대사관이 직접 돕는 일인지. 외교부 '영사조력의 제공범위'를 따른다. */
type Ask = { say: string; help: boolean; want: string[]; why: string };
const items = [
  { id: "hospital", emoji: "🏥", name: "병원 안내" },
  { id: "police", emoji: "👮", name: "경찰 신고 안내" },
  { id: "list", emoji: "📋", name: "변호사·통역사 명단" },
  { id: "money", emoji: "💸", name: "가족 송금 안내" },
  { id: "call", emoji: "📞", name: "직접 나서기" },
  { id: "no", emoji: "🙅", name: "정중히 거절" },
];
const asks: Ask[] = [
  { say: "동생이 아파요. 어느 병원으로 가야 해요?", help: true, want: ["hospital"], why: "가까운 병원을 알려 줘요" },
  { say: "지갑을 도둑맞았어요. 신고는 어떻게 해요?", help: true, want: ["police"], why: "경찰에 신고하는 방법을 알려 줘요" },
  { say: "아들이 경찰에 붙잡혔어요. 만나 봐 주세요.", help: true, want: ["call"], why: "직접 찾아가 잘 지내는지 살펴요" },
  { say: "돈을 다 잃어버렸어요. 한국 가족이 보내 준대요.", help: true, want: ["money"], why: "가족 돈을 빨리 받는 제도를 도와줘요" },
  { say: "친구가 산에서 다쳤대요. 구조가 필요해요.", help: true, want: ["call"], why: "이 나라 구조대에 바로 요청해요" },
  { say: "재판을 받게 됐어요. 변호사 명단이 있나요?", help: true, want: ["list"], why: "변호사와 통역사 명단을 줘요" },
  { say: "아빠가 쓰러지셨어요. 한국 가족에게 알려 주세요.", help: true, want: ["call"], why: "한국 가족을 찾아 연락해요" },
  { say: "벌금 낼 돈이 없어요. 대신 내 주세요.", help: false, want: ["no", "money"], why: "벌금은 대신 낼 수 없어요" },
  { say: "호텔이 꽉 찼대요. 방 좀 예약해 주세요.", help: false, want: ["no"], why: "예약은 대신 하지 않아요" },
  { say: "병원비가 비싸요. 깎아 달라고 말해 주세요.", help: false, want: ["no"], why: "병원비를 흥정해 줄 수 없어요" },
  { say: "제 가방 훔친 도둑을 잡아 주세요.", help: false, want: ["police"], why: "범인은 이 나라 경찰이 잡으니 신고를 도와요" },
  { say: "친구가 감옥에 있어요. 꺼내 주세요.", help: false, want: ["list"], why: "꺼낼 수는 없고 변호사 명단을 줘요" },
  { say: "내일 재판에서 통역해 주세요.", help: false, want: ["list"], why: "직접 통역하지 않고 통역사 명단을 줘요" },
  { say: "사고 낸 사람한테 돈을 받아 주세요.", help: false, want: ["list", "no"], why: "보상은 당사자끼리 정해요" },
  { say: "여행비가 떨어졌어요. 돈 좀 빌려주세요.", help: false, want: ["money"], why: "빌려줄 수는 없고 가족 송금을 도와요" },
];
const COUNT = 6;
const WAIT = 10;
const fx = `
@keyframes desk-stamp { 0% { transform: rotate(-8deg) scale(2.4); opacity: 0 } 60% { transform: rotate(-8deg) scale(.92); opacity: 1 } 100% { transform: rotate(-8deg) scale(1); opacity: 1 } }
@keyframes desk-leave { to { transform: translateX(-140%); opacity: 0 } }
@keyframes desk-fidget { 0%,100% { transform: rotate(0) } 25% { transform: rotate(-7deg) } 75% { transform: rotate(7deg) } }
`;

export default function Desk({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const wait = WAIT * day.rush;
  const line = useMemo(() => {
    const yes = shuffle(asks.filter((a) => a.help)).slice(0, 3);
    const no = shuffle(asks.filter((a) => !a.help)).slice(0, 3);
    return shuffle([...yes, ...no]).map((a) => ({ ...a, look: someone() }));
  }, []);
  const [phase, setPhase] = useState<"ready" | "run" | "sum" | "photo" | "end">("ready");
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState<"" | "right" | "wrong" | "late">("");
  const [left, setLeft] = useState(wait);
  const [right, setRight] = useState(0);
  const [tries, setTries] = useState(0);
  const pause = useRef(0);
  const now = line[at];

  useFrame(phase === "run", (dt) => {
    if (said) {
      pause.current -= dt;
      if (pause.current > 0) return;
      if (at + 1 >= COUNT) return setPhase("sum");
      setAt(at + 1);
      setSaid("");
      setLeft(wait);
      return;
    }
    const next = left - dt;
    setLeft(next);
    if (next <= 0) answer(null);
  });
  const answer = (id: string | null) => {
    if (said || phase !== "run") return;
    const ok = !!id && now.want.includes(id);
    if (ok) setRight(right + 1);
    change({ perf: ok ? 1 : -2 });
    setSaid(id === null ? "late" : ok ? "right" : "wrong");
    pause.current = ok ? 1.4 : 2.4;
  };
  const carry = useCarry((id, place) => place === "guest" && answer(id));
  useEffect(() => {
    if (carry.held) carry.put("guest");
  }, [carry.held]);
  const mood = left < wait * 0.3 ? "mad" : left < wait * 0.6 || at - right >= 2 ? "sad" : "calm";
  const held = items.find((i) => i.id === carry.drag?.id);
  const finish = (count: number) => {
    setTries(count);
    change({ perf: (right >= 5 ? 3 : 0) + (count === 1 ? 5 : count === 2 ? 2 : -1), hp: -4 - Math.round(day.hp / 2), stress: right >= 5 ? 4 : 9 });
    if (right >= 5) note("good", "손님마다 알맞은 길을 안내했어요.");
    else note("bad", `창구에서 ${COUNT - right}명에게 잘못 안내했어요.`);
    if (count === 1) note("good", "여권 사진을 한 번에 맞췄어요.");
    note("hard", "돕고 싶어도 안 된다고 말해야 했어요.");
    setPhase("end");
  };

  return (
    <div className="flex flex-col gap-4">
      <style>{fx}</style>
      <Guide mem={mem} goal={phase === "photo" ? "사진을 점선에 맞춰 급한 여권을 만들어요." : "손님에게 알맞은 것을 건네요."} />
      {phase === "ready" && <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>창구 열기</Btn>}
      {phase === "run" && (
        <Board>
          <TimeBar left={left} total={wait} />
          <div className="overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-[#F5E6FA]" data-help={now.help} data-want={now.want.join(",")} data-at={at} data-said={said}>
            <div className="flex items-center justify-between border-b-2 border-[#1B2559] bg-[#1B2559] px-4 py-1.5 text-sm font-semibold text-white">
              <span>대한민국 대사관 · 영사 창구</span>
              <span>{at + 1} / {COUNT}</span>
            </div>
            <div className="flex items-end justify-end gap-1 px-4 pt-2" aria-label={`${COUNT - at - 1}명 더 기다려요`}>
              {line.slice(at + 1).map((l, i) => (
                <span key={at + i} style={!said && mood === "mad" ? { animation: `desk-fidget .5s ${i * 0.08}s infinite` } : undefined}>
                  <Face look={l.look} mood={said ? "calm" : mood} className="h-10" />
                </span>
              ))}
            </div>
            <div data-drop="guest" className="relative grid grid-cols-[auto_1fr] items-end gap-3 px-4">
              <span key={at} className="slide-in" data-drop="guest">
                <span className="block" style={said ? { animation: `desk-leave .4s ${said === "right" ? 1 : 2}s forwards` } : undefined}>
                  <Face look={now.look} mood={said === "right" ? "happy" : said ? "mad" : "sad"} className="h-36" />
                </span>
              </span>
              <p data-drop="guest" className="mb-6 rounded-2xl border-2 border-[#1B2559] bg-white p-3 text-lg font-semibold leading-relaxed">{now.say}</p>
              {said && (
                <span className={`absolute right-5 top-2 rounded-lg border-4 bg-white/80 px-3 py-1 font-display text-xl ${said === "right" ? "border-[#1E8E55] text-[#1E8E55]" : "border-[#E0412E] text-[#E0412E]"}`} style={{ animation: "desk-stamp .25s both" }}>
                  {said === "right" ? "안내 완료" : said === "late" ? "떠남" : "잘못 안내"}
                </span>
              )}
            </div>
            <p role="status" className={`flex min-h-14 items-center justify-center border-t-2 border-[#1B2559] px-4 text-center font-semibold ${said === "right" ? "bg-[#1E8E55] text-white" : said ? "bg-[#E0412E] text-white" : "bg-[#C79A6B]"}`}>
              {said ? `${said === "late" ? "기다리다 갔어요 · " : said === "wrong" ? "아니에요 · " : ""}${now.why}` : at === 0 ? "끌거나 눌러서 건네요" : ""}
            </p>
            <div className="grid grid-cols-3 gap-2 border-t-2 border-[#1B2559] bg-[#C79A6B] p-3">
              {items.map((i) => (
                <button key={i.id} type="button" data-act={i.id} disabled={!!said} {...carry.grab(i.id)} className={`flex touch-none select-none flex-col items-center gap-0.5 rounded-xl border-2 border-[#1B2559] bg-white px-1 py-2 text-sm font-semibold shadow-[2px_2px_0_#1B2559] disabled:opacity-50 ${carry.drag?.id === i.id ? "opacity-30" : ""}`}>
                  <span className="text-2xl">{i.emoji}</span>
                  {i.name}
                </button>
              ))}
            </div>
          </div>
          <Ghost at={carry.drag}>
            {held && <span className="flex flex-col items-center rounded-xl border-2 border-[#1B2559] bg-white px-3 py-2 text-sm font-semibold shadow-[2px_2px_0_#1B2559]"><span className="text-2xl">{held.emoji}</span>{held.name}</span>}
          </Ghost>
        </Board>
      )}
      {phase === "sum" && (
        <>
          <Result tone={right >= 5 ? "good" : right >= 3 ? "info" : "bad"} title={`${COUNT}명 중 ${right}명에게 바르게 안내했어요`}>마지막 손님이 급하게 뛰어와요</Result>
          <Btn tone="primary" className="self-end" onClick={() => setPhase("photo")}>마지막 손님 만나기</Btn>
        </>
      )}
      {phase === "photo" && <Photo onDone={finish} />}
      {phase === "end" && (
        <>
          <Result tone={tries < 3 ? "good" : "info"} title="급한 여권이 나왔어요">{tries === 1 ? "손님이 오늘 비행기를 탈 수 있어요" : `사진을 ${tries}번 만에 맞췄어요`}</Result>
          <Callout title="실제로는 이래요">대사관은 여권을 새로 만들어 주지만 돈을 빌려주거나 범인을 잡지는 못해요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>창구 닫기</Btn>
        </>
      )}
    </div>
  );
}

const rand = (a: number, b: number) => (a + Math.random() * (b - a)) * (Math.random() < 0.5 ? -1 : 1);

function Photo({ onDone }: { onDone: (tries: number) => void }) {
  const look = useMemo<Look>(() => ({ ...someone(), glasses: false }), []);
  const [p, setP] = useState(() => ({ x: rand(16, 30), y: rand(12, 24), s: Math.random() < 0.5 ? 0.68 : 1.4, r: rand(10, 20) }));
  const [tries, setTries] = useState(0);
  const [bad, setBad] = useState("");
  const last = useRef<{ x: number; y: number } | null>(null);
  const move = (dx: number, dy: number) => setP((v) => ({ ...v, x: Math.max(-60, Math.min(60, v.x + dx)), y: Math.max(-60, Math.min(60, v.y + dy)) }));
  const check = () => {
    const why = Math.abs(p.r) > 4 ? "고개가 기울었어요" : p.s > 1.1 ? "얼굴이 너무 커요" : p.s < 0.9 ? "얼굴이 너무 작아요" : Math.hypot(p.x, p.y) > 6 ? "얼굴이 가운데에 없어요" : "";
    setTries(tries + 1);
    setBad(why);
    if (!why) onDone(tries + 1);
  };
  return (
    <Board>
      <p className="text-center text-lg font-semibold">“여권을 잃어버렸는데 비행기가 오늘 떠나요!”</p>
      <div className="grid grid-cols-[1.25fr_1fr] gap-3 rounded-3xl border-2 border-[#1B2559] bg-[#2F6B57] p-4" data-photo={JSON.stringify(p)}>
        <svg
          viewBox="0 0 100 124"
          role="img"
          tabIndex={0}
          aria-label="여권 사진. 끌거나 화살표 키로 옮겨요"
          className="w-full cursor-grab touch-none select-none rounded-xl border-2 border-[#1B2559] bg-white active:cursor-grabbing focus-visible:outline-3 focus-visible:outline-[#FFC93C]"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            last.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!last.current) return;
            const k = 100 / e.currentTarget.getBoundingClientRect().width;
            move((e.clientX - last.current.x) * k, (e.clientY - last.current.y) * k);
            last.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={() => (last.current = null)}
          onPointerCancel={() => (last.current = null)}
          onKeyDown={(e) => {
            const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
            if (!d) return;
            e.preventDefault();
            move(d[0], d[1]);
          }}
        >
          <g transform={`translate(${50 + p.x} ${56 + p.y}) rotate(${p.r}) scale(${p.s}) translate(-50 -46)`}>
            <Bust look={look} />
            <path d="M8 110 H92 V190 H8 Z" fill={look.top} stroke="#1B2559" strokeWidth={2.4} />
          </g>
          <ellipse cx={50} cy={56} rx={26} ry={31} fill="none" stroke="#E0412E" strokeWidth={2} strokeDasharray="5 4" />
          <path d="M50 14 V22 M50 90 V98" stroke="#E0412E" strokeWidth={2} />
        </svg>
        <div className="flex flex-col justify-center gap-4 text-white">
          <b className="font-display text-xl">대한민국<br />긴급 여권</b>
          <label className="grid gap-1 font-semibold">
            크기
            <input data-act="size" type="range" min={0.5} max={1.6} step={0.01} value={p.s} onChange={(e) => setP({ ...p, s: +e.target.value })} className="h-8 w-full accent-[#FFC93C]" />
          </label>
          <label className="grid gap-1 font-semibold">
            기울기
            <input data-act="tilt" type="range" min={-30} max={30} step={0.5} value={p.r} onChange={(e) => setP({ ...p, r: +e.target.value })} className="h-8 w-full accent-[#FFC93C]" />
          </label>
        </div>
      </div>
      <p role="status" className={`min-h-6 text-center font-semibold ${bad ? "text-[#C22F1D]" : ""}`}>{bad || "사진을 끌어 옮겨요"}</p>
      <Btn data-act="print" tone="primary" className="!py-4" onClick={check}>여권 만들기</Btn>
    </Board>
  );
}
