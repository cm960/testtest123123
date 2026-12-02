import type { ButtonHTMLAttributes, ReactNode } from "react";

/** 공통 모양. 하늘색 바탕 위 흰 판, 남색 테두리와 딱딱한 그림자. */
export const ink = "#1B2559";
export const blue = "#3A7BFF";

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl border-2 border-[#1B2559] bg-white p-4 shadow-[4px_4px_0_#1B2559] sm:p-5 ${className}`}>
      {children}
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "plain" | "on" };

/** primary=파란 주요 버튼, plain=흰 선택지, on=선택된 선택지 */
export function Btn({ tone = "plain", className = "", ...rest }: BtnProps) {
  const look =
    tone === "primary"
      ? "bg-[#3A7BFF] text-white"
      : tone === "on"
        ? "bg-[#1B2559] text-white"
        : "bg-white text-[#1B2559]";
  return (
    <button
      {...rest}
      className={`rounded-2xl border-2 border-[#1B2559] px-4 py-3 font-semibold shadow-[3px_3px_0_#1B2559] transition-transform active:translate-y-0.5 active:shadow-[1px_1px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none ${look} ${className}`}
    />
  );
}

/** 결과·설명 상자. good=초록, bad=빨강, info=노랑 */
export function Callout({ tone = "info", title, children }: { tone?: "good" | "bad" | "info"; title?: string; children: ReactNode }) {
  const c =
    tone === "good" ? "border-[#1E8E55] bg-[#E3F7EC]" : tone === "bad" ? "border-[#E0412E] bg-[#FFE9E5]" : "border-[#C99A00] bg-[#FFF6D6]";
  return (
    <div className={`rounded-2xl border-2 p-4 leading-relaxed ${c}`}>
      {title && <p className="mb-1 font-bold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

/** 게이지. 숫자가 크고, 상태에 따라 초록/노랑/빨강으로 바뀐다. bad=값이 클수록 나쁨(스트레스) */
export function Meter({ label, value, bad, color }: { label: string; value: number; bad?: boolean; color?: string }) {
  const v = Math.round(value);
  const level = bad ? (v > 70 ? "bad" : v > 40 ? "mid" : "good") : v < 30 ? "bad" : v < 60 ? "mid" : "good";
  const c = color ?? (level === "good" ? "#1E8E55" : level === "mid" ? "#E09B00" : "#E0412E");
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline justify-between gap-1">
        <span className="truncate text-sm font-semibold">{label}</span>
        <span key={v} className="num-pop font-display text-2xl leading-none tabular-nums" style={{ color: c }}>
          {v}
        </span>
      </div>
      <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
        <div className="h-full transition-[width,background-color] duration-500" style={{ width: `${value}%`, background: c }} />
      </div>
    </div>
  );
}

/** 점수 변화 타일. 초록=좋아짐, 빨강=나빠짐 */
export function Delta({ label, value, goodWhenUp = true }: { label: string; value: number; goodWhenUp?: boolean }) {
  if (!value) return null;
  const good = goodWhenUp ? value > 0 : value < 0;
  return (
    <div className={`result-in flex flex-col items-center rounded-2xl border-2 border-[#1B2559] px-3 py-2 ${good ? "bg-[#1E8E55] text-white" : "bg-[#E0412E] text-white"}`}>
      <span className="text-xs font-semibold opacity-90">{label}</span>
      <span className="font-display text-3xl leading-none tabular-nums">
        {value > 0 ? "+" : ""}
        {value}
      </span>
    </div>
  );
}

/** 큰 결과 배너. 잘했는지 못했는지 한눈에. */
export function Result({ tone, title, children, emoji }: { tone: "good" | "bad" | "info"; title?: string; emoji?: string; children?: ReactNode }) {
  const c =
    tone === "good"
      ? { bg: "bg-[#1E8E55] text-white", e: "🎉", t: "잘했어요!" }
      : tone === "bad"
        ? { bg: "bg-[#E0412E] text-white", e: "😮", t: "아쉬워요" }
        : { bg: "bg-[#FFC93C] text-[#1B2559]", e: "👀", t: "그럭저럭" };
  return (
    <div role="status" className={`result-in flex items-center gap-4 rounded-3xl border-2 border-[#1B2559] p-4 shadow-[4px_4px_0_#1B2559] ${c.bg}`}>
      <span className="bounce shrink-0 text-5xl" aria-hidden>
        {emoji ?? c.e}
      </span>
      <div className="min-w-0">
        <p className="font-display text-2xl leading-tight">{title ?? c.t}</p>
        {children && <div className="mt-1 leading-relaxed">{children}</div>}
      </div>
    </div>
  );
}

/** 지금 할 일. 단계 시작에 짧게. */
export function Todo({ items }: { items: string[] }) {
  return (
    <ol className="grid gap-2">
      {items.map((t, i) => (
        <li key={t} className="slide-in flex items-center gap-3 rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-3 shadow-[3px_3px_0_#1B2559]" style={{ animationDelay: `${i * 90}ms` }}>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#3A7BFF] font-display text-white">{i + 1}</span>
          <span className="font-semibold">{t}</span>
        </li>
      ))}
    </ol>
  );
}
