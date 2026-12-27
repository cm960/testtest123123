import { useState } from "react";
import { Btn, Callout, Panel } from "../ui";
import type { StageProps } from "../types";
import { grounds, seaDay, species, type Catch } from "./model";

const spots = [
  { label: "왼쪽 해초", x: 18, y: 36 }, { label: "가운데 돌틈", x: 48, y: 31 }, { label: "오른쪽 바위", x: 81, y: 39 },
  { label: "낮은 바위", x: 22, y: 73 }, { label: "모래 바닥", x: 51, y: 67 }, { label: "오른쪽 해초", x: 82, y: 77 },
] as const;
const maxSearch = 4;
const tools = ["빗창", "장갑", "집게"] as const;

function ReefArt({ murk }: { murk: number }) {
  return (
    <svg viewBox="0 0 720 330" className="absolute inset-0 size-full" aria-hidden="true" preserveAspectRatio="none">
      <defs><linearGradient id="haenyeo-depth" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#418B8B" /><stop offset="1" stopColor="#092E40" /></linearGradient></defs>
      <rect width="720" height="330" fill="url(#haenyeo-depth)" />
      <path d="M64 0H106L194 265H137ZM250 0H284L333 245H282ZM445 0H486L455 229H403Z" fill="#A9F1DE" opacity=".19" />
      <path d="M0 213L87 159L130 181L200 111L258 166L350 138L413 161L507 108L552 152L614 157L720 129V330H0Z" fill="#246368" />
      <path d="M0 260L101 209L175 240L232 216L350 257L426 210L538 255L646 201L720 229V330H0Z" fill="#153D4A" />
      <path d="M0 303C142 296 213 280 275 291S469 278 580 297S672 283 720 287V330H0Z" fill="#426865" />
      {[36, 135, 275, 535, 672].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 2 ? 273 : 295})`} fill="none" stroke={i % 2 ? "#7BA888" : "#3F8971"} strokeWidth="5" strokeLinecap="round">
          <path d="M0 0Q-20-36-8-73M1-1Q25-25 18-68M0-1Q-4-22 0-46" />
          <path d="M-9-38Q-31-42-27-57M16-33Q44-44 39-57" />
        </g>
      ))}
      <rect width="720" height="330" fill="#779B8D" opacity={murk} />
    </svg>
  );
}

export function Explore({ change, note, done, mem }: StageProps) {
  const day = seaDay(mem);
  const [checked, setChecked] = useState<number[]>([]);
  const [last, setLast] = useState<number | null>(null);
  const found = checked.flatMap((i) => day.reef[i] ? [day.reef[i]] : []);
  const clarity = day.clarity[day.ground];
  const glimpse = last === null ? null : day.reef[last];
  return (
    <Panel className="sea-work space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-lg font-bold">{grounds[day.ground].name} 물밑</h3><span className="text-sm font-semibold tabular-nums">살펴볼 곳 {maxSearch - checked.length} / {maxSearch}</span>
      </div>
      <div className="sea-map relative isolate h-64 sm:h-80">
        <ReefArt murk={clarity > 70 ? 0 : clarity > 50 ? 0.12 : 0.26} />
        {spots.map((spot, i) => {
          const seen = checked.includes(i);
          const item = day.reef[i];
          const clue = clarity > 70 && !!item;
          return (
            <button key={spot.label} type="button" className="sea-spot" aria-label={`${spot.label}${seen ? item ? `, ${species[item].label} 발견` : ", 빈 곳" : clue ? ", 단서가 보여요" : ""}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }} aria-disabled={checked.length >= maxSearch && !seen} onClick={() => {
                if (seen) setLast(i);
                else if (checked.length < maxSearch) {
                  setChecked((s) => [...s, i]);
                  setLast(i);
                }
              }}>
              <span aria-hidden="true">{seen ? item ? species[item].icon : "–" : clue ? "✦" : "·"}</span>
              <span>{spot.label}</span>
            </button>
          );
        })}
      </div>
      <p role="status" className="min-h-12 leading-relaxed">
        {last === null ? "살펴볼 곳을 골라요. 물이 맑으면 반짝이는 단서가 보여요." : glimpse ? `발견: ${species[glimpse].label}. ${species[glimpse].hint}` : "여기에는 해산물이 없어요."}
      </p>
      <p className="text-sm text-[#34586A]">찾은 해산물: {found.length ? found.map((item) => species[item].label).join(", ") : "아직 없어요"}</p>
      <Btn type="button" tone="primary" disabled={!checked.length} onClick={() => {
        day.found = found;
        change({ perf: found.length >= 2 ? 5 : 0, hp: -checked.length * 2 });
        note("hard", "바위에 숨은 해산물은 놓치기 쉬워요.");
        done();
      }}>탐색 마치기</Btn>
    </Panel>
  );
}

export function Harvest({ change, note, done, mem }: StageProps) {
  const day = seaDay(mem);
  const [bag, setBag] = useState<Catch[]>([]);
  const [index, setIndex] = useState(0);
  const [tool, setTool] = useState<(typeof tools)[number] | null>(null);
  const [message, setMessage] = useState("");
  const [mistakes, setMistakes] = useState(0);
  const item = day.found[index];
  const speciesInfo = item && species[item];
  const take = () => {
    if (!speciesInfo || !tool) return;
    if (tool !== speciesInfo.tool) {
      setMessage(`${speciesInfo.label}에 맞지 않는 도구예요. 다른 도구를 골라 보세요.`);
      setMistakes((n) => n + 1);
      setTool(null);
      return;
    }
    setBag((items) => [...items, item]);
    setIndex((i) => i + 1);
    setTool(null);
    setMessage(`${speciesInfo.label} 1개를 망사리에 담았어요.`);
  };
  return (
    <Panel className="sea-work space-y-4">
      <div className="rounded-2xl bg-[#D6EFE9] p-4">
        <h3 className="text-lg font-bold">망사리 <span className="tabular-nums">{bag.length}개</span></h3>
        <p className="mt-1 text-sm">{bag.length ? bag.map((s) => species[s].label).join(", ") : "아직 비어 있어요."}</p>
      </div>
      {speciesInfo ? (
        <div className="space-y-3">
          <p className="font-bold"><span aria-hidden="true" className="mr-2">{speciesInfo.icon}</span>{speciesInfo.label}</p>
          <p className="text-sm text-[#34586A]">도구 표: 전복은 빗창, 성게는 집게, 소라와 해삼은 장갑으로 골라요. 게임 속 도구 분류예요.</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="채취 도구">
            {tools.map((t) => <Btn key={t} type="button" aria-pressed={tool === t} tone={tool === t ? "on" : "plain"} onClick={() => setTool(t)}>{t}</Btn>)}
          </div>
          <div className="flex flex-wrap gap-3">
            <Btn type="button" disabled={!tool} onClick={take}>채취해 망사리에 담기</Btn>
            <Btn type="button" onClick={() => {
              setIndex((i) => i + 1);
              setTool(null);
              setMessage(`${speciesInfo.label}은 바다에 남겨뒀어요.`);
            }}>그대로 두기</Btn>
          </div>
        </div>
      ) : <p>{day.found.length ? "찾아낸 해산물은 모두 살폈어요." : "찾은 해산물이 없어요. 빈 망사리로 돌아가도 괜찮아요."}</p>}
      {message && <p role="status" className="text-sm font-semibold">{message}</p>}
      <Btn type="button" tone="primary" onClick={() => {
        day.bag = bag;
        change({ perf: mistakes ? -Math.min(5, mistakes * 2) : bag.length ? 5 : 0, hp: -bag.length * 2, stress: mistakes ? Math.min(6, mistakes * 2) : 0 });
        if (mistakes) note("bad", "채취에 맞지 않는 도구를 골라 시간을 썼어요.");
        else if (bag.length) note("good", "해산물에 맞는 도구를 골라 망사리에 담았어요.");
        done();
      }}>채취 마치기</Btn>
    </Panel>
  );
}

export function Surface({ change, note, done }: StageProps) {
  const [up, setUp] = useState(false);
  const [rested, setRested] = useState(false);
  const [buddy, setBuddy] = useState(false);
  return (
    <Panel className="sea-work space-y-4">
      <div className="sea-surface flex min-h-36 items-center justify-center" role="status">
        {up ? <span className="sea-float" aria-hidden="true" /> : <span className="rounded-full bg-[#103C4C] px-4 py-2 text-white">수면 바로 아래</span>}
        {up && <span className="sr-only">테왁이 있는 수면으로 올라왔어요.</span>}
      </div>
      {!up ? <Btn type="button" tone="primary" onClick={() => setUp(true)}>수면으로 올라오기</Btn> : (
        <>
          <div className="flex flex-wrap gap-3">
            <Btn type="button" disabled={rested} onClick={() => setRested(true)}>{rested ? "숨을 골랐어요" : "숨 고르기"}</Btn>
            <Btn type="button" disabled={buddy} onClick={() => setBuddy(true)}>{buddy ? "동료와 주변을 살폈어요" : "동료와 주변 살피기"}</Btn>
          </div>
          {buddy && <div role="status"><Callout tone="good">동료도 수면 위에 있어요. 서로 신호를 주고받았어요.</Callout></div>}
          <Btn type="button" tone="primary" disabled={!rested || !buddy} onClick={() => {
            change({ perf: 9, hp: 8, stress: -7 });
            note("good", "제때 올라와 동료와 주변을 살폈어요.");
            done();
          }}>수면 점검 마치기</Btn>
        </>
      )}
    </Panel>
  );
}
