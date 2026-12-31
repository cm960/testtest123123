import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { pick, type StageProps } from "../types";
import { Btn, Result } from "../ui";
import { Guide } from "./Guide";
import Bar, { type Quality } from "./Bar";

export type Base = "water" | "milk" | "soy";
export type Syrup = "none" | "vanilla" | "choco" | "caramel";
export type Build = { temp: "hot" | "ice"; decaf: boolean; shots: 1 | 2; base: Base; syrup: Syrup; pumps: number };
export type Ticket = Build & { id: number; drink: string; guest: string; ask: string[]; at: number; allergy: boolean };
type ServeResult = { tone: "good" | "info" | "bad"; title: string; text: string };

const TOTAL = 8;
const PATIENCE = 87_000;
const drinks: { name: string; base: Base; syrup: Syrup; pumps: number }[] = [
  { name: "아메리카노", base: "water", syrup: "none", pumps: 0 },
  { name: "카페 라떼", base: "milk", syrup: "none", pumps: 0 },
  { name: "바닐라 라떼", base: "milk", syrup: "vanilla", pumps: 2 },
  { name: "카페 모카", base: "milk", syrup: "choco", pumps: 3 },
  { name: "카라멜 마키아토", base: "milk", syrup: "caramel", pumps: 2 },
  { name: "카푸치노", base: "milk", syrup: "none", pumps: 0 },
  { name: "롱블랙", base: "water", syrup: "none", pumps: 0 },
];
/** 그날 손님 성향: 아이스 비율·요청 빈도가 날마다 다르다 */
const DAYS = [
  { name: "🥵 무더운 날", ice: 0.85, shots: 0.25, decaf: 0.15, soy: 0.3 },
  { name: "🥶 추운 날", ice: 0.2, shots: 0.35, decaf: 0.2, soy: 0.3 },
  { name: "🏢 회사원 점심", ice: 0.55, shots: 0.55, decaf: 0.1, soy: 0.25 },
  { name: "🤰 동네 주민 많은 날", ice: 0.5, shots: 0.15, decaf: 0.45, soy: 0.4 },
];
let day = DAYS[0];
/** 레시피 메뉴얼: 음료마다 뭘 넣는지 */
function Manual({ onClose }: { onClose: () => void }) {
  const syrupName: Record<Syrup, string> = { none: "", vanilla: "바닐라 시럽", choco: "초코 소스", caramel: "카라멜 시럽" };
  const baseName: Record<Base, string> = { water: "💧 물", milk: "🥛 우유", soy: "🫘 두유" };
  const baseTone: Record<Base, string> = { water: "bg-[#DCEBFF]", milk: "bg-white", soy: "bg-[#F3E7C9]" };
  const steps = ["컵", "원두", "샷", "채우기", "펌프"];
  const asks: [string, string][] = [
    ["아이스", "🧊 얼음 컵"],
    ["샷 추가", "2샷"],
    ["디카페인", "디카페인 원두"],
    ["두유로", "🫘 두유"],
  ];
  const head = "mt-4 mb-1.5 text-sm font-bold text-[#1B2559]/60";
  const chip = "rounded-full border-2 border-[#1B2559] px-2.5 py-0.5 text-sm font-semibold";
  // 단계 화면의 등장 효과(transform)가 남아 fixed가 그 상자에 갇히므로 body에 직접 그린다.
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#1B2559]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="manual-title" onClick={onClose}>
      <div className="slide-in max-h-full w-full max-w-md overflow-y-auto rounded-3xl border-2 border-[#1B2559] bg-[#FFFBEA] p-5 shadow-[6px_6px_0_#1B2559]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 id="manual-title" className="font-display text-2xl">📖 레시피 메뉴얼</h3>
          <Btn tone="plain" onClick={onClose} className="px-3 py-1.5 text-sm">
            닫기
          </Btn>
        </div>
        <p className={head}>음료</p>
        <ul className="grid gap-1.5">
          {drinks.map((d) => (
            <li key={d.name} className="flex items-center gap-2 rounded-xl border-2 border-[#1B2559] bg-white px-3 py-1.5">
              <b className="flex-1 text-base">{d.name}</b>
              <span className={`${chip} ${baseTone[d.base]}`}>{baseName[d.base]}</span>
              {d.pumps > 0 && (
                <span className={`${chip} bg-[#FFC93C]`}>
                  {syrupName[d.syrup]} <b className="tabular-nums">{d.pumps}번</b>
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className={head}>손님 요청 (기본은 뜨거운 컵 · 기본 원두 · 1샷)</p>
        <ul className="grid grid-cols-2 gap-1.5">
          {asks.map(([say, act]) => (
            <li key={say} className="rounded-xl border-2 border-[#1B2559] bg-white px-3 py-1.5 text-sm">
              <span className="text-[#1B2559]/60">“{say}”</span>
              <b className="block text-base">{act}</b>
            </li>
          ))}
        </ul>
        <p className="mt-1.5 rounded-xl bg-[#E0412E] px-3 py-1.5 text-center text-sm font-bold text-white">알레르기 손님에게 우유는 절대 안 돼요</p>
        <p className={head}>만드는 순서</p>
        <ol className="flex flex-wrap items-center gap-1 text-sm font-semibold">
          {steps.map((t, i) => (
            <li key={t} className="flex items-center gap-1">
              {i > 0 && <span aria-hidden>›</span>}
              <span className="rounded-lg bg-[#1B2559] px-2 py-0.5 text-white">{t}</span>
            </li>
          ))}
        </ol>
        <p className="mt-1.5 text-sm">
샷은 커서가 <b className="text-[#1E8E55]">초록</b>에 올 때 멈추고, 채우기는 고른 뒤 붓기를 꾹 눌러 <b className="text-[#3A7BFF]">파란 선</b> 사이까지
        </p>
        <p className="mt-3 text-xs text-[#1B2559]/60">메뉴얼을 보는 동안에도 손님은 기다려요.</p>
      </div>
    </div>,
    document.body,
  );
}

const guests = ["🧑", "👩", "👴", "👧", "🧔", "👩‍🦱", "👨‍🦳", "🧑‍💼"];

let seq = 0;
function makeTicket(): Ticket {
  const d = pick(drinks);
  const t: Ticket = { temp: "hot", decaf: false, shots: 1, base: d.base, syrup: d.syrup, pumps: d.pumps, id: ++seq, drink: d.name, guest: pick(guests), ask: [], at: Date.now(), allergy: false };
  t.temp = Math.random() < day.ice ? "ice" : "hot";
  if (Math.random() < day.shots) {
    t.shots = 2;
    t.ask.push("샷 추가");
  }
  if (Math.random() < day.decaf) {
    t.decaf = true;
    t.ask.push("디카페인");
  }
  if (d.base === "milk" && Math.random() < day.soy) {
    t.base = "soy";
    t.allergy = true;
    t.ask.push("두유로 바꿔 주세요 (우유 알레르기)");
  }
  return t;
}

function diff(t: Ticket, b: Build) {
  const m: string[] = [];
  if (t.temp !== b.temp) m.push(t.temp === "ice" ? "아이스를 뜨겁게 만들었어요" : "뜨거운 음료를 아이스로 만들었어요");
  if (t.decaf !== b.decaf) m.push(t.decaf ? "디카페인 요청을 놓쳤어요" : "디카페인이 아닌데 디카페인 원두를 썼어요");
  if (t.shots !== b.shots) m.push(t.shots === 2 ? "샷 추가를 빠뜨렸어요" : "샷을 하나 더 넣었어요");
  if (t.base !== b.base) m.push(t.allergy && b.base === "milk" ? "우유 알레르기 손님에게 우유를 넣었어요!" : "물·우유를 잘못 넣었어요");
  if (t.syrup !== b.syrup) m.push(t.syrup === "none" ? "안 넣어도 되는 시럽을 넣었어요" : "시럽·소스를 잘못 넣었어요");
  else if (t.pumps !== b.pumps) m.push(b.pumps > t.pumps ? `펌프를 ${b.pumps - t.pumps}번 더 눌러 너무 달아요` : `펌프가 ${t.pumps - b.pumps}번 모자라 싱거워요`);
  return m;
}

export default function Rush({ change, note, done, mem, stats }: StageProps) {
  const todayDay = useRef((mem.rushDay as (typeof DAYS)[number]) ?? (mem.rushDay = pick(DAYS))).current;
  day = todayDay;
  const [queue, setQueue] = useState<Ticket[]>(() => [makeTicket(), makeTicket()]);
  const [made, setMade] = useState(2);
  const [sel, setSel] = useState<number | null>(null);
  const [served, setServed] = useState(0);
  const [manual, setManual] = useState(false);
  const [open, setOpen] = useState<number[]>([]); // 상세히 보기를 누른 주문
  const [dirty, setDirty] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [warn, setWarn] = useState(false);
  const [lost, setLost] = useState(0);
  const [last, setLast] = useState<ServeResult | null>(null);
  const [now, setNow] = useState(Date.now());
  const madeRef = useRef(2);
  const queueRef = useRef(queue);
  queueRef.current = queue;
  const changeRef = useRef(change);
  changeRef.current = change;
  const patience = stats.hp < 30 ? PATIENCE * 0.8 : PATIENCE;
  const finished = served + lost >= TOTAL;

  useEffect(() => {
    if (finished) return;
    const t = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      const gone = queueRef.current.filter((x) => n - x.at > patience);
      if (gone.length) {
        queueRef.current = queueRef.current.filter((x) => !gone.includes(x));
        setLost((l) => l + gone.length);
        changeRef.current({ perf: -6 * gone.length, stress: 5 * gone.length });
        note("bad", "너무 오래 기다린 손님이 음료를 받지 못하고 떠났어요.");
        setSel((s) => (gone.some((g) => g.id === s) ? null : s));
        setQueue((q) => q.filter((x) => !gone.some((g) => g.id === x.id)));
      }
    }, 500);
    const spawn = window.setInterval(() => {
      if (madeRef.current >= TOTAL) return;
      madeRef.current++;
      setMade(madeRef.current);
      setQueue((q) => [...q, makeTicket()]);
    }, 9000);
    return () => {
      window.clearInterval(t);
      window.clearInterval(spawn);
    };
  }, [finished, patience, note]);

  // 손님이 다 빠졌는데 아직 올 손님이 있으면 바로 다음 손님
  useEffect(() => {
    if (!queue.length && madeRef.current < TOTAL) {
      madeRef.current++;
      setMade(madeRef.current);
      setQueue([makeTicket()]);
    }
  }, [queue.length]);

  const ticket = queue.find((t) => t.id === sel) ?? null;
  const choose = (id: number) => {
    if (dirty && ticket && id !== sel) return setWarn(true);
    setWarn(false);
    setSel(id);
  };

  const serve = (b: Build, q: Quality) => {
    if (!ticket) return;
    const m = diff(ticket, b);
    const allergyMiss = ticket.allergy && b.base === "milk";
    change({ hp: -3, stress: 1 });
    if (q.spilled) change({ hp: -2 });
    if (!m.length) {
      const fillIssue = q.spilled ? "음료가 넘쳤어요" : q.fill === "low" ? "양이 적어요" : q.fill === "high" ? "양이 많아요" : "";
      const issues = [q.badShots > 0 ? "샷 추출이 어긋났어요" : "", fillIssue].filter(Boolean).join(" · ");
      change({ perf: 5 - 2 * q.badShots - Number(q.fill !== "target") });
      setLast(issues
        ? { tone: "info", title: "제조 품질이 아쉬워요", text: issues }
        : { tone: "good", title: "완벽한 한 잔!", text: `${ticket.drink}를 내보냈어요.` });
    } else if (allergyMiss) {
      change({ perf: -10, stress: 8 });
      note("bad", "우유 알레르기가 있는 손님에게 우유를 넣을 뻔했어요. 다행히 손님이 마시기 전에 알아챘어요.");
      setLast({ tone: "bad", title: "주문과 달라요", text: "손님: 이거 우유 들어갔죠? 저 알레르기 있다고 했는데요! 다시 만들어 드렸어요." });
    } else {
      change({ perf: -4 * m.length });
      note("bad", m[0]);
      setLast({ tone: "bad", title: "주문과 달라요", text: `손님이 고개를 갸웃해요. ${m.join(", ")}.` });
    }
    setServed((s) => s + 1);
    setQueue((q) => q.filter((x) => x.id !== ticket.id));
    setSel(null);
  };

  useEffect(() => {
    if (finished) {
      mem.sold = served;
      if (lost === 0) note("good", "점심 피크 동안 떠난 손님 없이 모든 주문을 받았어요.");
    }
  }, [finished, served, lost, mem, note]);

  if (finished) {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={lost ? "info" : "good"} title={lost ? "점심 피크 끝! 떠난 손님이 있어요" : "점심 피크 끝! 한 명도 안 놓쳤어요"}>
          음료 {served}잔 완성, 떠난 손님 {lost}명
        </Result>
        <Btn tone="primary" onClick={done} className="self-end">
          한숨 돌리기
        </Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Guide
        goal="주문을 확인하고 만들어요. 막대가 다 줄어든 손님은 떠나요."
        action={
          <Btn tone="plain" onClick={() => setManual(true)} className="px-3 py-1.5 text-sm">
            📖 메뉴얼
          </Btn>
        }
      />
      {manual && <Manual onClose={() => setManual(false)} />}
      <p className="text-sm text-[#1B2559]/70">
        {todayDay.name} · 손님 {TOTAL}명 중 {made}명 도착 · 완료 {served} · 떠남 {lost}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {queue.map((t) => {
          const left = Math.max(0, 1 - (now - t.at) / patience);
          const shown = open.includes(t.id);
          return (
            <div key={t.id} data-ticket={t.id} className={`rounded-2xl border-2 bg-[#FFFDF2] p-3 ${sel === t.id ? "border-[#3A7BFF] ring-4 ring-[#3A7BFF]/30" : "border-[#1B2559]"}`}>
              <div className="flex items-center gap-2">
                <span className="text-2xl" aria-hidden>{t.guest}</span>
                <span className="flex-1 font-bold">주문 {t.id}번</span>
                <Btn tone="plain" data-act="detail" aria-expanded={shown} onClick={() => setOpen((o) => (shown ? o.filter((x) => x !== t.id) : [...o, t.id]))} className="px-2.5 py-1 text-sm">
                  {shown ? "접기" : "상세히 보기"}
                </Btn>
                <Btn tone={sel === t.id ? "on" : "primary"} data-act="make" disabled={sel === t.id} onClick={() => choose(t.id)} className="px-2.5 py-1 text-sm">
                  {sel === t.id ? "만드는 중" : "만들기"}
                </Btn>
              </div>
              {shown && (
                <div className="mt-2 rounded-xl border-2 border-dashed border-[#1B2559]/30 bg-white px-3 py-1.5">
                  <p className="font-bold">
                    {t.temp === "ice" ? "아이스" : "따뜻한"} {t.drink}
                  </p>
                  {t.ask.length > 0 && (
                    <ul className="text-sm">
                      {t.ask.map((a) => (
                        <li key={a} className={a.includes("알레르기") ? "font-bold text-[#E0412E]" : ""}>
                          · {a}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#1B2559]/10">
                <div className="h-full" style={{ width: `${left * 100}%`, background: left < 0.3 ? "#E0412E" : "#2BB673" }} />
              </div>
            </div>
          );
        })}
      </div>
      {warn && dirty && <p role="status" className="text-center text-sm font-bold text-[#E0412E]">만들던 컵을 버려야 다른 주문을 받을 수 있어요</p>}

      {ticket && (
        <Bar
          key={`${ticket.id}-${nonce}`}
          ticket={ticket}
          onServe={serve}
          onDirty={setDirty}
          onDiscard={() => {
            setNonce((n) => n + 1);
            setWarn(false);
          }}
        />
      )}
      {last && (
        <Result key={served} tone={last.tone} title={last.title}>
          {last.text}
        </Result>
      )}
    </div>
  );
}
