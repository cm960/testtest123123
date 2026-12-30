import { useMemo, useRef, useState } from "react";
import { josa, shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Guide, TimeBar, todayOf, useFrame } from "./Parts";

type Kind = "fish" | "pork" | "stew";
type Dish = { kind: Kind; state: "wait" | "cook" | "done"; good: boolean };
type Order = { id: number; table: number; dishes: Dish[]; left: number; cold: number };
/** cook: 0~1 익는 중, 1~1.4 다 됨, 그 뒤로는 탐. risk: 눌어붙거나 끓어넘치는 정도 */
type Pan = { order: Order; dish: Dish; cook: number; risk: number; flipped: boolean; hurt: boolean } | null;

const TOTAL = 80;
const PATIENCE = 38;
const names: Record<Kind, string> = { fish: "생선구이", pork: "제육볶음", stew: "된장찌개" };
const speed: Record<Kind, number> = { fish: 1 / 10, pork: 1 / 9, stew: 1 / 12 };
const care: Record<Kind, string> = { fish: "뒤집기", pork: "볶기", stew: "불 줄이기" };
const ORDERS = 6;

export default function Line({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const plan = useMemo(() => {
    const tables = shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
    const sizes = [1, ...shuffle([2, 2, 1, 2, 1])];
    return sizes.map((n, id): Order => ({
      id, table: tables[id], left: PATIENCE, cold: 0,
      dishes: Array.from({ length: n }, () => {
        const r = Math.random();
        return { kind: r < day.stew ? "stew" : r < day.stew + (1 - day.stew) / 2 ? "fish" : "pork", state: "wait", good: true };
      }),
    }));
  }, [day]);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [msg, setMsg] = useState("");
  const [, draw] = useState(0);
  const g = useRef({
    t: 0, came: 0, next: 0, orders: [] as Order[], pans: [null, null, null] as Pan[],
    served: 0, perfect: 0, lost: 0, burnt: 0,
  }).current;

  const finish = () => {
    setPhase("end");
    g.lost += g.orders.length + (ORDERS - g.came);
    g.orders = [];
    g.pans = [null, null, null];
    change({ perf: Math.max(-12, g.perfect * 4 + (g.served - g.perfect) * 1 - g.lost * 5 - g.burnt * 2), hp: -9 - day.hp, stress: 5 + g.lost * 3 });
    if (!g.lost && !g.burnt) note("good", "밀린 주문을 하나도 놓치지 않았어요.");
    if (g.burnt) note("bad", `음식 ${g.burnt}개를 태웠어요.`);
    if (g.lost) note("bad", `손님 ${g.lost}팀이 기다리다 떠났어요.`);
    note("hard", "뜨거운 불 앞에서 쉬지 않고 움직였어요.");
  };

  useFrame(phase === "run", (dt) => {
    g.t += dt;
    if (g.came < ORDERS && (g.t >= g.next || (!g.orders.length && g.t > 2))) {
      g.orders.push(plan[g.came]);
      g.came++;
      g.next = g.t + day.gap;
    }
    for (const o of [...g.orders]) {
      o.left -= dt;
      // 같은 상의 다른 음식이 아직이면 먼저 나온 음식이 식는다
      if (o.dishes.some((d) => d.state === "done")) o.cold += dt;
      if (o.left > 0) continue;
      g.orders.splice(g.orders.indexOf(o), 1);
      g.pans = g.pans.map((p) => (p?.order === o ? null : p));
      g.lost++;
      setMsg(`${o.table}번 상 손님이 떠났어요`);
    }
    g.pans.forEach((p, i) => {
      if (!p) return;
      const k = p.dish.kind;
      p.cook += speed[k] * dt;
      if (k === "pork" && p.cook < 1) p.risk += dt / 5;
      if (k === "stew" && p.cook > 0.35 && p.cook < 1) p.risk += dt / 5.4;
      if (k === "fish" && !p.flipped && p.cook > 0.5) p.risk = (p.cook - 0.5) / 0.28;
      if (p.risk >= 1 && !p.hurt) {
        p.hurt = true;
        setMsg(k === "fish" ? "생선 한쪽이 탔어요" : k === "pork" ? "고기가 눌어붙었어요" : "찌개가 끓어 넘쳤어요");
      }
      p.risk = Math.min(1, p.risk);
      if (p.cook >= 1.45) {
        p.dish.state = "wait";
        p.dish.good = true;
        g.pans[i] = null;
        g.burnt++;
        setMsg(`${josa(names[k], "을", "를")} 태워 다시 만들어야 해요`);
      }
    });
    if (g.t >= TOTAL || (g.came >= ORDERS && !g.orders.length)) return finish();
    draw((n) => n + 1);
  });

  const start = (o: Order, d: Dish) => {
    const i = g.pans.indexOf(null);
    if (i < 0 || d.state !== "wait") return;
    d.state = "cook";
    g.pans[i] = { order: o, dish: d, cook: 0, risk: 0, flipped: false, hurt: false };
  };

  const tend = (i: number) => {
    const p = g.pans[i];
    if (!p) return;
    const k = p.dish.kind;
    if (p.cook >= 1) {
      p.dish.state = "done";
      p.dish.good = !p.hurt && (k !== "fish" || p.flipped);
      g.pans[i] = null;
      const o = p.order;
      if (o.dishes.every((d) => d.state === "done")) {
        const fine = o.dishes.every((d) => d.good) && o.cold < 9;
        g.served++;
        if (fine) g.perfect++;
        g.orders.splice(g.orders.indexOf(o), 1);
        setMsg(`${o.table}번 상이 나갔어요${o.cold >= 9 ? " · 먼저 만든 음식이 식었어요" : ""}`);
      }
      return;
    }
    if (k === "fish") {
      if (p.flipped) return;
      if (p.cook < 0.4) {
        p.hurt = true;
        setMsg("덜 익은 생선이 부서졌어요");
      }
      p.flipped = true;
    }
    p.risk = 0;
  };

  const canTend = (p: NonNullable<Pan>) => p.cook >= 1 || (p.dish.kind === "fish" ? !p.flipped && p.cook >= 0.4 : p.dish.kind === "pork" || p.cook > 0.35);
  const free = g.pans.includes(null);
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="같은 상의 음식은 비슷한 때에 완성해요." />
      {phase === "ready" && (
        <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>불 켜기</Btn>
      )}
      {phase === "run" && (
        <>
          <TimeBar left={TOTAL - g.t} total={TOTAL} />
          <div className="grid min-h-40 grid-cols-3 content-start gap-2 sm:grid-cols-4 sm:gap-3" aria-label="주문서">
            {g.orders.map((o) => (
              <div key={o.id} className="slide-in overflow-hidden rounded-xl border-2 border-[#1B2559] bg-white">
                <div className="h-2 bg-[#1B2559]/10">
                  <div className={`h-full ${o.left < 12 ? "bg-[#E0412E]" : "bg-[#1E8E55]"}`} style={{ width: `${(o.left / PATIENCE) * 100}%` }} />
                </div>
                <p className="px-2 pt-1 text-sm font-bold">{o.table}번 상</p>
                <div className="grid gap-1.5 p-1.5">
                  {o.dishes.map((d, k) => (
                    <button
                      key={k}
                      type="button"
                      data-dish={d.state}
                      disabled={d.state !== "wait" || !free}
                      onClick={() => start(o, d)}
                      className={`rounded-lg border-2 px-1 py-2.5 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${
                        d.state === "done" ? "border-[#1E8E55] bg-[#E3F7EC] text-[#14693E]" : d.state === "cook" ? "border-dashed border-[#1B2559]/40 bg-white text-[#1B2559]/70" : `border-[#1B2559] bg-[#FFE8CF] ${free ? "" : "opacity-50"}`
                      }`}
                    >
                      {names[d.kind]}
                      {d.state !== "wait" && <span className="sr-only">{d.state === "done" ? " 완성" : " 조리 중"}</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p role="status" className="min-h-6 font-semibold">{msg || "주문서의 음식을 누르면 불에 올라가요"}</p>
        </>
      )}
      {phase !== "end" && (
        <div className="grid grid-cols-3 gap-2 rounded-3xl border-2 border-[#1B2559] bg-[#C5CDDC] p-2 shadow-[4px_4px_0_#1B2559] sm:gap-4 sm:p-4">
          {g.pans.map((p, i) => {
            const ready = !!p && p.cook >= 1;
            const alarm = !!p && !ready && p.risk > 0.45;
            return (
              <div key={i} className="flex flex-col gap-2" data-pan={p ? JSON.stringify({ k: p.dish.kind, c: +p.cook.toFixed(2), r: +p.risk.toFixed(2), f: p.flipped }) : ""}>
                <Burner pan={p} />
                <div className="relative h-3 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white" aria-hidden>
                  <span className="absolute inset-y-0 left-[69%] w-[31%] bg-[#8ADBA9]" />
                  <span className={`absolute inset-y-0 left-0 ${ready ? "bg-[#1E8E55]" : "bg-[#FF9F45]"}`} style={{ width: `${p ? Math.min(100, (p.cook / 1.45) * 100) : 0}%` }} />
                </div>
                <Btn
                  data-act={`pan${i}`}
                  tone={ready ? "primary" : "plain"}
                  disabled={!p || !canTend(p)}
                  onClick={() => tend(i)}
                  className={`touch-manipulation !px-1 !py-3.5 text-sm sm:text-base ${alarm ? "!bg-[#E0412E] !text-white" : ""}`}
                >
                  {p ? (ready ? "담기" : care[p.dish.kind]) : "빈 불"}
                </Btn>
              </div>
            );
          })}
        </div>
      )}
      {phase === "end" && (
        <>
          <Result tone={g.lost ? (g.served >= 4 ? "info" : "bad") : g.perfect >= 4 ? "good" : "info"} title={`${ORDERS}팀 중 ${g.served}팀이 식사했어요`}>
            제대로 나간 상 {g.perfect}개 · 태운 음식 {g.burnt}개
          </Result>
          <Callout title="실제로는 이래요">오래 걸리는 음식부터 불에 올려야 한 상이 함께 나가요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>불 끄기</Btn>
        </>
      )}
    </div>
  );
}

const mixTo = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t)))).join(" ")})`;

function Burner({ pan }: { pan: Pan }) {
  const s = { stroke: "#1B2559", strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const c = pan?.cook ?? 0;
  const k = pan?.dish.kind;
  const burn = (c - 1.1) / 0.35;
  const smoke = !!pan && (c > 1.15 || (k !== "stew" && pan.risk > 0.6));
  return (
    <svg viewBox="0 0 100 92" className="w-full" aria-hidden>
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M50 6 q4 6 0 11 q-4 -5 0 -11" fill={pan ? "#4AA3FF" : "#97A2B8"} transform={`rotate(${i * 30} 50 50)`} />
      ))}
      {!pan && <circle cx={50} cy={50} r={17} fill="#7F8AA3" {...s} />}
      {pan && k !== "stew" && (
        <>
          <path d="M80 72 L97 88" stroke="#1B2559" strokeWidth={9} strokeLinecap="round" />
          <circle cx={50} cy={50} r={37} fill="#3B4260" {...s} />
          <circle cx={50} cy={50} r={31} fill="#4C5475" />
        </>
      )}
      {k === "fish" && (
        <g transform={pan!.flipped ? "matrix(1 0 0 -1 0 100)" : undefined} {...s} fill={mixTo(pan!.flipped ? [224, 160, 88] : [176, 196, 214], burn > 0 ? [66, 44, 36] : [214, 140, 62], burn > 0 ? burn : c * 0.9)}>
          <path d="M22 50 Q38 30 62 44 L76 35 Q72 50 76 65 L62 56 Q38 70 22 50Z" />
          <circle cx={32} cy={47} r={2} fill="#1B2559" />
          <path d="M42 42 l5 16 M51 42 l4 14" fill="none" strokeWidth={1.6} strokeOpacity={0.6} />
        </g>
      )}
      {k === "pork" && (
        <g {...s} strokeWidth={1.6}>
          {[[36, 38, 10], [56, 34, 60], [66, 50, 120], [54, 62, 20], [36, 60, 80], [48, 48, 140]].map(([x, y, r], i) => (
            <rect key={i} x={-8} y={-5} width={16} height={10} rx={4} transform={`translate(${x} ${y}) rotate(${r + (pan!.risk < 0.12 ? 40 : 0)})`} style={{ transition: "transform .2s" }} fill={burn > 0 ? mixTo([176, 62, 40], [58, 36, 32], burn) : mixTo([240, 130, 118], [176, 62, 40], c)} />
          ))}
          <path d="M44 32 l6 4 M62 58 l5 -4 M32 50 l5 3" stroke="#79B752" strokeWidth={3} />
        </g>
      )}
      {k === "stew" && (
        <>
          <path d="M8 50 H92" stroke="#1B2559" strokeWidth={10} strokeLinecap="round" />
          <circle cx={50} cy={50} r={36} fill="#5A4038" {...s} />
          <circle cx={50} cy={50} r={29} fill={burn > 0 ? mixTo([190, 130, 66], [70, 46, 36], burn) : mixTo([226, 196, 140], [190, 130, 66], c)} {...s} />
          <rect x={36} y={38} width={11} height={10} rx={1.5} fill="#FFF8E8" {...s} strokeWidth={1.5} />
          <rect x={54} y={50} width={11} height={10} rx={1.5} fill="#FFF8E8" {...s} strokeWidth={1.5} />
          <circle cx={57} cy={38} r={4} fill="#79B752" {...s} strokeWidth={1.5} />
          {pan!.risk > 0.1 && c < 1 && Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx={50 + Math.cos(i * 0.7) * 27} cy={50 + Math.sin(i * 0.7) * 27} r={3 + pan!.risk * 8} fill="#FFF6DF" stroke="#1B2559" strokeWidth={1} />
          ))}
        </>
      )}
      {smoke && <path className="chef-smoke" d="M38 26 q-7 -9 0 -16 M52 22 q-7 -9 0 -16 M66 26 q-7 -9 0 -16" fill="none" stroke="#5B6480" strokeWidth={4} strokeLinecap="round" />}
      {pan && c >= 1 && burn <= 0 && <circle cx={84} cy={16} r={9} fill="#1E8E55" {...s} />}
      {pan && c >= 1 && burn <= 0 && <path d="M80 16 l3 3.4 l5.4 -6" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />}
    </svg>
  );
}
