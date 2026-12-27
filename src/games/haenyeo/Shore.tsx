import { useState } from "react";
import { Btn, Callout, Panel } from "../ui";
import type { StageProps } from "../types";
import { createSeaDay, grounds, seaDay } from "./model";
import "./sea.css";

const equipment = [
  ["잠수복", "차가운 물에 대비", true],
  ["물안경", "물속 시야 확보", true],
  ["테왁", "수면에 띄우는 도구", true],
  ["망사리", "채취물 담는 그물", true],
  ["채취 도구 주머니", "빗창·집게·장갑", true],
  ["장바구니", "육상에서 물건 운반", false],
] as const;

export function Equipment({ change, note, done, mem }: StageProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const check = () => {
    mem.haenyeo = createSeaDay();
    const missed = equipment.filter(([label, , needed]) => needed && !selected.includes(label)).map(([label]) => label);
    const extra = selected.includes("장바구니");
    if (missed.length || extra) {
      const detail = [missed.length ? `빠진 장비: ${missed.join(", ")}. 동료와 함께 다시 챙겼어요.` : "", extra ? "장바구니는 육상에 두었어요." : ""].filter(Boolean).join(" ");
      change({ perf: -4, stress: 4 });
      note("bad", `출발하기 전에 장비를 다시 챙겼어요. ${detail}`);
      setMessage(detail);
    } else {
      change({ perf: 7 });
      note("good", "물질 장비를 빠짐없이 챙겼어요.");
      done();
    }
  };
  return (
    <Panel className="sea-work space-y-4">
      <h3 className="text-lg font-bold">장비 선반</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="group" aria-label="챙길 장비">
        {equipment.map(([label, use]) => (
          <Btn key={label} type="button" tone={selected.includes(label) ? "on" : "plain"} aria-pressed={selected.includes(label)} disabled={!!message}
            className="flex min-w-0 flex-col items-start gap-1 text-left" onClick={() => setSelected((s) => s.includes(label) ? s.filter((v) => v !== label) : [...s, label])}>
            <span>{label}</span><span className="text-xs font-medium">{use}</span>
          </Btn>
        ))}
      </div>
      {message && <div role="status"><Callout title="장비를 다시 점검했어요">{message}</Callout></div>}
      <Btn type="button" tone="primary" onClick={message ? done : check}>{message ? "장비 챙기기 마치기" : "장비 점검하기"}</Btn>
    </Panel>
  );
}

export function SeaCheck({ change, note, done, mem }: StageProps) {
  const day = seaDay(mem);
  const c = day.conditions;
  const [decision, setDecision] = useState<boolean | null>(null);
  const ready = c.open && decision === true;
  const risky = !c.open && decision === true;
  return (
    <Panel className="sea-work space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-lg font-bold">아침 관측표</h3><span className="text-sm text-[#34586A]">게임 속 예시</span>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[["날씨", c.weather], ["파도", c.waves], ["조류", c.current], ["수온", c.temperature]].map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-xl bg-[#E0F2ED] px-3 py-2"><dt className="text-sm text-[#34586A]">{label}</dt><dd className="font-bold">{value}</dd></div>
        ))}
      </dl>
      {decision === null ? (
        <div className="flex flex-wrap gap-3">
          <Btn type="button" onClick={() => setDecision(true)}>동료와 출항하기</Btn>
          <Btn type="button" onClick={() => setDecision(false)}>오늘 물질 미루기</Btn>
        </div>
      ) : (
        <>
          <div role="status"><Callout tone={risky ? "bad" : "good"} title={ready ? "동료와 출발해요" : "오늘은 물에 들어가지 않아요"}>
            {ready ? "함께 관측표를 확인했어요." : risky ? "파도와 조류가 거칠어 동료가 출발을 멈췄어요." : "해안에 남아 장비를 정리해요."}
          </Callout></div>
          <Btn type="button" tone="primary" onClick={() => {
            day.postponed = !ready;
            change({ perf: risky ? -9 : !c.open ? 17 : 6, stress: risky ? 9 : -2 });
            note(risky ? "bad" : "good", ready ? "동료와 바다 상태를 확인했어요." : risky ? "거친 바다에 나서려다 멈췄어요." : "안전을 먼저 생각해 물질을 미뤘어요.");
            if (!ready) note("hard", "물질을 못 한 날에는 수확도 없어요.");
            done();
          }}>바다 판단 마치기</Btn>
        </>
      )}
    </Panel>
  );
}

export function GroundMap({ change, note, done, mem }: StageProps) {
  const day = seaDay(mem);
  const [selected, setSelected] = useState<number | null>(null);
  const [arrived, setArrived] = useState(false);
  const best = day.clarity.indexOf(Math.max(...day.clarity));
  const moving = selected !== null ? grounds[selected] : null;
  const score = (i: number) => day.clarity[i];
  return (
    <Panel className="sea-work space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-lg font-bold">물빛마을 어장 지도</h3><span className="text-sm text-[#34586A]">수질 비교: 물 맑기 / 100</span>
      </div>
      <div className="sea-map relative isolate h-44 sm:h-56">
        <svg className="absolute inset-0 size-full" aria-hidden="true" viewBox="0 0 720 250" preserveAspectRatio="none">
          <rect width="720" height="250" fill="#B8E5DE" />
          <path d="M0 96Q79 47 141 93T276 129T421 113T558 67T720 109M0 138Q65 89 158 127T271 172T436 158T552 110T720 154M0 194Q83 136 169 170T292 216T443 209T576 157T720 190" fill="none" stroke="#78BEB4" strokeWidth="2" />
          <path d="M0 0H720V29L671 46L602 42L555 68L500 53L462 78L406 53L363 64L326 43L260 67L224 48L164 71L96 60L47 83L0 73Z" fill="#EDF0CF" stroke="#34586A" strokeWidth="2" />
          <path d="M52 3L63 41L119 43L139 26L195 27L215 40L257 27M436 5L447 26L510 30L581 21L634 26L678 11" stroke="#BFC69C" fill="none" strokeWidth="3" />
          {moving && <path d={`M${moving.x * 7.2} 55V${moving.y * 2.5}`} stroke="#175A61" strokeWidth="3" strokeDasharray="5 6" fill="none" />}
        </svg>
        {grounds.map((g, i) => (
          <button key={g.name} type="button" disabled={arrived} aria-pressed={i === selected} aria-label={`${g.name}, 물 맑기 ${score(i)}점`} className="sea-pin" style={{ left: `${g.x}%`, top: `${g.y}%` }} onClick={() => setSelected(i)}>
            <span>{g.name}</span><strong className="tabular-nums">{score(i)}<span className="sr-only">점</span></strong>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-sm leading-relaxed text-[#34586A]">{moving ? `${moving.name}: ${moving.terrain}. 물 맑기 ${score(selected!)}점.` : "예시 어장 3곳의 물 맑기를 비교해 보세요."}</p>
      {arrived && <div role="status"><Callout tone={selected === best ? "good" : "info"} title={`${moving?.name}에 도착했어요`}>
        {selected === best ? "오늘 물이 가장 맑아 바닥의 단서가 잘 보여요." : `오늘은 ${grounds[best].name}의 물이 더 맑아요.`}
      </Callout></div>}
      <Btn type="button" tone="primary" disabled={selected === null} onClick={() => {
        if (selected === null) return;
        if (arrived) {
          day.ground = selected;
          const good = selected === best;
          change({ perf: good ? 9 : -4, hp: good ? -2 : -5 });
          note(good ? "good" : "bad", good ? `가장 물이 맑은 ${grounds[selected].name}에 갔어요.` : `${grounds[best].name}의 더 맑은 물을 놓쳤어요.`);
          done();
        } else setArrived(true);
      }}>{arrived ? "어장 이동 마치기" : "선택한 어장으로 이동"}</Btn>
    </Panel>
  );
}
