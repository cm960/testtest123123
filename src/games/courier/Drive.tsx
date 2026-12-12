import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { Stats } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import type { Weather } from "./data";

/**
 * 비·눈 오는 날에만 나오는 운전 구간.
 * 속도 슬라이더로 정한 만큼 트럭이 실제로 달리고, 브레이크는 누르고 있는 동안만 걸린다.
 * 제동거리는 물리식(v²/2μg): 젖은 길은 마른 길보다 길고, 눈길은 훨씬 길다.
 * 돌발 앞에서 못 서거나, 커브·다리를 빠르게 지나면 사고. 미리 알려주지 않고 겪고 나서 배운다.
 */

type Kind = "rain" | "snow";
const LIMIT = 50;
const DIST = 320; // m
const SIM = 1.5; // 시간 배속
const G = 9.8;
const VIEW = 52; // 화면에 보이는 거리(m)

const ROAD: Record<Kind, { mu: number; accel: number; vis: number; slipKmh: number; target: number; name: string; law: string }> = {
  rain: { mu: 0.4, accel: 2.6, vis: 30, slipKmh: 47, target: 40, name: "젖은 도로", law: "비가 내려 노면이 젖어 있으면 제한속도의 20%를 줄여야 해요(50 → 40km/h, 도로교통법 시행규칙 제19조). 젖은 길은 마른 길보다 제동거리가 1.5배 넘게 길어져요." },
  snow: { mu: 0.15, accel: 1.6, vis: 36, slipKmh: 28, target: 25, name: "눈길", law: "노면이 얼어붙었거나 눈이 20mm 이상 쌓이면 제한속도의 50%를 줄여야 해요(50 → 25km/h, 도로교통법 시행규칙 제19조). 눈길 제동거리는 마른 길의 3배가 넘어요." },
};

type Figure = "person" | "car" | "bike" | "sled";
type Hazard = { fig: Figure; what: string; crash: string; log: string };
const HAZARDS: Record<Kind, Hazard[]> = {
  rain: [
    { fig: "person", what: "길로 뛰어든 아이", crash: "아이 앞에서 서지 못했어요. 크게 다치진 않았지만 구급차와 경찰이 올 때까지 배송은 멈췄어요.", log: "빗길에서 뛰어든 아이 앞에 서지 못했어요." },
    { fig: "car", what: "급정거한 앞차", crash: "브레이크를 밟았지만 트럭이 밀리며 앞차를 들이받았어요. 뒷칸 상자가 쏟아졌고 사고 처리에 시간이 갔어요.", log: "빗길에서 앞차를 들이받았어요." },
    { fig: "bike", what: "빗길에 넘어진 자전거", crash: "넘어진 자전거 앞에서 서지 못하고 부딪혔어요. 운전자는 괜찮았지만 경찰 조사로 한참 섰어요.", log: "빗길에 넘어진 자전거를 피하지 못했어요." },
  ],
  snow: [
    { fig: "person", what: "눈길을 건너는 노인", crash: "브레이크를 밟아도 트럭이 미끄러져 멈추지 않았어요. 구급차를 불렀고 그날 배송은 거기서 끝났어요.", log: "눈길에서 보행자 앞에 서지 못했어요." },
    { fig: "car", what: "헛바퀴 돌다 멈춘 앞차", crash: "바퀴가 잠긴 채 미끄러져 앞차를 받았어요. 견인차를 기다렸어요.", log: "눈길에서 앞차를 들이받았어요." },
    { fig: "sled", what: "썰매 타고 내려온 아이들", crash: "썰매 앞에서 서지 못했어요. 아이들은 놀라 울었고 부모와 경찰이 왔어요.", log: "눈길에서 썰매 타던 아이들 앞에 서지 못했어요." },
  ],
};
const CURVE: Record<Kind, { name: string; crash: string; log: string; why: string }> = {
  rain: { name: "급커브", crash: "커브에서 타이어가 물 위에 뜨며 트럭이 돌았어요(수막현상). 가드레일을 받고 멈췄어요.", log: "빗길 커브를 빠르게 돌다 미끄러졌어요.", why: "빗길 커브에서는 타이어와 도로 사이에 물막이 생겨 핸들이 듣지 않아요(수막현상). 커브 전에 미리 줄여야 해요." },
  snow: { name: "그늘진 다리", crash: "다리 위 얇은 얼음(블랙아이스)에서 트럭이 옆으로 미끄러졌어요. 가드레일을 스치고 멈췄어요.", log: "블랙아이스 다리 위를 빠르게 지나다 미끄러졌어요.", why: "다리 위와 그늘은 먼저 얼고 늦게 녹아요. 얇게 언 블랙아이스는 젖은 것처럼 보여 더 위험해요." },
};

type World = {
  pos: number;
  v: number; // m/s
  t: number;
  maxKmh: number;
  seen: boolean[];
  cleared: boolean[];
  stoppedFor: number;
  camFlash: boolean;
  camFined: boolean;
  crash: null | { kind: "hazard" | "curve"; idx: number; kmh: number };
  done: boolean;
};

export type DriveOutcome = { mins: number; safe: boolean; crashed: boolean };

const kmh = (v: number) => Math.round(v * 3.6);

export function WeatherDrive({ weather, dest, change, note, onDone }: { weather: Weather; dest: string; change: (d: Partial<Stats>) => void; note: (kind: "good" | "bad" | "hard", text: string) => void; onDone: (o: DriveOutcome) => void }) {
  const kind: Kind = weather === "snow" ? "snow" : "rain";
  const road = ROAD[kind];
  // 구간 배치: 돌발 1~2개, 커브 1개, 카메라 60%
  const plan = useMemo(() => {
    const pool = [...HAZARDS[kind]].sort(() => Math.random() - 0.5);
    const two = Math.random() < 0.5;
    const slots = [70 + Math.random() * 20, 150 + Math.random() * 20, 240 + Math.random() * 25].sort(() => Math.random() - 0.5);
    const hazards = (two ? [pool[0], pool[1]] : [pool[0]]).map((h, k) => ({ ...h, at: slots[k] }));
    const curveAt = slots[hazards.length];
    const camAt = Math.random() < 0.6 ? (two ? 120 : slots[2] - 10) : null;
    return { hazards, curveAt, camAt };
  }, [kind]);

  const [started, setStarted] = useState(false);
  const [target, setTarget] = useState(40);
  const targetRef = useRef(40);
  const brakingRef = useRef(false);
  const [braking, setBraking] = useState(false);
  const worldRef = useRef<World>({ pos: 0, v: 0, t: 0, maxKmh: 0, seen: plan.hazards.map(() => false), cleared: plan.hazards.map(() => false), stoppedFor: 0, camFlash: false, camFined: false, crash: null, done: false });
  const [w, setW] = useState<World>(worldRef.current);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    if (!started) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000) * SIM;
      prev = now;
      const s = worldRef.current;
      if (!s.done) {
        const tv = targetRef.current / 3.6;
        if (brakingRef.current) s.v = Math.max(0, s.v - road.mu * G * dt);
        else if (s.v < tv) s.v = Math.min(tv, s.v + road.accel * dt);
        else s.v = Math.max(tv, s.v - 1.2 * dt);
        s.pos += s.v * dt;
        s.t += dt;
        s.maxKmh = Math.max(s.maxKmh, kmh(s.v));

        plan.hazards.forEach((h, k) => {
          if (!s.seen[k] && s.pos >= h.at - road.vis) {
            s.seen[k] = true;
            s.stoppedFor = 0;
          }
          if (s.seen[k] && !s.cleared[k] && !s.crash) {
            if (s.pos >= h.at - 2.5) {
              if (s.v > 0.6) s.crash = { kind: "hazard", idx: k, kmh: kmh(s.v) };
              else s.cleared[k] = true;
            } else if (s.v < 0.3) {
              s.stoppedFor += dt;
              if (s.stoppedFor > 1.3) s.cleared[k] = true;
            }
          }
        });
        if (!s.crash && s.pos >= plan.curveAt && s.pos <= plan.curveAt + 30 && kmh(s.v) > road.slipKmh) s.crash = { kind: "curve", idx: 0, kmh: kmh(s.v) };
        if (plan.camAt !== null && !s.camFlash && s.pos >= plan.camAt) {
          s.camFlash = true;
          if (kmh(s.v) > LIMIT) s.camFined = true;
        }
        if (s.crash) {
          s.v = 0;
          s.done = true;
        } else if (s.pos >= DIST) {
          s.pos = DIST;
          s.done = true;
        }
      }
      setW({ ...s, seen: [...s.seen], cleared: [...s.cleared] });
      if (!s.done) raf = requestAnimationFrame(tick);
      else setTimeout(() => setEnded(true), s.crash ? 1400 : 500);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [started]); // eslint-disable-line react-hooks/exhaustive-deps

  const brakeDown = (e: RPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    brakingRef.current = true;
    setBraking(true);
  };
  const brakeUp = () => {
    brakingRef.current = false;
    setBraking(false);
  };

  const scored = useRef(false);
  useEffect(() => {
    if (!ended || scored.current) return;
    scored.current = true;
    const s = worldRef.current;
    if (s.crash) {
      change({ hp: -5, perf: -6, stress: 9 });
      note("bad", s.crash.kind === "hazard" ? plan.hazards[s.crash.idx].log : CURVE[kind].log);
    }
    if (s.camFined) {
      change({ perf: -3, stress: 3 });
      note("bad", `${road.name}에서 과속 단속에 찍혔어요.`);
    }
    if (!s.crash && !s.camFined && s.maxKmh <= road.target + 5) change({ perf: 2 });
  }, [ended]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = () => {
    const s = worldRef.current;
    const mins = Math.round(s.t * 0.45) + (s.crash ? 20 : 0);
    onDone({ mins, safe: !s.crash && !s.camFined && s.maxKmh <= road.target + 5, crashed: !!s.crash });
  };

  // 장면: 가로 520 × 세로 200 좌표계. 트럭 앞머리는 x=130, 1m = 7.5px
  const PPM = (520 - 130) / VIEW;
  const X = (d: number) => 130 + d * PPM;
  const curveD = plan.curveAt - w.pos;
  const camD = plan.camAt !== null ? plan.camAt - w.pos : null;
  const inCurve = w.pos >= plan.curveAt && w.pos <= plan.curveAt + 30;
  const speedNow = kmh(w.v);
  const snow = kind === "snow";
  const stopDist = (k: number) => Math.round(((k / 3.6) ** 2) / (2 * road.mu * G) + (k / 3.6) * 0.8);
  const crashHazard = w.crash?.kind === "hazard" ? plan.hazards[w.crash.idx] : null;
  const overTarget = w.maxKmh > road.target + 5;

  const sky = snow ? ["#A9B4C6", "#DDE4EC"] : ["#4E5872", "#6B7690"];
  const roadColor = snow ? "#C9D1DC" : "#3B4461";
  const groundColor = snow ? "#E6EBF1" : "#4D5A47";
  const scroll = (w.pos * PPM) % 260;

  return (
    <div className="flex flex-col gap-4">
      <Panel className={`relative overflow-hidden !p-0 ${w.crash && !ended ? "shake" : ""}`}>
        <svg viewBox="0 0 520 200" className="block h-auto w-full" role="img" aria-label={`${dest}까지 ${Math.max(0, Math.round(DIST - w.pos))}m 남음, 지금 ${speedNow}km/h`}>
          <defs>
            <linearGradient id="drv-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={sky[0]} />
              <stop offset="1" stopColor={sky[1]} />
            </linearGradient>
            <pattern id="drv-rain" width="14" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
              <line x1="0" y1="0" x2="0" y2="16" stroke="#fff" strokeOpacity=".32" strokeWidth="1" />
            </pattern>
            <pattern id="drv-snowp" width="36" height="36" patternUnits="userSpaceOnUse">
              <circle cx="6" cy="8" r="1.6" fill="#fff" />
              <circle cx="24" cy="20" r="1.2" fill="#fff" />
              <circle cx="14" cy="30" r="1.4" fill="#fff" />
            </pattern>
          </defs>
          <rect width="520" height="200" fill="url(#drv-sky)" />

          {/* 멀리 건물 */}
          <g transform={`translate(${-(scroll * 0.35)},0)`} fill={snow ? "#B8C2D1" : "#3E475F"}>
            {[0, 260, 520, 780].map((o) => (
              <g key={o} transform={`translate(${o},0)`}>
                <rect x="10" y="78" width="46" height="60" />
                <rect x="70" y="60" width="30" height="78" />
                <rect x="120" y="90" width="60" height="48" />
                <rect x="200" y="70" width="38" height="68" />
                <rect x="24" y="86" width="6" height="8" fill={snow ? "#E6EBF1" : "#C9A86A"} opacity=".7" />
                <rect x="78" y="72" width="6" height="8" fill={snow ? "#E6EBF1" : "#C9A86A"} opacity=".7" />
                <rect x="210" y="84" width="6" height="8" fill={snow ? "#E6EBF1" : "#C9A86A"} opacity=".7" />
              </g>
            ))}
          </g>
          {/* 가로수·인도 */}
          <rect x="0" y="134" width="520" height="12" fill={groundColor} />
          <g transform={`translate(${-(scroll * 0.7)},0)`}>
            {[0, 260, 520, 780].map((o) => (
              <g key={o} transform={`translate(${o},0)`}>
                {[40, 170].map((x) => (
                  <g key={x}>
                    <rect x={x - 2} y="112" width="4" height="24" fill="#5B4636" />
                    <circle cx={x} cy="106" r="14" fill={snow ? "#DCE5EE" : "#5F8A52"} stroke={snow ? "#9FB0C4" : "#3E6238"} strokeWidth="2" />
                  </g>
                ))}
                <rect x="110" y="118" width="3" height="18" fill="#1B2559" opacity=".6" />
              </g>
            ))}
          </g>

          {/* 도로 */}
          <rect x="0" y="146" width="520" height="54" fill={roadColor} />
          {/* 커브/다리 구간 */}
          {curveD < VIEW && curveD > -32 && (
            <g>
              <rect x={X(Math.max(curveD, -18))} y="146" width={(Math.min(curveD + 30, VIEW) - Math.max(curveD, -18)) * PPM} height="54" fill={snow ? "#B3C0D1" : "#2E3650"} />
              {snow && <rect x={X(Math.max(curveD, -18))} y="142" width={(Math.min(curveD + 30, VIEW) - Math.max(curveD, -18)) * PPM} height="5" fill="#7F8EA3" />}
              {!snow && <rect x={X(Math.max(curveD, -18))} y="146" width={(Math.min(curveD + 30, VIEW) - Math.max(curveD, -18)) * PPM} height="54" fill="#8FB3FF" opacity=".12" />}
            </g>
          )}
          <g transform={`translate(${-((w.pos * PPM) % 40)},0)`} stroke={snow ? "#ffffffaa" : "#E8E8E8"} strokeWidth="3" strokeDasharray="22 18">
            <line x1="0" y1="173" x2="600" y2="173" />
          </g>
          {snow && <rect x="0" y="146" width="520" height="54" fill="url(#drv-snowp)" opacity=".5" />}

          {/* 표지판 */}
          {curveD > 0 && curveD < VIEW && (
            <g transform={`translate(${X(curveD)},100)`}>
              <rect x="-1.5" y="12" width="3" height="24" fill="#1B2559" />
              <rect x="-12" y="-12" width="24" height="24" rx="3" fill="#FFE4A8" stroke="#1B2559" strokeWidth="2" transform="rotate(45)" />
              {snow ? (
                <path d="M-8 3 Q0 -7 8 3 M-8 3 v3 M8 3 v3" fill="none" stroke="#1B2559" strokeWidth="2" />
              ) : (
                <path d="M-6 6 Q-6 -4 2 -4 Q8 -4 6 4" fill="none" stroke="#1B2559" strokeWidth="2.4" markerEnd="none" />
              )}
            </g>
          )}
          {camD !== null && camD > -4 && camD < VIEW && (
            <g transform={`translate(${X(camD)},96)`}>
              <rect x="-1.5" y="0" width="3" height="40" fill="#1B2559" />
              <rect x="-1.5" y="0" width="22" height="3" fill="#1B2559" />
              <rect x="12" y="2" width="12" height="9" rx="2" fill="#2B2F3A" stroke="#1B2559" strokeWidth="1.5" />
              <circle cx="18" cy="6.5" r="2.2" fill={w.camFined && camD > -4 ? "#FF6B5B" : "#9AA3B5"} />
            </g>
          )}
          {w.camFined && camD !== null && camD > -5 && <rect width="520" height="200" fill="#fff" style={{ animation: "drv-flash .5s ease-out forwards" }} />}

          {/* 돌발 */}
          {plan.hazards.map((h, k) => {
            const d = h.at - w.pos;
            if (!w.seen[k] || d > VIEW || d < -8) return null;
            const passing = w.cleared[k];
            return (
              <g key={k} transform={`translate(${X(d)},0)`} opacity={passing ? 0.35 : 1} style={{ transition: "opacity .4s" }}>
                <Fig fig={h.fig} snow={snow} />
              </g>
            );
          })}

          {/* 트럭 (오른쪽으로 달림) */}
          <g transform={`translate(130,0) ${w.crash ? "rotate(-9 0 190) translate(0,4)" : inCurve ? "rotate(-2 0 190)" : ""}`} style={{ transition: "transform .25s" }}>
            <Truck braking={braking && w.v > 0 && !w.crash} rain={!snow} moving={w.v > 0.5} />
            {w.crash && (
              <g transform="translate(2,150)">
                <polygon points="0,-18 6,-6 18,-10 10,0 20,8 6,6 2,20 -4,7 -18,10 -8,0 -16,-10 -5,-5" fill="#FFE4A8" stroke="#E0412E" strokeWidth="2" />
              </g>
            )}
          </g>

          {/* 비 */}
          {!snow && <rect width="520" height="200" fill="url(#drv-rain)" className="drv-rainmove" />}
        </svg>

        {/* 계기판 */}
        <div className="flex items-center justify-between border-t-2 border-[#1B2559] bg-[#1B2559] px-4 py-2 text-white">
          <div className="text-xs leading-tight opacity-80">
            <div className="font-semibold">{dest}</div>
            <div className="tabular-nums">{Math.max(0, Math.round(DIST - w.pos))}m</div>
          </div>
          <div className="flex items-baseline gap-1">
            <span className={`font-display text-4xl tabular-nums ${speedNow > LIMIT ? "text-[#FF8A7A]" : ""}`}>{speedNow}</span>
            <span className="text-xs opacity-70">km/h</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="grid h-9 w-9 place-items-center rounded-full border-[3px] border-[#E0412E] bg-white font-display text-sm text-[#1B2559]">{LIMIT}</span>
            <span className={`rounded px-2 py-1 font-semibold ${braking && !w.crash ? "bg-[#E0412E]" : "bg-white/10 opacity-50"}`}>BRAKE</span>
          </div>
        </div>
        <style>{`
          @keyframes drv-rainmove { from { transform: translate(0,0); } to { transform: translate(-14px,40px); } }
          .drv-rainmove { animation: drv-rainmove .35s linear infinite; }
          @keyframes drv-flash { from { opacity: .9; } to { opacity: 0; } }
          @keyframes drv-wheel { to { transform: rotate(360deg); } }
          .drv-wheel { transform-box: fill-box; transform-origin: center; animation: drv-wheel .5s linear infinite; }
          @media (prefers-reduced-motion: reduce) { .drv-rainmove, .drv-wheel { animation: none; } }
        `}</style>
      </Panel>

      {!ended && (
        <>
          <Panel>
            <div className="flex items-end justify-between">
              <span className="text-sm font-semibold">
                속도 <span className="font-normal text-[#1B2559]/60">· 달리는 중에도 바꿀 수 있어요</span>
              </span>
              <span className="font-display text-3xl tabular-nums" style={{ color: target > LIMIT ? "#E0412E" : "#1B2559" }}>
                {target}
                <span className="ml-1 text-sm">km/h</span>
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={70}
              step={5}
              value={target}
              disabled={!!w.crash}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTarget(v);
                targetRef.current = v;
              }}
              className="mt-2 w-full accent-[#1B2559]"
              aria-label="속도 정하기"
            />
            <div className="flex justify-between text-xs text-[#1B2559]/60">
              <span>0</span>
              <span>35</span>
              <span>70</span>
            </div>
          </Panel>
          {!started ? (
            <Btn tone="primary" onClick={() => setStarted(true)} className="self-end">
              출발
            </Btn>
          ) : (
            <Btn
              onPointerDown={brakeDown}
              onPointerUp={brakeUp}
              onPointerCancel={brakeUp}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  brakingRef.current = true;
                  setBraking(true);
                }
              }}
              onKeyUp={brakeUp}
              disabled={!!w.crash}
              className={`touch-none select-none py-5 text-xl text-white ${braking ? "!bg-[#9E2A1C] translate-y-0.5 !shadow-[1px_1px_0_#1B2559]" : "!bg-[#E0412E]"}`}
              aria-pressed={braking}
            >
              브레이크 · 누르고 있는 동안 감속
            </Btn>
          )}
        </>
      )}

      {ended && (
        <>
          {w.crash ? (
            <Result tone="bad" title={w.crash.kind === "hazard" ? `사고 · ${crashHazard!.what}` : `사고 · ${CURVE[kind].name}에서 미끄러짐`} emoji="🚚">
              {crashHazard ? crashHazard.crash : CURVE[kind].crash} 사고 처리로 20분이 지났어요. 부딪힐 때 {w.crash.kmh}km/h.
            </Result>
          ) : (
            <Result tone={w.camFined ? "bad" : overTarget ? "info" : "good"} title={w.camFined ? "도착 · 과속 단속" : overTarget ? "도착 · 운이 좋았어요" : "도착 · 안전 운전"} emoji="🚚">
              {w.camFined ? `카메라 앞에서 ${LIMIT}km/h를 넘었어요. 회사로 과태료 고지서가 와요.` : overTarget ? `${road.name}에서 최고 ${w.maxKmh}km/h. 이번엔 넘어갔지만, 멈춰야 할 때 못 멈추는 속도였어요.` : `${road.name}에 맞게 최고 ${w.maxKmh}km/h로 달렸어요. 급한 일이 생겨도 설 수 있는 속도예요.`}
            </Result>
          )}
          <Callout title="실제로는">
            {road.law}
            {crashHazard && ` ${road.name}에서 ${w.crash!.kmh}km/h면 서는 데 약 ${stopDist(w.crash!.kmh)}m가 필요한데, 돌발은 ${road.vis}m 앞에서 보였어요.`}
            {w.crash?.kind === "curve" && ` ${CURVE[kind].why}`}
          </Callout>
          <Btn tone="primary" onClick={finish} className="self-end">
            다음 집으로
          </Btn>
        </>
      )}
    </div>
  );
}

/** 박스 트럭, 오른쪽을 향함. 원점은 앞범퍼 x=0, 바닥 y=190 */
function Truck({ braking, rain, moving }: { braking: boolean; rain: boolean; moving: boolean }) {
  const wheel = moving ? "drv-wheel" : "";
  return (
    <g transform="translate(-118,0)">
      {/* 적재함 */}
      <rect x="0" y="134" width="70" height="46" rx="3" fill="#E8C48A" stroke="#1B2559" strokeWidth="2.5" />
      <rect x="6" y="140" width="58" height="4" fill="#1B2559" opacity=".15" />
      {/* 운전석 */}
      <path d="M70 180 V150 Q70 142 78 142 H100 Q108 142 112 150 L118 164 V180 Z" fill="#E0412E" stroke="#1B2559" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M78 148 H98 Q103 148 105 152 L110 163 H78 Z" fill="#CFE6FF" stroke="#1B2559" strokeWidth="2" />
      {/* 전조등·후미등 */}
      <rect x="112" y="166" width="6" height="6" rx="1" fill="#FFE4A8" stroke="#1B2559" strokeWidth="1.5" />
      {rain && <polygon points="118,166 160,160 160,180 118,174" fill="#FFF3C4" opacity=".25" />}
      <rect x="0" y="166" width="5" height="8" rx="1" fill={braking ? "#FF3B2F" : "#8E2A20"} stroke="#1B2559" strokeWidth="1.5" />
      {braking && <circle cx="-4" cy="170" r="7" fill="#FF3B2F" opacity=".35" />}
      {/* 바퀴 */}
      <g className={wheel}>
        <circle cx="20" cy="182" r="9" fill="#2B2F3A" stroke="#1B2559" strokeWidth="2.5" />
        <circle cx="20" cy="182" r="3.5" fill="#B9C0CF" />
        <line x1="20" y1="173" x2="20" y2="191" stroke="#B9C0CF" strokeWidth="1.5" />
      </g>
      <g className={wheel}>
        <circle cx="96" cy="182" r="9" fill="#2B2F3A" stroke="#1B2559" strokeWidth="2.5" />
        <circle cx="96" cy="182" r="3.5" fill="#B9C0CF" />
        <line x1="96" y1="173" x2="96" y2="191" stroke="#B9C0CF" strokeWidth="1.5" />
      </g>
    </g>
  );
}

/** 돌발 대상. 원점 x=0이 트럭과 가장 가까운 쪽, 바닥 y=190 */
function Fig({ fig, snow }: { fig: Figure; snow: boolean }) {
  const ink = "#1B2559";
  if (fig === "car")
    return (
      <g transform="translate(0,0)">
        <path d="M4 180 V168 Q4 160 12 160 H22 L30 150 H54 L60 160 H66 Q72 160 72 168 V180 Z" fill="#5C7CFA" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M26 160 L32 152 H52 L56 160 Z" fill="#CFE6FF" stroke={ink} strokeWidth="1.5" />
        <rect x="4" y="168" width="5" height="7" rx="1" fill="#FF3B2F" stroke={ink} strokeWidth="1.5" />
        <circle cx="18" cy="182" r="7" fill="#2B2F3A" stroke={ink} strokeWidth="2.5" />
        <circle cx="58" cy="182" r="7" fill="#2B2F3A" stroke={ink} strokeWidth="2.5" />
      </g>
    );
  if (fig === "bike")
    return (
      <g transform="translate(2,0)">
        <circle cx="12" cy="182" r="9" fill="none" stroke={ink} strokeWidth="2.5" />
        <circle cx="44" cy="182" r="9" fill="none" stroke={ink} strokeWidth="2.5" />
        <path d="M12 182 L26 170 L44 182 M26 170 L34 182 M20 168 H32" fill="none" stroke={ink} strokeWidth="2.5" />
        <path d="M46 170 L62 176 L70 170" fill="none" stroke="#3B4A6B" strokeWidth="5" strokeLinecap="round" />
        <circle cx="74" cy="168" r="6" fill="#F3D1B0" stroke={ink} strokeWidth="2" />
      </g>
    );
  if (fig === "sled")
    return (
      <g>
        <path d="M4 186 Q2 178 10 178 H50 Q58 178 56 186 Z" fill="#C9A86A" stroke={ink} strokeWidth="2.5" />
        <path d="M2 188 H58" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
        <g>
          <rect x="18" y="158" width="14" height="20" rx="4" fill="#E0412E" stroke={ink} strokeWidth="2" />
          <circle cx="25" cy="151" r="7" fill="#F3D1B0" stroke={ink} strokeWidth="2" />
          <rect x="16" y="142" width="18" height="8" rx="4" fill="#3A7BFF" stroke={ink} strokeWidth="2" />
        </g>
        <g>
          <rect x="36" y="160" width="12" height="18" rx="4" fill="#1E8E55" stroke={ink} strokeWidth="2" />
          <circle cx="42" cy="153" r="6.5" fill="#F3D1B0" stroke={ink} strokeWidth="2" />
        </g>
      </g>
    );
  // 사람(아이 / 노인)
  return (
    <g transform="translate(6,0)">
      {snow ? (
        <>
          <rect x="4" y="150" width="16" height="26" rx="5" fill="#6B5B95" stroke={ink} strokeWidth="2" />
          <circle cx="12" cy="142" r="8" fill="#F3D1B0" stroke={ink} strokeWidth="2" />
          <path d="M6 136 Q12 130 18 136" fill="none" stroke="#DDD" strokeWidth="3" />
          <line x1="22" y1="160" x2="26" y2="190" stroke="#5B4636" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M8 176 L6 190 M16 176 L18 190" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M-6 150 Q12 130 30 150 Z" fill="#FFD166" stroke={ink} strokeWidth="2" />
          <line x1="12" y1="150" x2="12" y2="166" stroke={ink} strokeWidth="2" />
          <rect x="4" y="158" width="16" height="20" rx="5" fill="#3A7BFF" stroke={ink} strokeWidth="2" />
          <circle cx="12" cy="152" r="7" fill="#F3D1B0" stroke={ink} strokeWidth="2" />
          <path d="M6 178 L0 190 M18 178 L24 190" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}
