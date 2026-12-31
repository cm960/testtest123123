import { useMemo, useRef, useState, type ReactNode } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, Guide, Hold, TimeBar, todayOf, useFrame } from "./Parts";

const LIMIT = 60;
/** 멀쩡한 곳을 고치게 하거나 고장을 놓칠 때마다 깎는 점수. 모두 고치기만 눌러서는 뒤에서 다 해내도 만점이 안 되는 크기다. */
const MISTAKE = 7;
const R = "#E0412E";
const N = "#1B2559";
/** x, y: 비행기 그림(400×200) 위의 자리. draw(bad, clean): 가까이서 본 그림. clean은 물기나 흙도 없는 정상 견본 */
type Spot = { id: string; name: string; x: number; y: number; ok: string; bad: string; draw: (bad: boolean, clean?: boolean) => ReactNode };

const spots: Spot[] = [
  {
    id: "pitot", name: "속도 재는 관", x: 30, y: 128, ok: "구멍이 뚫려 있어요", bad: "빨간 덮개가 씌워져 있어요",
    draw: (bad) => (
      <>
        <path d="M0 0 H70 Q92 60 70 120 H0 Z" fill="#fff" />
        <path d="M80 52 h22 v12 h46 v14 h-66 z" fill="#B9C2D2" />
        <ellipse cx={148} cy={71} rx={3} ry={7} fill={N} />
        {bad && <path d="M112 58 h44 v26 h-44 z M134 84 v30 h12 v-30" fill={R} />}
      </>
    ),
  },
  {
    id: "window", name: "조종실 창문", x: 68, y: 74, ok: "빗방울이 맺혀 있어요", bad: "유리에 금이 갔어요",
    draw: (bad, clean) => (
      <>
        <rect width={200} height={120} fill="#fff" />
        <path d="M34 98 L58 24 H160 L172 98 Z" fill="#8FD3F4" />
        <path d="M112 24 V98" />
        {bad ? <path d="M62 90 L80 68 L70 52 L92 32 M80 68 L104 78 M70 52 L54 48 M80 68 L98 54" fill="none" stroke={R} strokeWidth={4} /> : !clean && <path d="M76 50 q-5 8 0 10 q5 -2 0 -10 M94 70 q-5 8 0 10 q5 -2 0 -10 M136 46 q-5 8 0 10 q5 -2 0 -10" fill="#fff" strokeWidth={1.4} />}
      </>
    ),
  },
  {
    id: "door", name: "짐칸 문", x: 124, y: 134, ok: "문과 손잡이가 딱 맞아요", bad: "문이 덜 닫혔어요",
    draw: (bad) => (
      <>
        <rect width={200} height={120} fill="#fff" />
        <rect x={48} y={18} width={104} height={86} rx={8} fill={bad ? N : "#E6ECF5"} />
        {bad && <path d="M48 26 L142 10 V94 L48 104 Z" fill="#E6ECF5" />}
        <rect x={bad ? 74 : 84} y={56} width={32} height={10} rx={4} fill="#B9C2D2" transform={bad ? "rotate(-34 90 61)" : undefined} />
      </>
    ),
  },
  {
    id: "wheel", name: "앞바퀴", x: 84, y: 178, ok: "흙이 조금 묻었어요", bad: "고무가 찢어졌어요",
    draw: (bad, clean) => (
      <>
        <path d="M94 0 h12 v50 h-12 z" fill="#B9C2D2" />
        <circle cx={100} cy={68} r={44} fill="#4A5270" />
        <circle cx={100} cy={68} r={19} fill="#E6ECF5" />
        <circle cx={100} cy={68} r={5} fill={N} />
        {bad ? <path d="M124 32 l-10 16 l14 2 l-8 14 l24 -12 q-6 -14 -20 -20" fill="#F6CDA8" strokeWidth={2} /> : !clean && <path d="M62 80 q6 14 18 20 M70 100 q10 8 20 8" fill="none" stroke="#B98A5E" strokeWidth={6} />}
      </>
    ),
  },
  {
    id: "engine", name: "엔진", x: 190, y: 158, ok: "날개가 모두 깨끗해요", bad: "비닐봉지가 빨려 들어갔어요",
    draw: (bad) => (
      <>
        <circle cx={100} cy={60} r={54} fill="#fff" />
        <circle cx={100} cy={60} r={43} fill="#5A6486" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M100 60 L96 19 Q104 17 108 21 Z" fill="#B9C2D2" strokeWidth={1.2} transform={`rotate(${i * 30} 100 60)`} />)}
        <circle cx={100} cy={60} r={11} fill="#fff" />
        <path d="M100 52 q8 4 3 12" fill="none" />
        {bad && <path d="M112 66 q20 -14 30 4 l-6 8 l8 12 q-16 10 -30 0 l4 -10 z M120 70 q-2 -10 6 -12" fill="#FFF3B8" strokeWidth={2} />}
      </>
    ),
  },
  {
    id: "wing", name: "날개 끝 등", x: 258, y: 96, ok: "초록 등이 켜져 있어요", bad: "등이 꺼져 있어요",
    draw: (bad) => (
      <>
        <path d="M0 40 L150 50 Q176 60 150 72 L0 92 Z" fill="#E6ECF5" />
        {!bad && <circle cx={152} cy={61} r={30} fill="#5BE08B" opacity={0.4} stroke="none" />}
        <circle cx={152} cy={61} r={12} fill={bad ? "#5A6486" : "#2FD071"} />
        {bad && <path d="M146 54 l6 7 l-4 5 l7 5" fill="none" stroke="#fff" strokeWidth={1.6} />}
      </>
    ),
  },
  {
    id: "belly", name: "비행기 배", x: 290, y: 150, ok: "바닥에 빗물이 고였어요", bad: "기름이 새고 있어요",
    draw: (bad, clean) => (
      <>
        <path d="M0 0 H200 V40 Q100 66 0 40 Z" fill="#fff" />
        <rect y={96} width={200} height={24} fill="#9AA5B8" />
        {bad ? <path d="M94 54 q-4 10 0 16 q8 -2 8 -8 z M98 76 q-5 8 0 12 q6 -4 0 -12 M54 104 q42 -14 92 0 q-40 14 -92 0" fill="#7A4B12" /> : !clean && <path d="M40 104 q36 -10 78 0 q-36 10 -78 0" fill="#BFE6F8" />}
      </>
    ),
  },
  {
    id: "tail", name: "꼬리 날개", x: 366, y: 44, ok: "얼음 없이 매끈해요", bad: "얼음이 붙어 있어요",
    draw: (bad) => (
      <>
        <path d="M34 112 L92 12 H140 L166 112 Z" fill="#5CC8F2" />
        <path d="M130 14 L150 112" fill="none" />
        {bad && <path d="M30 112 L88 10 L102 12 L96 28 L88 32 L86 50 L74 56 L72 74 L60 80 L58 98 L50 112 Z" fill="#fff" strokeWidth={2} />}
      </>
    ),
  },
];

export default function Check({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const broken = useMemo(() => shuffle(spots).slice(0, Math.random() < 0.5 ? 3 : 4).map((s) => s.id), []);
  const [phase, setPhase] = useState<"ready" | "run" | "found" | "fuel" | "end">("ready");
  const [at, setAt] = useState<string | null>(null);
  const [said, setSaid] = useState<Record<string, boolean>>({});
  const [last, setLast] = useState<Spot | null>(null);
  const [tankOk, setTankOk] = useState(0);
  const [, draw] = useState(0);
  const g = useRef({ left: LIMIT }).current;
  const wrong = spots.filter((s) => said[s.id] !== undefined && said[s.id] !== broken.includes(s.id));
  const unseen = spots.length - Object.keys(said).length;
  const missed = spots.filter((s) => broken.includes(s.id) && !said[s.id]);

  useFrame(phase === "run", (dt) => {
    g.left -= dt;
    if (g.left <= 0) return setPhase("found");
    draw((n) => n + 1);
  });
  const right = (s: Spot) => said[s.id] === broken.includes(s.id);
  const spot = spots.find((s) => s.id === at);
  const answer = (fix: boolean) => {
    const next = { ...said, [at!]: fix };
    setSaid(next);
    setLast(spot!);
    setAt(null);
    if (fix !== broken.includes(at!)) change({ perf: -MISTAKE });
    if (Object.keys(next).length === spots.length) setPhase("found");
  };
  const finish = (gap: number) => {
    const extra = wrong.filter((s) => said[s.id]).length;
    // 답한 곳은 그 자리에서 깎았고, 시간이 모자라 못 본 고장만 여기서 깎는다
    const late = missed.filter((m) => said[m.id] === undefined).length;
    const slips = missed.length + extra;
    const check = (slips === 0 ? 7 : slips === 1 ? 3 : 0) - MISTAKE * late;
    const okay = Math.abs(gap) <= 0.5;
    setTankOk(okay ? 0 : gap);
    setPhase("end");
    change({ perf: check + (okay ? 4 : gap < 0 ? -5 : -2), hp: -3 - Math.round(day.hp / 2), stress: 3 + missed.length * 2 });
    if (missed.length) note("bad", `고장 난 곳 ${missed.length}군데를 놓쳤어요.`);
    else note("good", "고장 난 곳을 모두 찾아냈어요.");
    if (extra) note("bad", `멀쩡한 곳 ${extra}군데를 고치게 했어요.`);
    if (okay) note("good", "비상용 연료까지 알맞게 실었어요.");
    else if (gap < 0) note("bad", "연료를 모자라게 실으려 했어요.");
    note("hard", "승객이 오기 전 혼자 구석구석 살폈어요.");
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal={phase === "fuel" ? "필요한 만큼을 모두 더해 연료를 채워요." : "정상 그림과 다른 곳만 고쳐요."} />
      {phase === "ready" && <p className="font-semibold">빗물과 흙은 고장이 아니에요. 멀쩡한 곳을 고치면 점수가 깎여요.</p>}
      {phase === "ready" && <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>점검 시작하기</Btn>}
      {phase === "run" && (
        <Board>
          <TimeBar left={g.left} total={LIMIT} />
          {spot ? (
            <div className="slide-in mx-auto flex w-full max-w-lg flex-col gap-2 rounded-3xl border-2 border-[#1B2559] bg-white p-3">
              <p className="text-center leading-snug">
                <b>{spot.name}</b> · {broken.includes(spot.id) ? spot.bad : spot.ok}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[true, false].map((sample) => (
                  <figure key={String(sample)}>
                    <figcaption className={`mb-1 rounded-full text-center text-sm font-bold ${sample ? "bg-[#DDF5E6]" : "bg-[#FFC93C]"}`}>{sample ? "정상" : "지금 모습"}</figcaption>
                    <svg viewBox="0 0 200 120" className="w-full rounded-2xl border-2 border-[#1B2559] bg-[#CDEBFF]" stroke={N} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                      {sample ? spot.draw(false, true) : spot.draw(broken.includes(spot.id))}
                    </svg>
                  </figure>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Btn data-act="fix" className="!px-2 !py-2.5" onClick={() => answer(true)}>고쳐야 해요</Btn>
                <Btn data-act="fine" className="!px-2 !py-2.5" onClick={() => answer(false)}>이상 없어요</Btn>
              </div>
            </div>
          ) : (
            <>
              <div className="relative mx-auto w-full max-w-lg overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-[#CDEBFF]">
                <Plane />
                {spots.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    data-spot={s.id}
                    data-bad={broken.includes(s.id)}
                    aria-label={`${s.name} 살펴보기`}
                    disabled={said[s.id] !== undefined}
                    onClick={() => setAt(s.id)}
                    className={`absolute grid size-11 -translate-1/2 place-items-center rounded-full border-2 border-[#1B2559] font-bold focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${said[s.id] !== undefined ? (right(s) ? "bg-[#1E8E55] text-white" : "bg-[#E0412E] text-white") : "bg-white/90"}`}
                    style={{ left: `${s.x / 4}%`, top: `${s.y / 2}%` }}
                  >
                    {said[s.id] === undefined ? "?" : right(s) ? "✓" : "✕"}
                  </button>
                ))}
              </div>
              {last && (
                <p role="status" className={`rounded-2xl px-3 py-2 text-center font-bold ${right(last) ? "bg-[#DDF5E6]" : "bg-[#FFE0DB]"}`}>
                  {last.name}: {right(last) ? (said[last.id] ? "고장을 찾았어요" : "멀쩡해요") : `${said[last.id] ? "멀쩡한 곳이었어요" : "고장을 놓쳤어요"} · 점수 -${MISTAKE}`}
                </p>
              )}
              <p className="text-center font-semibold">물음표를 눌러 가까이서 봐요 · {unseen}곳 남음</p>
            </>
          )}
        </Board>
      )}
      {phase === "found" && (
        <>
          <Result tone={missed.length || wrong.length > 1 ? "bad" : wrong.length ? "info" : "good"} title={missed.length ? `고장 ${missed.length}곳을 놓쳤어요` : wrong.length ? `멀쩡한 ${wrong.length}곳을 고치게 했어요` : `고장 ${broken.length}곳을 모두 찾았어요`}>
            {missed.length ? `정비사가 다시 찾았어요: ${missed.map((s) => `${s.name}(${s.bad})`).join(", ")}` : wrong.length ? `출발이 늦어졌어요: ${wrong.map((s) => s.name).join(", ")}` : "정비사가 바로 고쳤어요"}
          </Result>
          <Btn tone="primary" className="self-end" onClick={() => setPhase("fuel")}>연료 넣으러 가기</Btn>
        </>
      )}
      {phase === "fuel" && <Fuel onDone={finish} />}
      {phase === "end" && (
        <>
          <Result tone={tankOk === 0 ? "good" : tankOk < 0 ? "bad" : "info"} title={tankOk === 0 ? "연료를 알맞게 실었어요" : tankOk < 0 ? "연료가 모자라요" : "연료를 너무 많이 실었어요"}>
            {tankOk === 0 ? "다른 공항까지 갈 수 있어요" : tankOk < 0 ? "부기장이 알아채고 더 넣었어요" : "비행기가 무거워 연료를 더 써요"}
          </Result>
          <Callout title="실제로는 이래요">제주에 못 내릴 때를 대비해 다른 공항까지 갈 연료도 실어요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>조종실에 앉기</Btn>
        </>
      )}
    </div>
  );
}

function Fuel({ onDone }: { onDone: (gap: number) => void }) {
  const rows = useMemo<[string, number][]>(() => {
    const [a, b, c] = [4 + Math.floor(Math.random() * 2), 2 + Math.floor(Math.random() * 2), 1 + Math.floor(Math.random() * 2)];
    return [["제주까지 가기", a], ["다른 공항으로 가기", b], ["하늘에서 기다리기", c]];
  }, []);
  const need = rows.reduce((s, r) => s + r[1], 0);
  const [on, setOn] = useState(false);
  const [tank, setTank] = useState(0);
  useFrame(on, (dt) => setTank((v) => Math.min(12, v + dt * 1.5)));
  return (
    <Board>
      <div className="grid grid-cols-[1.3fr_1fr] gap-3 rounded-3xl border-2 border-[#1B2559] bg-white p-4" data-need={need} data-tank={tank.toFixed(2)}>
        <div className="flex flex-col justify-center gap-2">
          {rows.map(([n, v]) => (
            <p key={n} className="flex items-baseline justify-between gap-2 border-b-2 border-dashed border-[#1B2559]/25 pb-2">
              <span>{n}</span>
              <b className="shrink-0 font-display text-xl">{v}칸</b>
            </p>
          ))}
          <p className="text-sm">체험용 숫자예요</p>
        </div>
        <svg viewBox="0 0 110 150" className="mx-auto h-48" aria-hidden stroke={N} strokeWidth={2.4}>
          <rect x={30} y={4} width={60} height={142} rx={10} fill="#E6ECF5" />
          <rect x={32} y={144 - tank * 11.5} width={56} height={tank * 11.5} rx={6} fill="#FFC93C" stroke="none" />
          {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M30 ${144 - (i + 1) * 11.5} h${(i + 1) % 5 ? 14 : 28}`} strokeWidth={(i + 1) % 5 ? 1.6 : 2.6} />)}
          {[5, 10].map((v) => <text key={v} x={24} y={148.5 - v * 11.5} textAnchor="end" fontSize={13} fontWeight={700} fill={N} stroke="none">{v}</text>)}
          <rect x={30} y={4} width={60} height={142} rx={10} fill="none" />
        </svg>
      </div>
      <div className="grid grid-cols-[1.4fr_1fr] gap-3">
        <Hold label="누르는 동안 연료 넣기" className="!py-5 text-lg" onHold={setOn}>꾹 눌러 넣기</Hold>
        <Btn tone="primary" disabled={tank < 1 || on} onClick={() => onDone(tank - need)}>다 넣었어요</Btn>
      </div>
    </Board>
  );
}

function Plane() {
  return (
    <svg viewBox="0 0 400 200" className="block w-full" aria-hidden stroke={N} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round">
      <rect y={176} width={400} height={24} fill="#B6BFCE" stroke="none" />
      <path d="M84 146 V174 M226 146 V172" strokeWidth={5} />
      <circle cx={84} cy={178} r={9} fill="#4A5270" />
      <circle cx={219} cy={176} r={11} fill="#4A5270" />
      <circle cx={237} cy={176} r={11} fill="#4A5270" />
      <path d="M318 84 L352 18 H384 L374 92 Z" fill="#5CC8F2" />
      <path d="M22 118 Q30 74 92 72 H320 L388 84 Q378 118 300 148 H70 Q24 146 22 118 Z" fill="#fff" />
      <path d="M24 124 Q180 130 366 106 Q338 134 300 148 H70 Q30 146 24 124 Z" fill="#5CC8F2" />
      <path d="M46 92 Q54 78 74 77 V93 Z" fill="#3D5A80" />
      {Array.from({ length: 13 }, (_, i) => <rect key={i} x={98 + i * 17} y={90} width={8} height={11} rx={3} fill="#8FD3F4" strokeWidth={1.6} />)}
      <path d="M336 96 L392 88 L398 96 L350 108 Z" fill="#E6ECF5" />
      <path d="M160 142 h44 q14 9 0 22 h-44 q-8 -11 0 -22 z" fill="#E6ECF5" />
      <path d="M160 120 L258 98 L270 104 L236 132 Q196 142 160 132 Z" fill="#E6ECF5" />
    </svg>
  );
}
