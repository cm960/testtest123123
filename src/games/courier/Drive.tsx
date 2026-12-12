import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { Stats } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import type { Weather } from "./data";

/**
 * 비·눈 오는 날에만 나오는 운전 구간.
 * 속도 슬라이더로 정한 만큼 트럭이 실제로 달리고, 브레이크는 누르고 있는 동안만 걸린다.
 * 제동거리는 물리식(v²/2μg)으로 계산: 젖은 길은 마른 길보다 길고, 눈길은 훨씬 길다.
 * 돌발 앞에서 못 서거나, 커브·다리를 빠르게 지나면 사고. 미리 알려주지 않고 겪고 나서 배운다.
 */

type Kind = "rain" | "snow";
const LIMIT = 50;
const DIST = 300; // m
const SIM = 1.5; // 시간 배속
const G = 9.8;

const ROAD: Record<Kind, { mu: number; accel: number; vis: number; slipKmh: number; target: number; name: string; law: string }> = {
  rain: { mu: 0.4, accel: 2.6, vis: 34, slipKmh: 48, target: 40, name: "젖은 도로", law: "비가 내려 노면이 젖어 있으면 제한속도의 20%를 줄여야 해요(50 → 40km/h, 도로교통법 시행규칙 제19조). 젖은 길은 마른 길보다 제동거리가 1.5배 넘게 길어져요." },
  snow: { mu: 0.15, accel: 1.6, vis: 40, slipKmh: 28, target: 25, name: "눈길", law: "노면이 얼어붙었거나 눈이 20mm 이상 쌓이면 제한속도의 50%를 줄여야 해요(50 → 25km/h, 도로교통법 시행규칙 제19조). 눈길 제동거리는 마른 길의 3배가 넘어요." },
};

type Hazard = { emoji: string; text: string; crash: string; log: string };
const HAZARDS: Record<Kind, Hazard[]> = {
  rain: [
    { emoji: "🚸", text: "우산 쓴 아이가 길로 뛰어들어요!", crash: "아이 앞에서 멈추지 못했어요. 다행히 크게 다치진 않았지만 구급차와 경찰이 오고 배송은 한참 멈췄어요.", log: "빗길에서 뛰어든 아이 앞에 서지 못했어요." },
    { emoji: "🚗", text: "앞차가 급정거해요!", crash: "밟았는데 트럭이 쭉 밀리며 앞차를 들이받았어요. 뒷칸 상자가 쏟아지고 사고 처리에 시간이 다 갔어요.", log: "빗길에서 앞차를 들이받았어요." },
    { emoji: "🛵", text: "오토바이가 빗길에 넘어져 있어요!", crash: "넘어진 오토바이 앞에서 서지 못하고 부딪혔어요. 운전자는 괜찮지만 경찰 조사로 한참 섰어요.", log: "빗길에 넘어진 오토바이를 피하지 못했어요." },
  ],
  snow: [
    { emoji: "🚶", text: "할머니가 눈길을 조심조심 건너요!", crash: "밟아도 트럭이 썰매처럼 미끄러져 할머니 바로 앞에서 겨우… 아니, 부딪혔어요. 구급차를 불렀어요.", log: "눈길에서 보행자 앞에 서지 못했어요." },
    { emoji: "🚗", text: "앞차가 헛바퀴를 돌며 멈춰 섰어요!", crash: "브레이크를 밟았지만 바퀴가 잠긴 채 미끄러져 앞차를 박았어요. 견인차를 기다렸어요.", log: "눈길에서 앞차를 들이받았어요." },
    { emoji: "🛷", text: "아이들이 눈썰매를 타고 길로 내려와요!", crash: "썰매 앞에서 서지 못했어요. 아이들은 놀라 울고, 부모님과 경찰이 왔어요.", log: "눈길에서 썰매 타던 아이들 앞에 서지 못했어요." },
  ],
};
const CURVE: Record<Kind, { sign: string; name: string; crash: string; log: string }> = {
  rain: { sign: "⤵", name: "급커브", crash: "커브에서 바퀴가 물 위에 뜨듯 미끄러지며 트럭이 돌았어요(수막현상). 가드레일을 들이받고 멈췄어요.", log: "빗길 커브를 빠르게 돌다 미끄러졌어요." },
  snow: { sign: "🌉", name: "그늘진 다리", crash: "다리 위 얇은 얼음(블랙아이스)에서 트럭이 옆으로 주르륵! 가드레일을 스치고 겨우 섰어요.", log: "블랙아이스 다리 위를 빠르게 지나다 미끄러졌어요." },
};

type Obj = { kind: "hazard" | "curve" | "camera"; at: number };
type World = {
  pos: number;
  v: number; // m/s
  t: number;
  maxKmh: number;
  hazardSeen: boolean;
  hazardCleared: boolean;
  stoppedFor: number;
  camFlash: boolean;
  camFined: boolean;
  crash: null | { kind: "hazard" | "curve"; at: number };
  done: boolean;
};

export type DriveOutcome = { mins: number; safe: boolean; crashed: boolean };

const kmh = (v: number) => Math.round(v * 3.6);

export function WeatherDrive({ weather, dest, change, note, onDone }: { weather: Weather; dest: string; change: (d: Partial<Stats>) => void; note: (kind: "good" | "bad" | "hard", text: string) => void; onDone: (o: DriveOutcome) => void }) {
  const kind: Kind = weather === "snow" ? "snow" : "rain";
  const road = ROAD[kind];
  const hazard = useMemo(() => HAZARDS[kind][Math.floor(Math.random() * 3)], [kind]);
  const objs = useMemo<Obj[]>(() => {
    const first = Math.random() < 0.5;
    const list: Obj[] = [
      { kind: first ? "hazard" : "curve", at: 95 + Math.random() * 20 },
      { kind: first ? "curve" : "hazard", at: 205 + Math.random() * 20 },
    ];
    if (Math.random() < 0.6) list.push({ kind: "camera", at: 160 });
    return list;
  }, []);
  const hazAt = objs.find((o) => o.kind === "hazard")!.at;
  const curveAt = objs.find((o) => o.kind === "curve")!.at;
  const camAt = objs.find((o) => o.kind === "camera")?.at;

  const [started, setStarted] = useState(false);
  const [target, setTarget] = useState(40);
  const targetRef = useRef(40);
  const brakingRef = useRef(false);
  const [braking, setBraking] = useState(false);
  const worldRef = useRef<World>({ pos: 0, v: 0, t: 0, maxKmh: 0, hazardSeen: false, hazardCleared: false, stoppedFor: 0, camFlash: false, camFined: false, crash: null, done: false });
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

        // 돌발: 시야 거리 안에 들어오면 나타남. 완전히 서야 지나감.
        if (!s.hazardSeen && s.pos >= hazAt - road.vis) s.hazardSeen = true;
        if (s.hazardSeen && !s.hazardCleared) {
          if (s.pos >= hazAt - 2.5) {
            if (s.v > 0.6) s.crash = { kind: "hazard", at: s.pos };
            else s.hazardCleared = true;
          } else if (s.v < 0.3) {
            s.stoppedFor += dt;
            if (s.stoppedFor > 1.2) s.hazardCleared = true;
          }
        }
        // 커브·다리: 구간 안에서 빠르면 미끄러짐
        if (!s.crash && s.pos >= curveAt && s.pos <= curveAt + 30 && kmh(s.v) > road.slipKmh) s.crash = { kind: "curve", at: s.pos };
        // 단속 카메라
        if (camAt !== undefined && !s.camFlash && s.pos >= camAt) {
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
      setW({ ...s });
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

  // 결과 정산은 한 번만
  const scored = useRef(false);
  useEffect(() => {
    if (!ended || scored.current) return;
    scored.current = true;
    const s = worldRef.current;
    if (s.crash) {
      change({ hp: -5, perf: -6, stress: 9 });
      note("bad", s.crash.kind === "hazard" ? hazard.log : CURVE[kind].log);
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

  // 장면 좌표: 트럭은 화면 22%, 1m = 78%/55m
  const X = (d: number) => 22 + (d / 55) * 78;
  const hazD = hazAt - w.pos;
  const curveD = curveAt - w.pos;
  const camD = camAt !== undefined ? camAt - w.pos : null;
  const inCurve = w.pos >= curveAt && w.pos <= curveAt + 30;
  const showHazard = w.hazardSeen && !w.hazardCleared && hazD > -3 && hazD < 55;
  const speedNow = kmh(w.v);
  const speedTone = w.crash ? "#E0412E" : speedNow > LIMIT ? "#E0412E" : "#1B2559";

  return (
    <div className="flex flex-col gap-4">
      <Panel className={`relative h-56 overflow-hidden !p-0 text-white ${w.crash && !ended ? "shake" : ""}`}>
        <div className="absolute inset-0" style={{ background: kind === "snow" ? "linear-gradient(180deg,#9AA7BF 0%,#D9E2EE 55%,#F3F6FA 100%)" : "linear-gradient(180deg,#4A5370 0%,#5E6A8A 60%,#49536E 100%)" }} />
        {/* 길가 풍경 */}
        <div className="absolute inset-x-0 bottom-24 h-10 text-2xl leading-10 whitespace-nowrap" style={{ transform: `translateX(${-((w.pos * 14) % 160)}px)` }} aria-hidden>
          {Array.from({ length: 12 }, (_, k) => (
            <span key={k} className="inline-block w-40 text-center opacity-80">
              {kind === "snow" ? (k % 3 ? "🌲" : "🏠") : k % 3 ? "🌳" : "🏢"}
            </span>
          ))}
        </div>
        {/* 도로 */}
        <div className="absolute inset-x-0 bottom-0 h-24" style={{ background: kind === "snow" ? "#CFD7E3" : "#3B4461" }} />
        {/* 커브/다리 구간 */}
        {curveD < 55 && curveD > -32 && (
          <div className="absolute bottom-0 h-24" style={{ left: `${X(Math.max(curveD, -32))}%`, width: `${(Math.min(curveD + 30, 55) - Math.max(curveD, -32)) / 55 * 78}%`, background: kind === "snow" ? "repeating-linear-gradient(90deg,#B9C7DB 0 8px,#DCE6F2 8px 16px)" : "repeating-linear-gradient(90deg,#2B3350 0 12px,#3B4461 12px 24px)", boxShadow: "inset 0 0 0 2px #FFE4A8" }} />
        )}
        <div className="absolute bottom-11 left-0 right-0 h-1" style={{ backgroundImage: `repeating-linear-gradient(90deg, ${kind === "snow" ? "#fff8" : "#fff"} 0 24px, transparent 24px 48px)`, backgroundPositionX: `${-((w.pos * 14) % 48)}px` }} />
        <div className="drv-weather absolute inset-0" data-kind={kind} aria-hidden />

        {/* 표지판들 */}
        {curveD > 0 && curveD < 55 && (
          <div className="absolute bottom-24 -translate-x-1/2 text-center" style={{ left: `${X(curveD)}%` }} aria-hidden>
            <span className="grid h-10 w-10 place-items-center rounded-md border-2 border-[#1B2559] bg-[#FFE4A8] text-xl text-[#1B2559]">{CURVE[kind].sign}</span>
            <span className="mx-auto block h-5 w-1 bg-[#1B2559]" />
          </div>
        )}
        {camD !== null && camD > -4 && camD < 55 && (
          <div className="absolute bottom-24 -translate-x-1/2 text-center" style={{ left: `${X(camD)}%` }} aria-hidden>
            <span className="block text-2xl">📷</span>
            <span className="mx-auto block h-6 w-1 bg-[#1B2559]" />
          </div>
        )}
        {w.camFlash && camD !== null && camD > -6 && w.camFined && <div className="pointer-events-none absolute inset-0 bg-white/80" style={{ animation: "drv-flash .5s ease-out forwards" }} />}

        {/* 돌발 */}
        {showHazard && (
          <div className="absolute bottom-6 -translate-x-1/2 text-5xl" style={{ left: `${X(hazD)}%` }} aria-hidden>
            {hazard.emoji}
          </div>
        )}
        {showHazard && !w.crash && <p className="absolute inset-x-0 top-11 text-center text-xl font-bold drop-shadow animate-pulse">⚠️ {hazard.text}</p>}
        {w.hazardCleared && hazD > -20 && !w.crash && <p className="absolute inset-x-0 top-11 text-center text-base font-bold drop-shadow">휴, 잘 섰어요. 지나갔어요.</p>}

        {/* 트럭 */}
        <div className="absolute bottom-5 text-6xl leading-none" style={{ left: "22%", transform: `translateX(-100%) ${w.crash ? "rotate(-18deg) translateY(6px)" : inCurve ? "rotate(-4deg)" : ""}`, transition: "transform .3s" }} aria-hidden>
          🚚
          {braking && w.v > 0 && !w.crash && <span className="absolute -right-2 bottom-1 h-3 w-3 rounded-full bg-[#E0412E] shadow-[0_0_10px_#E0412E]" />}
          {w.crash && <span className="absolute -top-6 left-6 text-5xl">💥</span>}
        </div>

        {/* HUD */}
        <p className="absolute left-3 top-3 rounded-full bg-black/35 px-3 py-1 text-xs font-semibold">🚚 {dest} · {Math.max(0, Math.round(DIST - w.pos))}m 남음</p>
        <div className="absolute right-3 top-3 grid h-14 w-14 place-items-center rounded-full border-[5px] border-[#E0412E] bg-white font-display text-xl text-[#1B2559] shadow-[2px_2px_0_#1B2559]" aria-label={`제한속도 ${LIMIT}`}>
          {LIMIT}
        </div>
        <div className="absolute bottom-2 right-3 rounded-xl bg-black/45 px-3 py-1 text-right tabular-nums">
          <span className="font-display text-3xl" style={{ color: speedNow > LIMIT ? "#FF8A7A" : "#fff" }} aria-live="off">
            {speedNow}
          </span>
          <span className="ml-1 text-xs">km/h</span>
        </div>
        <style>{`
          @keyframes drv-rain { from { background-position: 0 0; } to { background-position: -60px 240px; } }
          @keyframes drv-snow { from { background-position: 0 0, 0 0; } to { background-position: 40px 200px, -30px 260px; } }
          @keyframes drv-flash { from { opacity: 1; } to { opacity: 0; } }
          .drv-weather[data-kind="rain"] { background-image: repeating-linear-gradient(105deg, rgba(255,255,255,.35) 0 1px, transparent 1px 14px); background-size: 60px 240px; animation: drv-rain 1.1s linear infinite; opacity: .7; }
          .drv-weather[data-kind="snow"] { background-image: radial-gradient(circle, #fff 1.6px, transparent 2px), radial-gradient(circle, #fff 1.1px, transparent 1.6px); background-size: 40px 40px, 65px 65px; animation: drv-snow 4s linear infinite; opacity: .9; }
          @media (prefers-reduced-motion: reduce) { .drv-weather { animation: none; } }
        `}</style>
      </Panel>

      {!ended && (
        <>
          <Panel>
            <div className="flex items-end justify-between">
              <span className="text-sm font-semibold">
                속도 맞추기 <span className="font-normal text-[#1B2559]/60">· 달리는 중에도 바꿀 수 있어요</span>
              </span>
              <span className="font-display text-3xl tabular-nums" style={{ color: speedTone }}>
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
              🚚 출발
            </Btn>
          ) : (
            <Btn
              onPointerDown={brakeDown}
              onPointerUp={brakeUp}
              onPointerCancel={brakeUp}
              onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { brakingRef.current = true; setBraking(true); } }}
              onKeyUp={brakeUp}
              disabled={!!w.crash}
              className={`touch-none select-none py-5 text-2xl text-white ${braking ? "!bg-[#9E2A1C] translate-y-0.5 !shadow-[1px_1px_0_#1B2559]" : "!bg-[#E0412E]"}`}
              aria-pressed={braking}
            >
              🛑 브레이크 (꾹 누르기)
            </Btn>
          )}
        </>
      )}

      {ended && (
        <>
          {w.crash ? (
            <Result tone="bad" title={w.crash.kind === "hazard" ? "쾅! 못 멈췄어요" : "미끄러졌어요!"} emoji="💥">
              {w.crash.kind === "hazard" ? hazard.crash : CURVE[kind].crash} 사고 처리로 20분이 지났어요. (부딪힐 때 {speedNow === 0 ? w.maxKmh : speedNow}km/h, 오늘 최고 {w.maxKmh}km/h)
            </Result>
          ) : (
            <Result tone={w.camFined ? "bad" : w.maxKmh > road.target + 5 ? "info" : "good"} title={w.camFined ? "도착 · 과속 단속에 찍혔어요" : w.maxKmh > road.target + 5 ? "도착 · 운이 좋았어요" : "도착 · 안전 운전"} emoji="🚚">
              {w.camFined ? `카메라 앞에서 ${LIMIT}km/h를 넘었어요. 회사로 과태료 고지서가 와요.` : w.maxKmh > road.target + 5 ? `${road.name}에서 최고 ${w.maxKmh}km/h. 오늘은 넘어갔지만 멈춰야 할 때 못 멈출 속도였어요.` : `${road.name}에 맞게 최고 ${w.maxKmh}km/h로 달렸어요. 급한 일이 생겨도 설 수 있는 속도예요.`}
            </Result>
          )}
          <Callout title="실제로는">
            {road.law}
            {w.crash?.kind === "hazard" && ` ${road.name}에서 ${w.maxKmh}km/h면 서는 데 ${Math.round(((w.maxKmh / 3.6) ** 2) / (2 * road.mu * G) + (w.maxKmh / 3.6) * 0.8)}m쯤 필요한데, 돌발은 ${road.vis}m 앞에서 나타났어요.`}
            {w.crash?.kind === "curve" && (kind === "snow" ? " 다리 위와 그늘은 먼저 얼고 늦게 녹아요. 얇게 언 블랙아이스는 젖은 것처럼 보여서 더 위험해요." : " 빗길 커브에서는 타이어와 도로 사이에 물막이 생겨 핸들이 안 들어요(수막현상). 커브 전에 미리 줄여야 해요.")}
          </Callout>
          <Btn tone="primary" onClick={finish} className="self-end">
            다음 집으로
          </Btn>
        </>
      )}
    </div>
  );
}
