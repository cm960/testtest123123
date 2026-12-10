import { useMemo, useState } from "react";
import type { Stats } from "../types";
import { shuffle } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import type { Weather } from "./data";

/**
 * 비·눈 오는 날에만 나오는 운전 구간.
 * 1) 제한속도 표지판을 보고 오늘 날씨에 맞는 속도를 정한다(법정 감속).
 * 2) 그 날씨에서 실제로 겪는 상황 1장을 골라 처리한다.
 * 안전하게 가면 시간이 더 들고, 서두르면 사고·민원 확률이 생긴다.
 */

type Tone = "good" | "bad" | "info";
type Opt = { label: string; tone: Tone; mins: number; risk?: number; result: string; crash?: string; d: Partial<Stats>; log?: string };
type Scene = { title: string; text: string; real: string; opts: Opt[] };

const LIMIT = 50; // 주거지역 일반도로 제한속도

const RULE: Record<"rain" | "snow", { cut: number; why: string; road: string; min: number }> = {
  rain: { cut: 0.2, why: "비가 내려 노면이 젖어 있으면 제한속도의 20%를 줄여야 해요(도로교통법 시행규칙 제19조).", road: "젖은 도로", min: 25 },
  snow: { cut: 0.5, why: "노면이 얼어붙었거나 눈이 20mm 이상 쌓이면 제한속도의 50%를 줄여야 해요(도로교통법 시행규칙 제19조).", road: "눈 쌓인 도로", min: 15 },
};

const SCENES: Record<"rain" | "snow", Scene[]> = {
  rain: [
    {
      title: "버스 정류장 옆 큰 물웅덩이",
      text: "정류장에 우산 쓴 사람들이 줄 서 있고, 그 앞 차로에 물이 고여 있어요.",
      real: "물웅덩이를 그대로 지나면 보행자에게 물벼락이 튀어요. 민원이 들어오면 회사에서 연락이 와요. 속도를 줄이면 물이 거의 안 튀어요.",
      opts: [
        { label: "속도를 확 줄이고 천천히 지나기", tone: "good", mins: 2, result: "물이 거의 안 튀었어요. 사람들이 고개를 끄덕여요.", d: { perf: 2 } },
        { label: "옆 차로로 급하게 피하기", tone: "info", mins: 1, risk: 0.35, result: "옆 차로가 비어 있어서 무사히 피했어요.", crash: "옆 차로 차가 경적을 울리며 급제동! 하마터면 부딪힐 뻔했어요.", d: { stress: 5 } },
        { label: "그대로 지나가기", tone: "bad", mins: 0, result: "촤악! 줄 선 사람들이 물벼락을 맞았어요. 트럭 번호가 찍힌 민원이 회사로 들어왔어요.", d: { perf: -5, stress: 4 }, log: "빗길 물웅덩이를 그대로 지나 보행자에게 물을 튀겼어요." },
      ],
    },
    {
      title: "앞차와의 거리",
      text: "큰길에서 앞차를 따라가요. 비가 와서 차창에 물이 흐르고, 앞차 브레이크등이 자주 켜져요.",
      real: "젖은 도로에서는 제동거리가 마른 도로보다 훨씬 길어져요. 차간거리를 평소의 두 배로 벌리는 게 기본이에요.",
      opts: [
        { label: "차간거리를 평소 두 배로 벌리기", tone: "good", mins: 2, result: "앞차가 급정거했지만 여유 있게 멈췄어요.", d: {} },
        { label: "평소처럼 따라가기", tone: "info", mins: 0, risk: 0.3, result: "다행히 앞차가 급하게 서지 않았어요.", crash: "앞차가 급정거! 밟았는데 트럭이 쭉 밀려 범퍼를 살짝 박았어요. 사고 처리로 한참 섰어요.", d: { stress: 6 } },
        { label: "빨리 가려고 바짝 붙기", tone: "bad", mins: -1, risk: 0.6, result: "운이 좋았어요. 하지만 앞차 운전자가 계속 백미러를 봐요.", crash: "앞차가 서자 트럭이 미끄러지며 쾅! 뒷칸 상자가 쏟아지고 사고 처리에 시간이 다 갔어요.", d: { stress: 4 }, log: "빗길에 앞차에 바짝 붙어 운전했어요." },
      ],
    },
    {
      title: "낮인데 앞이 뿌옇게",
      text: "빗줄기가 굵어져 낮인데도 앞이 흐려요. 길가에 선 차들은 회색으로 보여요.",
      real: "비 오는 날 전조등은 내가 보려고 켜는 게 아니라 다른 차와 사람이 내 차를 보게 하려고 켜요. 비상등을 켠 채 달리면 차선을 바꿀 때 신호를 줄 수 없어요.",
      opts: [
        { label: "전조등 켜고 속도 조금 더 줄이기", tone: "good", mins: 1, result: "길 건너던 사람이 트럭을 먼저 보고 멈춰 섰어요.", d: {} },
        { label: "비상등 켜고 평소 속도로", tone: "info", mins: 0, risk: 0.25, result: "무사히 지나왔지만 뒤차가 내가 어디로 갈지 몰라 헤맸어요.", crash: "차선을 바꾸는데 뒤차가 비상등 때문에 방향을 못 읽고 바짝 붙어 경적! 식은땀이 났어요.", d: { stress: 3 } },
        { label: "낮이니까 그냥 가기", tone: "bad", mins: 0, risk: 0.45, result: "다행히 아무 일도 없었어요.", crash: "골목에서 나오던 오토바이가 트럭을 늦게 보고 미끄러졌어요. 다친 데는 없지만 한참 서서 수습했어요.", d: { stress: 5 }, log: "폭우 속에 전조등 없이 운전했어요." },
      ],
    },
  ],
  snow: [
    {
      title: "언덕 위 빌라로 올라가는 골목",
      text: "다음 집은 언덕 위예요. 골목에 눈이 쌓여 있고, 올라가던 승용차 한 대가 헛바퀴를 돌고 있어요.",
      real: "눈 쌓인 오르막에서 미끄러지면 뒤로 밀리면서 아래 차와 부딪혀요. 체인을 감거나, 큰길에 세우고 걸어 올라가는 게 기사들이 실제로 쓰는 방법이에요.",
      opts: [
        { label: "큰길에 세우고 상자 들고 걸어 올라가기", tone: "good", mins: 5, result: "숨은 차지만 무사히 올라갔어요.", d: { hp: -4 } },
        { label: "체인 감고 천천히 올라가기", tone: "good", mins: 7, result: "체인 감는 데 시간이 들었지만 든든하게 올라갔어요.", d: { hp: -2 } },
        { label: "속도 붙여서 한 번에 밀어붙이기", tone: "bad", mins: 0, risk: 0.6, result: "아슬아슬하게 올라갔어요. 손에 땀이 찼어요.", crash: "중간에서 바퀴가 헛돌더니 트럭이 뒤로 주르륵! 담벼락에 긁히고 견인차를 기다렸어요.", d: { stress: 8 }, log: "눈 쌓인 오르막을 무리하게 올라가려 했어요." },
      ],
    },
    {
      title: "그늘진 다리 위",
      text: "큰길은 눈이 녹았는데, 앞에 보이는 다리는 하루 종일 그늘이라 바닥이 번들거려요.",
      real: "다리 위와 그늘진 곳은 다른 데보다 먼저 얼고 늦게 녹아요. 얇게 언 '블랙아이스'는 젖은 것처럼 보여서 더 위험해요. 미리 속도를 줄이고, 다리 위에서는 핸들과 브레이크를 급하게 쓰지 않아요.",
      opts: [
        { label: "다리 전에 미리 속도 줄이고 핸들·브레이크 살살", tone: "good", mins: 2, result: "바퀴가 살짝 미끄러졌지만 침착하게 지나왔어요.", d: {} },
        { label: "평소 속도로 가다 미끄러우면 그때 밟기", tone: "bad", mins: 0, risk: 0.55, result: "다행히 그 자리는 안 얼어 있었어요.", crash: "다리 위에서 밟는 순간 트럭이 옆으로 주르륵! 가드레일을 스치고 겨우 섰어요.", d: { stress: 8 }, log: "블랙아이스 구간에서 감속하지 않았어요." },
        { label: "다리 피해서 멀리 돌아가기", tone: "info", mins: 6, result: "안전하긴 했지만 시간이 많이 들었어요.", d: { hp: -1 } },
      ],
    },
    {
      title: "눈 덮인 내리막",
      text: "배송을 마치고 내려가는 길. 긴 내리막에 눈이 그대로 쌓여 있어요.",
      real: "눈길 내리막에서 풋브레이크만 계속 밟으면 바퀴가 잠기며 미끄러져요. 기어를 낮춰 엔진브레이크로 속도를 잡고, 브레이크는 짧게 나눠 밟아요.",
      opts: [
        { label: "기어 낮추고 엔진브레이크로 천천히", tone: "good", mins: 2, result: "속도가 저절로 잡혀서 편안하게 내려왔어요.", d: {} },
        { label: "브레이크를 쭉 밟은 채 내려가기", tone: "bad", mins: 0, risk: 0.5, result: "바퀴가 몇 번 잠겼지만 겨우 내려왔어요.", crash: "바퀴가 잠기며 트럭이 썰매처럼 미끄러졌어요! 길가 눈더미에 박고서야 멈췄어요.", d: { stress: 7 }, log: "눈길 내리막에서 풋브레이크만 썼어요." },
        { label: "기어 중립에 놓고 살살 내려가기", tone: "bad", mins: 0, risk: 0.4, result: "속도가 점점 붙어 무서웠지만 멈췄어요.", crash: "중립이라 엔진브레이크가 없어 속도가 붙고, 밟는 순간 미끄러져 전봇대 앞에서 겨우 섰어요.", d: { stress: 7 }, log: "내리막에서 기어를 중립에 두고 내려갔어요." },
      ],
    },
  ],
};

export type DriveOutcome = { mins: number; safe: boolean; crashed: boolean };

export function WeatherDrive({
  weather,
  dest,
  change,
  note,
  onDone,
}: {
  weather: Weather;
  dest: string;
  change: (d: Partial<Stats>) => void;
  note: (kind: "good" | "bad" | "hard", text: string) => void;
  onDone: (o: DriveOutcome) => void;
}) {
  const kind: "rain" | "snow" = weather === "snow" ? "snow" : "rain";
  const rule = RULE[kind];
  const target = Math.round(LIMIT * (1 - rule.cut));
  const scene = useMemo(() => shuffle(SCENES[kind])[0], [kind]);

  const [step, setStep] = useState<"speed" | "speedOut" | "scene" | "sceneOut">("speed");
  const [speed, setSpeed] = useState(LIMIT);
  const [speedOut, setSpeedOut] = useState<{ tone: Tone; title: string; text: string; mins: number } | null>(null);
  const [pick, setPick] = useState<{ opt: Opt; crashed: boolean } | null>(null);

  const decideSpeed = () => {
    let r: typeof speedOut;
    if (speed > LIMIT) {
      change({ stress: 4, perf: -3 });
      note("bad", `${rule.road}에서 제한속도를 넘겨 달렸어요.`);
      r = { tone: "bad", title: `${speed}km/h · 과속`, text: `맑은 날에도 과속인데 ${rule.road}에서는 더 위험해요. 단속 카메라에 찍혔어요.`, mins: 0 };
    } else if (speed > target) {
      change({ stress: 2 });
      r = { tone: "bad", title: `${speed}km/h · 너무 빨라요`, text: `${rule.road}에서는 ${target}km/h 아래로 달려야 해요. 급한 일이 생기면 못 멈춰요.`, mins: 0 };
    } else if (speed < rule.min) {
      change({ stress: 2 });
      r = { tone: "info", title: `${speed}km/h · 너무 느려요`, text: "뒤차들이 줄줄이 따라오며 경적을 울려요. 배송도 늦어져요.", mins: 6 };
    } else {
      change({ perf: 1 });
      r = { tone: "good", title: `${speed}km/h · 딱 맞아요`, text: `${rule.road}에 맞게 줄였어요. 조금 늦지만 멈춰야 할 때 멈출 수 있어요.`, mins: Math.round(((target - speed) / target) * 4) + 2 };
    }
    setSpeedOut(r);
    setStep("speedOut");
  };

  const choose = (opt: Opt) => {
    const crashed = !!opt.risk && Math.random() < opt.risk;
    change(opt.d);
    if (crashed) {
      change({ hp: -5, perf: -6, stress: 8 });
      note("bad", opt.log ?? `${rule.road}에서 무리하다 사고가 날 뻔했어요.`);
    } else if (opt.tone === "bad") {
      if (opt.log) note("bad", opt.log);
    }
    setPick({ opt, crashed });
    setStep("sceneOut");
  };

  const finish = () => {
    const sceneMins = pick ? (pick.crashed ? 20 : pick.opt.mins) : 0;
    const safe = (speedOut?.tone === "good") && !!pick && pick.opt.tone === "good" && !pick.crashed;
    onDone({ mins: (speedOut?.mins ?? 0) + sceneMins, safe, crashed: !!pick?.crashed });
  };

  const gaugeTone = speed > LIMIT ? "#E0412E" : "#1B2559";
  const pct = (speed - 10) / 60;

  return (
    <div className="flex flex-col gap-4">
      {/* 날씨 도로 장면 */}
      <Panel className="relative min-h-44 overflow-hidden !p-0 text-white">
        <div className="absolute inset-0" style={{ background: kind === "snow" ? "linear-gradient(180deg,#9AA7BF 0%,#D9E2EE 55%,#F3F6FA 100%)" : "linear-gradient(180deg,#4A5370 0%,#5E6A8A 60%,#49536E 100%)" }} />
        <div className="absolute inset-x-0 bottom-0 h-20" style={{ background: kind === "snow" ? "#CFD7E3" : "#3B4461" }} />
        <div className="absolute bottom-9 left-0 right-0 h-1" style={{ backgroundImage: `repeating-linear-gradient(90deg, ${kind === "snow" ? "#fff8" : "#fff"} 0 24px, transparent 24px 48px)` }} />
        <div className="drv-weather absolute inset-0" data-kind={kind} aria-hidden />
        <p className="absolute left-3 top-3 rounded-full bg-black/30 px-3 py-1 text-xs font-semibold">🚚 {dest}(으)로 이동 중 · {kind === "snow" ? "❄️ 눈길" : "☔ 빗길"}</p>
        {/* 제한속도 표지판 */}
        <div className="absolute right-4 top-3 grid h-16 w-16 place-items-center rounded-full border-[6px] border-[#E0412E] bg-white font-display text-2xl text-[#1B2559] shadow-[2px_2px_0_#1B2559]" aria-label={`제한속도 ${LIMIT}`}>
          {LIMIT}
        </div>
        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 text-5xl" aria-hidden>
          🚚
        </span>
        <style>{`
          @keyframes drv-rain { from { background-position: 0 0; } to { background-position: -60px 240px; } }
          @keyframes drv-snow { from { background-position: 0 0, 0 0; } to { background-position: 40px 200px, -30px 260px; } }
          .drv-weather[data-kind="rain"] { background-image: repeating-linear-gradient(105deg, rgba(255,255,255,.35) 0 1px, transparent 1px 14px); background-size: 60px 240px; animation: drv-rain 1.1s linear infinite; opacity: .7; }
          .drv-weather[data-kind="snow"] { background-image: radial-gradient(circle, #fff 1.6px, transparent 2px), radial-gradient(circle, #fff 1.1px, transparent 1.6px); background-size: 40px 40px, 65px 65px; animation: drv-snow 4s linear infinite; opacity: .9; }
          @media (prefers-reduced-motion: reduce) { .drv-weather { animation: none; } }
        `}</style>
      </Panel>

      {step === "speed" && (
        <>
          <Callout title="오늘 속도는 몇으로 달릴까요?">
            표지판은 {LIMIT}km/h지만 오늘은 {rule.road}예요. 속도계를 맞추고 출발해요.
          </Callout>
          <Panel>
            <div className="flex items-end justify-between">
              <span className="text-sm font-semibold">속도계</span>
              <span className="font-display text-4xl tabular-nums" style={{ color: gaugeTone }} aria-live="polite">
                {speed}
                <span className="ml-1 text-base">km/h</span>
              </span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
              <div className="h-full transition-[width]" style={{ width: `${pct * 100}%`, background: gaugeTone }} />
            </div>
            <input
              type="range"
              min={10}
              max={70}
              step={5}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="mt-3 w-full accent-[#1B2559]"
              aria-label="속도 정하기"
            />
            <div className="flex justify-between text-xs text-[#1B2559]/60">
              <span>10</span>
              <span>40</span>
              <span>70</span>
            </div>
          </Panel>
          <Btn tone="primary" onClick={decideSpeed} className="self-end">
            이 속도로 출발
          </Btn>
        </>
      )}

      {step === "speedOut" && speedOut && (
        <>
          <Result tone={speedOut.tone} title={speedOut.title}>
            {speedOut.text}
          </Result>
          <Callout title="실제로는">{rule.why}</Callout>
          <Btn tone="primary" onClick={() => setStep("scene")} className="self-end">
            계속 운전
          </Btn>
        </>
      )}

      {step === "scene" && (
        <>
          <Callout title={scene.title}>{scene.text}</Callout>
          <div className="grid gap-2">
            {scene.opts.map((o) => (
              <Btn key={o.label} onClick={() => choose(o)} className="flex items-center justify-between gap-3 px-4 py-3 text-left">
                <span>{o.label}</span>
                <span className="shrink-0 text-xs font-semibold opacity-60">{o.mins > 0 ? `+${o.mins}분` : o.mins < 0 ? `${o.mins}분` : "시간 절약"}</span>
              </Btn>
            ))}
          </div>
        </>
      )}

      {step === "sceneOut" && pick && (
        <>
          <Result tone={pick.crashed ? "bad" : pick.opt.tone} title={pick.crashed ? "미끄러졌어요!" : undefined} emoji={pick.crashed ? "💥" : undefined}>
            {pick.crashed ? pick.opt.crash : pick.opt.result}
            {pick.crashed && " 사고 처리로 20분이 지났어요."}
            {!pick.crashed && pick.opt.risk ? " (이번엔 운이 좋았어요.)" : ""}
          </Result>
          <Callout title="실제로는">{scene.real}</Callout>
          <Btn tone="primary" onClick={finish} className="self-end">
            다음 집으로
          </Btn>
        </>
      )}
    </div>
  );
}
