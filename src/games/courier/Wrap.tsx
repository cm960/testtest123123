import { useMemo, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { WEATHER, dayOf, hhmm, type Weather } from "./data";
import { Guide } from "./Guide";

const EXTRA: Record<Weather, string> = {
  sunny: "⛽ 내일 쓸 기름 넣기",
  rain: "🛍️ 비닐 포장 보충",
  heat: "💧 얼음물 채워 두기",
  snow: "🧂 모래주머니·체인 확인",
  holiday: "📦 내일 물량 미리 보기",
};

export default function Wrap({ change, note, done, mem }: StageProps) {
  const delivered = (mem.delivered as number) ?? 0;
  const undelivered = (mem.undelivered as number) ?? 0;
  const stairs = (mem.stairs as number) ?? 0;
  const kmNum = (mem.routeKm as number) ?? 0;
  const endMin = mem.endMin as number | undefined;
  const day = useMemo(() => dayOf(mem), [mem]);
  const CHECKS = useMemo(() => ["📋 완료 기록 확인", "🧹 차량 정리", EXTRA[day.weather]], [day]);

  const [pick, setPick] = useState<"good" | "bad" | null>(undelivered > 0 ? null : "good");
  const [checked, setChecked] = useState<boolean[]>(CHECKS.map(() => false));
  const allChecked = checked.every(Boolean);

  const choose = (k: "good" | "bad") => {
    setPick(k);
    note("hard", "배송 못 한 상자를 끝까지 책임져야 했어요.");
    if (k === "good") {
      change({ perf: 5, hp: -2 });
      note("good", "미배송 상자를 고객에게 알리고 규정대로 처리했어요.");
    } else {
      change({ perf: -10, stress: 6 });
      note("bad", "미배송 상자를 연락 없이 차에 두었어요.");
    }
  };

  const check = (k: number) => {
    if (checked[k]) return;
    change({ hp: -2 });
    const n = [...checked];
    n[k] = true;
    setChecked(n);
  };

  const tiles = [
    ["배송 완료", `${delivered}상자`],
    ["다시 갈 상자", `${undelivered}개`],
    ["오른 계단", `${stairs}층`],
    ["이동 거리", `${kmNum}km`],
  ];

  return (
    <div className="flex flex-col gap-4">
      <Guide goal="못 간 집은 알리고, 기록 확인하고 퇴근" day={day} />
      <div className="grid grid-cols-2 gap-3">
        {tiles.map(([l, v]) => (
          <Panel key={l} className="!p-3 text-center">
            <p className="text-xs font-semibold text-[#1B2559]/70">{l}</p>
            <p className="font-display text-3xl">{v}</p>
          </Panel>
        ))}
      </div>
      {endMin !== undefined && <p className="text-sm text-[#1B2559]/70">마지막 배송 {hhmm(endMin)}</p>}

      {undelivered > 0 && (
        <>
          <Callout title={`다시 가야 할 상자 ${undelivered}개`}>어떻게 할까요?</Callout>
          <div className="grid gap-3">
            <Btn tone={pick === "good" ? "on" : "plain"} disabled={pick !== null} onClick={() => choose("good")} className={`text-left ${pick === "bad" ? "opacity-40" : ""}`}>
              📱 내일 배송 문자 보내고 '미배송' 처리
            </Btn>
            <Btn tone={pick === "bad" ? "on" : "plain"} disabled={pick !== null} onClick={() => choose("bad")} className={`text-left ${pick === "good" ? "opacity-40" : ""}`}>
              🚚 연락 없이 차에 두기
            </Btn>
          </div>
          {pick === "good" && <Result tone="good">고객이 내일 기다릴 수 있어요.</Result>}
          {pick === "bad" && <Result tone="bad">고객이 밤에 "상자 어디 있어요?" 전화를 했어요.</Result>}
        </>
      )}

      {pick && (
        <>
          <p className="text-sm font-semibold">퇴근 전에 눌러요</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CHECKS.map((c, k) => (
              <Btn key={c} tone={checked[k] ? "on" : "plain"} onClick={() => check(k)} aria-pressed={checked[k]}>
                {checked[k] ? "✅ " : ""}
                {c}
              </Btn>
            ))}
          </div>
        </>
      )}

      {allChecked && (
        <>
          <Result tone="good" title="오늘 하루 끝!" emoji="🌙">
            {WEATHER[day.weather].emoji} {WEATHER[day.weather].name}인 날, 상자 {delivered}개를 전달하고 {kmNum}km를 달렸어요.
          </Result>
          <Btn tone="primary" onClick={done} className="self-end">
            퇴근하기
          </Btn>
        </>
      )}
    </div>
  );
}
