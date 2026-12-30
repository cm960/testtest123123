import { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { pick, shuffle } from "../types";
import type { StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { CAR_COLORS, CarSide, Cone, Cop, Guide, PersonG, StartCard, TimeBar, todayOf, useFrame, type Look } from "./Parts";

const W = 400;
const H = 240;
const LANE_Y = [118, 168] as const; // 위(←) 아래(→)
const CONE_LIMIT = 20;
const PHOTO_LIMIT = 30;
const S = 1.3; // 차 크기
const SLOTS = [
  { x: 50, y: 188 },
  { x: 82, y: 186 },
  { x: 114, y: 184 },
];
const STOCK = [
  { x: 30, y: 230 },
  { x: 56, y: 230 },
  { x: 82, y: 230 },
];
const TARGETS = [
  { id: "light", name: "신호등", x: 356, y: 46 },
  { id: "hit", name: "부딪힌 자리", x: 274, y: 154 },
  { id: "skid", name: "바퀴 자국", x: 192, y: 182 },
  { id: "plate", name: "번호판", x: 222, y: 170 },
];
const DRIVER_X = [292, 350];
const SYMPTOMS = [
  { text: "괜찮아요, 놀라기만 했어요", hurt: false },
  { text: "목이 좀 뻐근해요", hurt: true },
  { text: "머리가 띵하네요", hurt: true },
  { text: "손목이 저려요", hurt: true },
];
const DRIVER_LOOKS: Look[] = [
  { hat: null, top: "#2B2F3A", bag: false },
  { hat: "#F2C14E", top: "#F4F4F4", bag: false },
  { hat: null, top: "#3E8E55", bag: true },
  { hat: "#3A7BFF", top: "#2B2F3A", bag: false },
];

type Part = "cone" | "people" | "photo";
type Traffic = { id: number; x: number; v: number; lane: number; color: string; skid: boolean; counted: boolean };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

/** 접촉 사고 현장. 콘을 놓아 뒤차를 돌리고, 다친 사람을 살피고, 현장 사진을 남긴다. */
export default function Accident({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [part, setPart] = useState<Part>("cone");
  const [, draw] = useState(0);
  const setup = useMemo(() => {
    const a = pick(SYMPTOMS);
    const b = a.hurt ? pick(SYMPTOMS) : pick(SYMPTOMS.filter((s) => s.hurt));
    const looks = shuffle(DRIVER_LOOKS);
    const anyHurt = a.hurt || b.hurt;
    const options = shuffle([
      { label: "구급차 부르기", ok: anyHurt },
      { label: "연락처만 받고 보내기", ok: !anyHurt },
      { label: "일단 사진부터 찍기", ok: false },
    ]);
    return { drivers: [a, b], looks: [looks[0], looks[1]], anyHurt, options, colors: shuffle(CAR_COLORS).slice(0, 2) };
  }, []);
  const g = useRef({
    t: 0,
    cones: STOCK.map((s) => ({ x: s.x, y: s.y, slot: -1 })),
    drag: -1,
    coneDoneAt: -1,
    traffic: [] as Traffic[],
    spawn: 4,
    seq: 0,
    near: 0,
    flash: 0,
    banner: "",
    bannerT: 0,
    asked: [false, false],
    choice: null as null | boolean,
    frame: { x: 200, y: 120 },
    shots: new Set<string>(),
    shutter: 0,
    pt: 0,
    shown: false,
  }).current;
  const placed = g.cones.filter((c) => c.slot >= 0).length;

  const finish = () => {
    setPhase("end");
    const photos = g.shots.size;
    const coneScore = g.coneDoneAt < 0 ? -3 : g.coneDoneAt <= 10 ? 5 : 3;
    const perf = Math.max(-10, Math.min(15, coneScore - Math.min(g.near, 3) * 2 + (g.choice ? 5 : -5) + (photos === 4 ? 5 : photos === 3 ? 3 : 0)));
    change({ perf, hp: -4 - day.hp, stress: g.near >= 2 || g.choice === false ? 6 : 2 });
    if (g.coneDoneAt >= 0 && g.near === 0) note("good", "뒤차가 오기 전에 현장을 막았어요.");
    if (g.near >= 2) note("bad", `뒤차가 ${g.near}번 급정거했어요.`);
    if (g.choice === false) note("bad", setup.anyHurt ? "아픈 사람을 그냥 보냈어요." : "안 다친 사람을 구급차에 태웠어요.");
    else if (g.choice && setup.anyHurt) note("good", "다친 사람을 먼저 병원에 보냈어요.");
    if (photos < 3) note("bad", `현장 사진을 ${photos}장만 찍었어요.`);
    note("hard", "차들 사이에서 한 시간을 서 있었어요.");
  };

  const say = (s: string) => {
    g.banner = s;
    g.bannerT = 1.6;
  };

  useFrame(phase === "run", (dt) => {
    g.t += dt;
    g.flash = Math.max(0, g.flash - dt);
    g.bannerT = Math.max(0, g.bannerT - dt);
    g.shutter = Math.max(0, g.shutter - dt);
    const allCones = placed === 3;

    // 뒤에서 오는 차
    g.spawn -= dt;
    if (g.spawn <= 0 && !g.traffic.some((c) => c.x < 40)) {
      g.traffic.push({ id: g.seq++, x: -40, v: rnd(70, 90), lane: 1, color: pick(CAR_COLORS), skid: false, counted: false });
      g.spawn = rnd(2.8, 4.2) / day.cars;
    }
    for (const c of g.traffic) {
      // 콘이 많을수록 일찍 알아채고 차선을 바꾼다
      const seeAt = 20 + (3 - placed) * 30;
      if (c.x > seeAt && c.lane > 0) c.lane = Math.max(0, c.lane - dt * (allCones ? 1.4 : 2.4));
      if (!allCones && c.x > 70 && c.x < 125 && c.lane > 0.5) {
        if (!c.counted) {
          c.counted = true;
          c.skid = true;
          g.near++;
          g.flash = 1.2;
          if (g.near <= 4) change({ stress: 2 });
        }
        c.v = Math.max(18, c.v - 160 * dt);
      } else c.v = Math.min(85, c.v + 60 * dt);
      c.x += c.v * dt;
    }
    g.traffic = g.traffic.filter((c) => c.x < W + 60);

    if (part === "cone") {
      if (allCones && g.coneDoneAt < 0) {
        g.coneDoneAt = g.t;
        say("안전 확보");
        window.setTimeout(() => setPart("people"), 1200);
      } else if (!allCones && g.t >= CONE_LIMIT) {
        g.coneDoneAt = -1;
        say("너무 늦었어요");
        window.setTimeout(() => setPart("people"), 1200);
        g.t = CONE_LIMIT + 99;
      }
    }
    if (part === "photo") {
      g.pt += dt;
      if (g.pt >= PHOTO_LIMIT || g.shots.size === 4) finish();
    }
    draw((n) => n + 1);
  });

  const svgRef = useRef<SVGSVGElement>(null);
  const toSvg = (e: RPointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    if (phase !== "run") return;
    const p = toSvg(e);
    if (part === "cone") {
      let best = -1;
      let bd = 22;
      g.cones.forEach((c, i) => {
        const d = dist(p.x, p.y, c.x, c.y - 8);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best < 0) return;
      g.drag = best;
      g.cones[best].slot = -1;
      g.cones[best].x = p.x;
      g.cones[best].y = p.y + 6;
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (part === "photo") {
      g.frame = { x: p.x, y: p.y - 26 };
      e.currentTarget.setPointerCapture(e.pointerId);
      g.drag = 99;
    }
    draw((n) => n + 1);
  };
  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    if (g.drag < 0) return;
    const p = toSvg(e);
    if (part === "cone" && g.drag < 3) {
      g.cones[g.drag].x = p.x;
      g.cones[g.drag].y = p.y + 6;
    } else if (part === "photo") g.frame = { x: p.x, y: p.y - 26 };
    draw((n) => n + 1);
  };
  const onUp = () => {
    if (g.drag >= 0 && g.drag < 3) {
      const c = g.cones[g.drag];
      let best = -1;
      let bd = 24;
      SLOTS.forEach((s, i) => {
        if (g.cones.some((o) => o.slot === i)) return;
        const d = dist(c.x, c.y, s.x, s.y);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best >= 0) {
        c.slot = best;
        c.x = SLOTS[best].x;
        c.y = SLOTS[best].y;
      } else {
        const home = STOCK[g.drag];
        c.x = home.x;
        c.y = home.y;
      }
    }
    g.drag = -1;
    draw((n) => n + 1);
  };

  const ask = (i: number) => {
    g.asked[i] = true;
    draw((n) => n + 1);
  };
  const choose = (ok: boolean) => {
    g.choice = ok;
    say(ok ? "맞아요" : setup.anyHurt ? "다친 사람이 먼저예요" : "다친 사람이 없어요");
    window.setTimeout(() => {
      setPart("photo");
      g.pt = 0;
    }, 1300);
    draw((n) => n + 1);
  };
  const focusTarget = TARGETS.find((t) => !g.shots.has(t.id) && dist(t.x, t.y, g.frame.x, g.frame.y) < 20) ?? null;
  const shoot = () => {
    if (part !== "photo" || phase !== "run") return;
    g.shutter = 0.18;
    g.shown = true;
    if (focusTarget) {
      g.shots.add(focusTarget.id);
      say(`${focusTarget.name} 찍었어요`);
    }
    draw((n) => n + 1);
  };

  const goal = phase === "ready" ? "뒤차 막기 → 다친 사람 → 사진 4장" : part === "cone" ? `콘 ${placed} / 3` : part === "people" ? "두 사람 상태 묻기" : `사진 ${g.shots.size} / 4`;

  if (phase === "end")
    return (
      <div className="flex flex-col gap-4">
        <Result tone={g.near === 0 && g.choice && g.shots.size >= 3 ? "good" : g.near >= 2 || g.choice === false ? "bad" : "info"} title={`아찔 ${g.near} · 사진 ${g.shots.size}/4`} emoji="🚧">
          {g.coneDoneAt < 0 ? "콘을 제때 못 놓았어요" : `콘 ${Math.round(g.coneDoneAt)}초 만에 놓았어요`}
        </Result>
        <Callout title="실제로는">2차 사고가 더 무서워요, 콘부터 놓고 사람을 봐요.</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          다음
        </Btn>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={goal} />
      {phase === "run" && part === "cone" && <TimeBar left={CONE_LIMIT - g.t} total={CONE_LIMIT} />}
      {phase === "run" && part === "photo" && <TimeBar left={PHOTO_LIMIT - g.pt} total={PHOTO_LIMIT} />}

      <div className={`relative mx-auto w-full max-w-[600px] overflow-hidden rounded-3xl border-2 bg-[#9ED1F0] shadow-[4px_4px_0_#1B2559] ${g.flash > 0 ? "border-[#E0412E] ring-4 ring-[#E0412E]/50" : "border-[#1B2559]"}`}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full touch-none select-none"
          role="img"
          aria-label="사고 현장"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          data-state={JSON.stringify({ part, placed, near: g.near, asked: g.asked, choice: g.choice, shots: [...g.shots], focus: focusTarget?.id ?? null, t: Math.round(g.t) })}
        >
          {/* 배경 */}
          <rect x={0} y={0} width={W} height={70} fill="#9ED1F0" />
          {[0, 90, 200, 300].map((x, i) => (
            <g key={x}>
              <rect x={x} y={14 + (i % 2) * 10} width={80} height={56} fill={["#C9D4EA", "#E6D3C2", "#C9D4EA", "#D8E3C7"][i]} stroke="#1B2559" strokeWidth={1.2} />
              {[0, 1, 2].map((k) => (
                <rect key={k} x={x + 10 + k * 24} y={24 + (i % 2) * 10} width={12} height={12} fill="#9ED1F0" stroke="#1B2559" strokeWidth={0.8} />
              ))}
              <rect x={x + 8} y={52 + (i % 2) * 10} width={64} height={10} fill="#1B2559" opacity={0.15} />
            </g>
          ))}
          {/* 신호등 */}
          <rect x={352} y={30} width={4} height={60} fill="#1B2559" />
          <rect x={344} y={28} width={20} height={34} rx={4} fill="#2B2F3A" stroke="#1B2559" strokeWidth={1.2} />
          <circle cx={354} cy={36} r={4} fill="#E0412E" />
          <circle cx={354} cy={46} r={4} fill="#5A4A1A" />
          <circle cx={354} cy={56} r={4} fill="#1E5A3A" />
          {/* 보도·도로 */}
          <rect x={0} y={70} width={W} height={22} fill="#D9DEE8" />
          <rect x={0} y={92} width={W} height={100} fill="#5B6275" />
          <rect x={0} y={192} width={W} height={H - 192} fill="#D9DEE8" />
          <line x1={0} y1={92} x2={W} y2={92} stroke="#1B2559" strokeWidth={1.2} />
          <line x1={0} y1={192} x2={W} y2={192} stroke="#1B2559" strokeWidth={1.2} />
          <line x1={0} y1={142} x2={W} y2={142} stroke="#FFD84D" strokeWidth={2} strokeDasharray="12 10" />
          {/* 바퀴 자국 */}
          <rect x={170} y={178} width={46} height={2.5} fill="#1B2559" opacity={0.5} />
          <rect x={170} y={183} width={46} height={2.5} fill="#1B2559" opacity={0.5} />
          {/* 뒤에서 오는 차 */}
          {g.traffic.map((c) => (
            <CarSide key={c.id} x={c.x} y={LANE_Y[0] + (LANE_Y[1] - LANE_Y[0]) * c.lane} color={c.color} skid={c.skid} s={S} />
          ))}
          {/* 경찰차 */}
          <g>
            <CarSide x={140} y={LANE_Y[1]} color="#F4F6FB" s={S} />
            <rect x={128} y={148} width={24} height={6} rx={1.5} fill={Math.floor(g.t * 4) % 2 ? "#E0412E" : "#3A7BFF"} stroke="#1B2559" strokeWidth={1} />
            <rect x={120} y={161} width={40} height={8} fill="#3A7BFF" />
            <text x={140} y={167.5} fontSize={6} fontWeight="bold" fill="#fff" textAnchor="middle">
              POLICE
            </text>
          </g>
          {/* 사고 난 두 대 */}
          <g transform="rotate(-6 246 168)">
            <CarSide x={246} y={LANE_Y[1]} color={setup.colors[0]} s={S} />
          </g>
          <CarSide x={302} y={LANE_Y[1]} color={setup.colors[1]} s={S} />
          {[0, 1].map((i) => (
            <rect key={i} x={i ? 327 : 272} y={166} width={3.5} height={4} fill={Math.floor(g.t * 2) % 2 ? "#FFB454" : "#5A4A1A"} />
          ))}
          <path d="M270 158 l4 -8 l3 8 l4 -9 l3 9" fill="none" stroke="#FFD84D" strokeWidth={1.8} />
          <rect x={218} y={167} width={8} height={4} fill="#F4F6FB" stroke="#1B2559" strokeWidth={0.6} />
          {/* 콘 자리 */}
          {part === "cone" && SLOTS.map((s, i) => !g.cones.some((c) => c.slot === i) && <Cone key={i} x={s.x} y={s.y} ghost />)}
          {/* 경찰 */}
          <Cop x={part === "photo" ? 180 : part === "people" ? 256 : 150} y={222} arm={part === "cone"} />
          {/* 운전자 둘 */}
          {part !== "cone" &&
            [0, 1].map((i) => (
              <g key={i} onPointerDown={(e) => { if (part !== "people") return; e.stopPropagation(); ask(i); }} className={part === "people" ? "cursor-pointer" : ""} role={part === "people" ? "button" : undefined} aria-label={`운전자 ${i + 1}`}>
                <rect x={DRIVER_X[i] - 18} y={176} width={36} height={54} fill="transparent" />
                <PersonG x={DRIVER_X[i]} y={226} look={setup.looks[i]} h={44} flip={i === 1} />
                {part === "people" && !g.asked[i] && (
                  <g>
                    <circle cx={DRIVER_X[i]} cy={174} r={8} fill="#FFD84D" stroke="#1B2559" strokeWidth={1.2} />
                    <text x={DRIVER_X[i]} y={178} fontSize={10} fontWeight="bold" textAnchor="middle" fill="#1B2559">
                      {i + 1}
                    </text>
                  </g>
                )}
              </g>
            ))}
          {/* 콘 */}
          {g.cones.map((c, i) => (
            <Cone key={i} x={c.x} y={c.y} />
          ))}
          {/* 사진 과녁 */}
          {part === "photo" &&
            TARGETS.map((t) => (
              <g key={t.id}>
                {g.shots.has(t.id) ? (
                  <g>
                    <circle cx={t.x} cy={t.y} r={8} fill="#1E8E55" stroke="#fff" strokeWidth={1.5} />
                    <path d={`M${t.x - 4} ${t.y} l3 3 l5 -6`} fill="none" stroke="#fff" strokeWidth={2} />
                  </g>
                ) : (
                  <circle cx={t.x} cy={t.y} r={7 + Math.sin(g.t * 5) * 2} fill="#FFD84D" fillOpacity={0.5} stroke="#FFD84D" strokeWidth={2} />
                )}
              </g>
            ))}
          {part === "photo" && (
            <g>
              <rect x={g.frame.x - 46} y={g.frame.y - 32} width={92} height={64} fill="none" stroke={focusTarget ? "#1E8E55" : "#fff"} strokeWidth={2.5} strokeDasharray="14 10" />
              <circle cx={g.frame.x} cy={g.frame.y} r={5} fill="none" stroke={focusTarget ? "#1E8E55" : "#fff"} strokeWidth={2} />
              {focusTarget && (
                <text x={g.frame.x} y={g.frame.y - 38} fontSize={11} fontWeight="bold" fill="#fff" stroke="#1B2559" strokeWidth={2.5} paintOrder="stroke" textAnchor="middle">
                  {focusTarget.name}
                </text>
              )}
            </g>
          )}
          {g.shutter > 0 && <rect x={0} y={0} width={W} height={H} fill="#fff" opacity={0.8} />}
          {g.flash > 0 && (
            <text x={60} y={100} fontSize={12} fontWeight="bold" fill="#FFD84D" textAnchor="middle">
              끼익
            </text>
          )}
          {g.bannerT > 0 && (
            <g>
              <rect x={100} y={104} width={200} height={30} rx={8} fill="#1B2559" />
              <text x={200} y={124} fontSize={13} fontWeight="bold" fill="#fff" textAnchor="middle">
                {g.banner}
              </text>
            </g>
          )}
        </svg>
      </div>

      {phase === "ready" && (
        <StartCard day={day} label="현장으로" onStart={() => setPhase("run")}>
          두 대가 부딪혔어요, 뒤차가 계속 와요
        </StartCard>
      )}
      {phase === "run" && part === "cone" && <p className="text-center text-sm font-semibold">콘을 끌어서 점선 자리에 놓아요</p>}
      {phase === "run" && part === "people" && (
        <div className="flex flex-col gap-2">
          {g.asked.some(Boolean) && (
            <ul className="flex flex-col gap-1.5">
              {[0, 1].map((i) =>
                g.asked[i] ? (
                  <li key={i} className={`rounded-xl border-2 border-[#1B2559] bg-white px-3 py-1.5 text-sm font-bold ${setup.drivers[i].hurt ? "text-[#E0412E]" : ""}`}>
                    운전자 {i + 1} · {setup.drivers[i].text}
                  </li>
                ) : null,
              )}
            </ul>
          )}
          {!g.asked.every(Boolean) ? (
            <p className="text-center text-sm font-semibold">운전자를 눌러 어디 아픈지 물어요</p>
          ) : g.choice === null ? (
            <div className="grid gap-2 sm:grid-cols-3">
              {setup.options.map((o) => (
                <Btn key={o.label} onClick={() => choose(o.ok)}>
                  {o.label}
                </Btn>
              ))}
            </div>
          ) : null}
        </div>
      )}
      {phase === "run" && part === "photo" && (
        <div className="flex flex-col items-center gap-1.5">
          <p className={`text-sm font-semibold ${g.shown ? "invisible" : ""}`}>노란 점에 초점을 맞추고 찍어요</p>
          <button
            type="button"
            onClick={shoot}
            className={`h-14 w-full max-w-xs rounded-2xl border-2 border-[#1B2559] text-lg font-bold shadow-[4px_4px_0_#1B2559] active:translate-y-0.5 active:shadow-[1px_1px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${focusTarget ? "bg-[#1E8E55] text-white" : "bg-white"}`}
          >
            📸 {focusTarget ? `${focusTarget.name} 찍기` : "찍기"}
          </button>
        </div>
      )}
    </div>
  );
}
