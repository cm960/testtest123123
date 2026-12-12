import { useEffect, useState } from "react";
import { Btn } from "../ui";
import "./fx.css";

/** 빨강·파랑이 번갈아 켜지는 경광등 띠 */
export function SirenBar({ className = "" }: { className?: string }) {
  return (
    <div className={`ff-siren ${className}`} aria-hidden>
      <span />
      <span />
    </div>
  );
}

/** 남은 시간 띠. 3초 아래면 빨갛게. */
export function Countdown({ left, total, label = "남은 시간" }: { left: number; total: number; label?: string }) {
  const urgent = left <= 3;
  const sec = Math.ceil(left);
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm font-semibold">
        <span>⏱️ {label}</span>
        <span key={sec} className={`ff-tick text-xl tabular-nums ${urgent ? "text-[#E0412E]" : ""}`}>
          {sec}초
        </span>
      </div>
      <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
        <div className="h-full transition-[width] duration-200 ease-linear" style={{ width: `${(left / total) * 100}%`, background: urgent ? "#E0412E" : "#3A7BFF" }} />
      </div>
    </div>
  );
}

/** 사이렌을 울리며 소방차가 달려가는 장면. 끝나면 onDone. */
export function TruckRun({ title, text, onDone }: { title: string; text: string; onDone: () => void }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 1900);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="flex flex-col gap-4">
      <div className="ff-flash rounded-2xl border-2 border-[#1B2559] px-4 py-3 text-center font-display text-2xl text-white shadow-[4px_4px_0_#1B2559]">
        🚨 {title}
      </div>
      <div className="overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-[#1B2559] shadow-[4px_4px_0_#1B2559]">
        <SirenBar className="m-3" />
        <div className="relative h-28 bg-[#2E3350]">
          <div className="absolute inset-x-0 bottom-0 h-12 bg-[#3F4466]">
            <div className="ff-road absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 opacity-70" />
          </div>
          <span className="ff-truck absolute bottom-7 left-0 text-7xl" aria-hidden>
            <span className="inline-block -scale-x-100">🚒</span>
          </span>
        </div>
      </div>
      <p className="text-center font-semibold break-keep">{text}</p>
      <Btn tone="primary" onClick={onDone} disabled={!ready} className="self-end">
        {ready ? "현장 도착!" : "달리는 중…"}
      </Btn>
    </div>
  );
}

/** 초읽기 훅. running일 때 total초에서 0까지 내려가고 0이 되면 onOut을 한 번 부른다. */
export function useCountdown(total: number, running: boolean, onOut: () => void, resetKey: unknown) {
  const [left, setLeft] = useState(total);
  useEffect(() => {
    setLeft(total);
    if (!running) return;
    const start = Date.now();
    let fired = false;
    const t = window.setInterval(() => {
      const l = Math.max(0, total - (Date.now() - start) / 1000);
      setLeft(l);
      if (l <= 0 && !fired) {
        fired = true;
        window.clearInterval(t);
        onOut();
      }
    }, 100);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, resetKey, total]);
  return left;
}
