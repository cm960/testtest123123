import { useEffect, useMemo, useRef, useState } from "react";
import { Btn } from "../ui";
import { useFrame } from "./Parts";
import { Scene, STEP, type Frame, type Painter } from "./Scene";

/** to: 이 장면이 끝나는 재생 시각(초) */
const scenes: { to: number; text: string; focus?: "chart" | "store" }[] = [
  { to: 4.5, text: "파란 선은 손님이 주문한 컵이에요. 회색 칸에서 앞으로 들어올 주문을 미리 볼 수 있어요.", focus: "chart" },
  { to: 9.5, text: "주황 점은 공장이 지금 만드는 컵이에요. 아래 공장 속도를 움직이면 조금 뒤에 따라와요.", focus: "chart" },
  { to: 13, text: "창고 막대가 초록 칸에 있으면 알맞아요. 왼쪽은 컵이 모자라고, 오른쪽은 넘쳐요.", focus: "store" },
  { to: 19.5, text: "파란 선이 곧 올라가요. 올라가기 조금 전에 속도를 올려요." },
  { to: 26, text: "파란 선이 곧 내려가요. 이번에는 미리 속도를 낮춰요." },
  { to: 31.5, text: "예상에 없던 주문이 몰렸어요. 속도를 그대로 두면 창고가 비어요.", focus: "store" },
  { to: 38, text: "속도를 새 주문에 맞춰 올리고, 급할 때는 비상금으로 창고를 바로 채워요." },
];
const END = 38;
const SURPRISE = 26.5;

const ease = (x: number) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};
/** [시작, 끝, 도착값]을 차례로 따라간다 */
const track = (from: number, moves: [number, number, number][]) => (t: number) => moves.reduce((v, [a, b, to]) => v + (to - v) * ease((t - a) / (b - a)), from);
const base = track(50, [[0.8, 2.8, 68], [6.5, 8.5, 40], [14.5, 17, 76], [21, 23.5, 28]]);
const surprise = track(0, [[SURPRISE, SURPRISE + 1.5, 32]]);
const pulls: [number, number, number][] = [[0.4, 1.6, 69], [5.4, 6.8, 44], [13.6, 15, 77], [20, 21.4, 27], [31.7, 32.5, 62]];
const lever = track(50, pulls);
const HELP = 33.8;

/** 게임과 같은 규칙으로 미리 계산해 두고 재생한다. 그래서 앞뒤로 옮겨도 화면이 맞는다. */
function film() {
  const dt = 1 / 50;
  const frames: Frame[] = [];
  const hist: number[] = [];
  let make = 50;
  let stock = 50;
  for (let i = 0; i <= END / dt; i++) {
    const t = i * dt;
    if (i % Math.round(STEP / dt) === 0) hist.push(make);
    frames.push({ t, make, stock });
    make += (lever(t) - make) * (dt / 1.5);
    stock = Math.max(0, Math.min(100, stock + (make - base(t) - surprise(t)) * dt * 0.62));
    if (Math.abs(t - HELP) < dt / 2) stock = 50;
  }
  return { frames, hist, at: (t: number) => frames[Math.min(frames.length - 1, Math.max(0, Math.round(t / dt)))] };
}

export default function Demo({ onClose, onStart }: { onClose: () => void; onStart: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const view = useRef<Painter>(null);
  const bar = useRef<HTMLInputElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const tape = useMemo(film, []);
  const v = useRef(0);
  const [on, setOn] = useState(true);
  const [k, setK] = useState(0);
  const [late, setLate] = useState(false);
  const [tap, setTap] = useState<"" | "drag" | "help">("");
  const over = k === scenes.length;

  const show = (time: number) => {
    v.current = Math.min(END, time);
    const t = v.current;
    view.current?.paint(tape.at(t), tape.hist);
    if (bar.current) {
      bar.current.value = String(v.current);
      bar.current.setAttribute("aria-valuetext", `${Math.round(v.current)}초`);
    }
    hand.current?.style.setProperty("--v", String(lever(t) / 100));
    setLate(t >= SURPRISE);
    setTap(t > HELP - 1 && t < HELP + 0.35 ? "help" : pulls.some(([a, b]) => t >= a - 0.4 && t < b + 0.4) ? "drag" : "");
    const i = scenes.findIndex((s) => v.current < s.to);
    setK(i < 0 ? scenes.length : i);
    if (v.current >= END) setOn(false);
  };
  useEffect(() => {
    box.current?.showModal();
    show(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame(on, (dt) => show(v.current + dt));

  const scene = scenes[Math.min(k, scenes.length - 1)];
  return (
    <dialog
      ref={box}
      aria-labelledby="demo-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="ceo-demo m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto rounded-3xl border-2 border-[#1B2559] bg-[#DCEBFF] px-3 pb-3 pt-1 text-[#1B2559] shadow-[4px_4px_0_#1B2559] sm:p-5"
      style={{ wordBreak: "keep-all" }}
    >
      <div className="flex items-center justify-between">
        <h3 id="demo-title" className="text-lg font-bold">공장 돌리는 방법</h3>
        <button type="button" onClick={onClose} className="min-h-11 rounded-xl px-3 font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-[#3A7BFF]">닫기</button>
      </div>
      <p data-scene={k} className="mb-2 flex min-h-18 items-center rounded-2xl bg-[#1B2559] px-4 py-2 font-semibold leading-relaxed text-white sm:min-h-16">{over ? "이제 직접 해 볼 차례예요. 여섯 달 동안 창고를 초록 칸에 지켜 주세요." : scene.text}</p>
      <Scene ref={view} want={(t) => base(t) + (late ? surprise(t) : 0)} version={late ? 1 : 0} limit={END} focus={over ? undefined : scene.focus} news={late ? { text: "학교 단체 주문이 몰려요", up: true } : undefined} />
      <div ref={hand} className="relative mt-2 rounded-3xl border-2 border-[#1B2559] bg-white px-4 pb-2 pt-2" aria-hidden>
        <div className="flex items-center justify-between text-sm font-semibold">
          <b className="text-base">공장 속도</b>
          <span className={`relative rounded-xl border-2 border-[#1B2559] px-3 py-1 transition-transform ${tap === "help" ? "scale-95 bg-[#FFC93C]" : "bg-white"}`}>
            비상금 쓰기
            {tap === "help" && <Finger className="left-1/2 top-5" />}
          </span>
        </div>
        <div className="relative mt-3 h-2 rounded-full bg-[#C5CDDC]">
          <span className="absolute inset-y-0 left-0 rounded-full bg-[#F08A24]" style={{ width: "calc(var(--v) * 100%)" }} />
          <span className={`absolute -top-2 size-6 -translate-x-1/2 rounded-full border-2 border-[#1B2559] bg-[#F08A24] ${tap === "drag" ? "outline-4 outline-[#FFC93C]" : ""}`} style={{ left: "calc(var(--v) * 100%)" }}>
            {tap === "drag" && <Finger className="left-1.5 top-2.5" />}
          </span>
        </div>
        <div className="mt-2.5 flex justify-between text-xs font-semibold">
          <span>느리게</span>
          <span>빠르게</span>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <Btn data-act="play" className="w-24 shrink-0 !px-2 !py-2" onClick={() => (over ? (show(0), setOn(true)) : setOn(!on))}>
          {over ? "다시 보기" : on ? "잠깐 멈춤" : "재생"}
        </Btn>
        <input ref={bar} type="range" aria-label="영상 위치" min={0} max={END} step={0.1} defaultValue={0} onChange={(e) => show(+e.target.value)} className="h-11 min-w-0 flex-1 cursor-pointer accent-[#3A7BFF]" />
        <Btn tone="primary" className="shrink-0 !px-3 !py-2" onClick={onStart}>직접 하기</Btn>
      </div>
    </dialog>
  );
}

function Finger({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 30 36" className={`pointer-events-none absolute z-10 w-8 ${className}`} stroke="#1B2559" strokeWidth={2} strokeLinejoin="round">
      <path d="M9 3 q3 -2.6 5.4 0 V15 l10 2.4 q3 1 2.6 4 L25 34 H12 L3 22 q-1.4 -2.6 1 -3.4 q2.4 -.6 5 2.4 Z" fill="#fff" />
    </svg>
  );
}
