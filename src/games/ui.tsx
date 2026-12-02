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

/** 작은 막대 게이지 */
export function Meter({ label, value, color, warn }: { label: string; value: number; color: string; warn?: boolean }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="truncate font-semibold">{label}</span>
        <span className={`tabular-nums ${warn ? "font-bold text-[#E0412E]" : "text-[#1B2559]/70"}`}>{Math.round(value)}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
        <div className="h-full transition-[width] duration-500" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}
