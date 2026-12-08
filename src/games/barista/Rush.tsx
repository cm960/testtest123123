import { useEffect, useRef, useState } from "react";
import { pick, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { Guide } from "./Guide";

type Base = "water" | "milk" | "soy";
type Syrup = "none" | "vanilla" | "choco" | "caramel";
type Build = { temp: "hot" | "ice"; decaf: boolean; shots: 1 | 2; base: Base; syrup: Syrup };
type Ticket = Build & { id: number; drink: string; guest: string; ask: string[]; at: number; allergy: boolean };

const TOTAL = 8;
const PATIENCE = 50_000;
const drinks: { name: string; base: Base; syrup: Syrup }[] = [
  { name: "아메리카노", base: "water", syrup: "none" },
  { name: "카페 라떼", base: "milk", syrup: "none" },
  { name: "바닐라 라떼", base: "milk", syrup: "vanilla" },
  { name: "카페 모카", base: "milk", syrup: "choco" },
  { name: "카라멜 마키아토", base: "milk", syrup: "caramel" },
  { name: "카푸치노", base: "milk", syrup: "none" },
  { name: "롱블랙", base: "water", syrup: "none" },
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
  const syrupName: Record<Syrup, string> = { none: "없음", vanilla: "바닐라 시럽", choco: "초코 소스", caramel: "카라멜 시럽" };
  const baseName: Record<Base, string> = { water: "💧 물", milk: "🥛 우유", soy: "🫘 두유" };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#1B2559]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="manual-title" onClick={onClose}>
      <div className="slide-in w-full max-w-md rounded-3xl border-2 border-[#1B2559] bg-[#FFFBEA] p-5 shadow-[6px_6px_0_#1B2559]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 id="manual-title" className="font-display text-2xl">📖 레시피 메뉴얼</h3>
          <Btn tone="plain" onClick={onClose} className="px-3 py-1.5 text-sm">
            닫기
          </Btn>
        </div>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b-2 border-[#1B2559] text-left">
              <th className="py-1.5">음료</th>
              <th className="py-1.5">채우기</th>
              <th className="py-1.5">시럽·소스</th>
            </tr>
          </thead>
          <tbody>
            {drinks.map((d) => (
              <tr key={d.name} className="border-b border-dashed border-[#1B2559]/30">
                <td className="py-1.5 font-semibold">{d.name}</td>
                <td className="py-1.5">{baseName[d.base]}</td>
                <td className="py-1.5">{syrupName[d.syrup]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 font-bold">손님 요청은 이렇게</p>
        <ul className="mt-1 grid gap-1 text-sm">
          <li>· 기본은 <b>뜨거운 컵, 기본 원두, 1샷</b></li>
          <li>· "아이스" → 🧊 얼음 컵</li>
          <li>· "샷 추가" → 2샷</li>
          <li>· "디카페인" → 디카페인 원두</li>
          <li>
            · "두유로 바꿔 주세요" → 🫘 두유. <span className="font-bold text-[#E0412E]">알레르기는 절대 틀리면 안 돼요</span>
          </li>
        </ul>
        <p className="mt-3 text-xs text-[#1B2559]/60">메뉴얼을 보는 동안에도 손님은 기다려요.</p>
      </div>
    </div>
  );
}

const guests = ["🧑", "👩", "👴", "👧", "🧔", "👩‍🦱", "👨‍🦳", "🧑‍💼"];
const blank: Build = { temp: "hot", decaf: false, shots: 1, base: "water", syrup: "none" };

let seq = 0;
function makeTicket(): Ticket {
  const d = pick(drinks);
  const t: Ticket = { ...blank, base: d.base, syrup: d.syrup, id: ++seq, drink: d.name, guest: pick(guests), ask: [], at: Date.now(), allergy: false };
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
  if (t.syrup !== b.syrup) m.push("시럽·소스를 잘못 넣었어요");
  return m;
}

function Seg<T extends string | number | boolean>({ label, value, set, opts }: { label: string; value: T; set: (v: T) => void; opts: [T, string][] }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {opts.map(([v, l]) => (
          <Btn key={String(v)} tone={value === v ? "on" : "plain"} onClick={() => set(v)} aria-pressed={value === v} className="px-3 py-2 text-sm">
            {l}
          </Btn>
        ))}
      </div>
    </fieldset>
  );
}

export default function Rush({ change, note, done, mem, stats }: StageProps) {
  const todayDay = useRef((mem.rushDay as (typeof DAYS)[number]) ?? (mem.rushDay = pick(DAYS))).current;
  day = todayDay;
  const [queue, setQueue] = useState<Ticket[]>(() => [makeTicket(), makeTicket()]);
  const [made, setMade] = useState(2);
  const [sel, setSel] = useState<number | null>(null);
  const [b, setB] = useState<Build>(blank);
  const [served, setServed] = useState(0);
  const [manual, setManual] = useState(false);
  const [lost, setLost] = useState(0);
  const [last, setLast] = useState<{ ok: boolean; text: string } | null>(null);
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
        changeRef.current({ perf: -8 * gone.length, stress: 6 * gone.length });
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

  const serve = () => {
    if (!ticket) return;
    const m = diff(ticket, b);
    const allergyMiss = ticket.allergy && b.base === "milk";
    change({ hp: -3, stress: 1 });
    if (!m.length) {
      change({ perf: 4 });
      setLast({ ok: true, text: `${ticket.drink} 완벽해요! 손님이 웃으며 받아 갔어요.` });
    } else if (allergyMiss) {
      change({ perf: -14, stress: 10 });
      note("bad", "우유 알레르기가 있는 손님에게 우유를 넣을 뻔했어요. 다행히 손님이 마시기 전에 알아챘어요.");
      setLast({ ok: false, text: "손님: 이거 우유 들어갔죠? 저 알레르기 있다고 했는데요! 다시 만들어 드렸어요." });
    } else {
      change({ perf: -4 * m.length });
      note("bad", m[0]);
      setLast({ ok: false, text: `손님이 고개를 갸웃해요. ${m.join(", ")}.` });
    }
    setServed((s) => s + 1);
    setQueue((q) => q.filter((x) => x.id !== ticket.id));
    setSel(null);
    setB(blank);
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
        goal="손님 8명의 음료를 주문서대로 만들기. 막대가 다 줄어든 손님은 떠나요."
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
          return (
            <button
              key={t.id}
              onClick={() => {
                setSel(t.id);
                setB(blank);
              }}
              aria-pressed={sel === t.id}
              className={`rounded-2xl border-2 bg-[#FFFDF2] p-3 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${
                sel === t.id ? "border-[#3A7BFF] ring-4 ring-[#3A7BFF]/30" : "border-[#1B2559]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-2xl" aria-hidden>{t.guest}</span>
                <span className="font-bold">
                  {t.temp === "ice" ? "아이스" : "따뜻한"} {t.drink}
                </span>
              </div>
              {t.ask.length > 0 && (
                <ul className="mt-1 text-sm">
                  {t.ask.map((a) => (
                    <li key={a} className={a.includes("알레르기") ? "font-bold text-[#E0412E]" : ""}>
                      · {a}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#1B2559]/10">
                <div className="h-full" style={{ width: `${left * 100}%`, background: left < 0.3 ? "#E0412E" : "#2BB673" }} />
              </div>
            </button>
          );
        })}
      </div>

      {ticket && (
        <Panel>
          <>
            <p className="font-bold">
              만드는 중: {ticket.temp === "ice" ? "아이스" : "따뜻한"} {ticket.drink}
            </p>
            <div className="mt-3 grid gap-4">
              <Seg label="컵" value={b.temp} set={(v) => setB({ ...b, temp: v })} opts={[["hot", "☕ 뜨거운 컵"], ["ice", "🧊 얼음 컵"]]} />
              <Seg label="원두" value={b.decaf} set={(v) => setB({ ...b, decaf: v })} opts={[[false, "기본 원두"], [true, "디카페인 원두"]]} />
              <Seg label="에스프레소 샷" value={b.shots} set={(v) => setB({ ...b, shots: v })} opts={[[1, "1샷"], [2, "2샷"]]} />
              <Seg label="채우기" value={b.base} set={(v) => setB({ ...b, base: v })} opts={[["water", "💧 물"], ["milk", "🥛 우유"], ["soy", "🫘 두유"]]} />
              <Seg label="시럽·소스" value={b.syrup} set={(v) => setB({ ...b, syrup: v })} opts={[["none", "없음"], ["vanilla", "바닐라 시럽"], ["choco", "초코 소스"], ["caramel", "카라멜 시럽"]]} />
            </div>
            <Btn tone="primary" onClick={serve} className="mt-5 w-full">
              손님께 내보내기
            </Btn>
          </>
        </Panel>
      )}
      {last && (
        <Result key={served} tone={last.ok ? "good" : "bad"} title={last.ok ? "완벽한 한 잔!" : "주문과 달라요"}>
          {last.text}
        </Result>
      )}
    </div>
  );
}
