import { useState } from "react";
import type { StageProps, Stats } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { blocks, byId, defaultRoute, hhmm, type Spot } from "./data";

type Tone = "good" | "bad" | "info";
type Choice = { label: string; tone: Tone; result: string; d: Partial<Stats>; log?: string; retry?: boolean; stairs?: boolean };
type Sit = { title: string; text: string; real?: string; hard?: string; choices: Choice[] };

const START = 10 * 60;
const TAPS = ["📷 바코드 스캔", "📦 문 앞에 두기", "📱 완료 알림 보내기"];

const absent = (title: string, text: string): Sit => ({
  title,
  text,
  real: "부재중일 땐 회사 규정대로 고객에게 연락해 둘 곳을 확인해요.",
  hard: "집에 아무도 없어 상자를 어떻게 할지 결정해야 했어요.",
  choices: [
    { label: "📞 전화·문자로 둘 곳 묻기", tone: "good", result: "고객이 '문 앞에 두세요' 하고 답했어요.", d: { perf: 6, hp: -4 }, log: "부재중 고객에게 연락해 둘 곳을 확인했어요." },
    { label: "🤷 아무 데나 두고 가기", tone: "bad", result: "나중에 '상자가 없어졌어요' 전화가 왔어요.", d: { perf: -10, stress: 8, hp: -4 }, log: "부재중 상자를 아무 데나 두고 갔어요." },
    { label: "🔁 다시 오기 (+20분)", tone: "info", result: "20분 뒤 다시 왔지만 아직 없어요. 미배송으로 남겨요.", d: { hp: -6, stress: 4 }, retry: true },
  ],
});

const rice: Sit = {
  title: "쌀 20kg, 5층 계단",
  text: "엘리베이터가 없어요. 어떻게 올릴까요?",
  real: "무거운 짐은 무릎을 굽히고 허리를 펴서 들어요. 허리·무릎 부상은 택배 기사가 가장 조심하는 일이에요.",
  hard: "엘리베이터 없는 5층까지 20kg 쌀을 들고 올랐어요.",
  choices: [
    { label: "🦵 무릎 굽혀 허리 펴고, 두 번에 나눠 오르기", tone: "good", result: "숨은 차지만 허리는 멀쩡해요.", d: { hp: -10, perf: 4 }, log: "무거운 쌀을 안전한 자세로 나눠 올렸어요.", stairs: true },
    { label: "🏋️ 허리 숙여 한 번에 번쩍", tone: "bad", result: "허리가 찌릿! 남은 하루가 걱정돼요.", d: { hp: -20, stress: 6 }, log: "무거운 짐을 허리 숙여 한 번에 들다 허리를 다칠 뻔했어요.", stairs: true },
  ],
};

const rain: Sit = {
  title: "비가 와요",
  text: "문 앞에 두면 상자가 젖을 것 같아요.",
  real: "비·눈이 와도 배송은 계속돼요. 비닐 포장은 기사가 늘 챙기는 기본 도구예요.",
  hard: "비 오는 날 상자가 젖지 않게 신경 쓰며 배송했어요.",
  choices: [
    { label: "🛍️ 비닐로 감싸서 전달", tone: "good", result: "꽃이 뽀송하게 도착했어요.", d: { perf: 5, hp: -4 }, log: "비 오는 날 상자를 비닐로 감싸 지켰어요." },
    { label: "📦 그냥 두기", tone: "bad", result: "상자가 젖어 꽃이 상했어요.", d: { perf: -8, hp: -3 }, log: "비 오는 날 상자를 그냥 두어 젖게 했어요." },
  ],
};

const freshLate: Sit = {
  title: "고객 불만",
  text: "\"10시 전에 온다더니 늦었잖아요!\"",
  real: "약속 시간을 못 지키면 사과하고 회사 절차대로 접수해요. 그래서 동선을 짤 때 시간 약속부터 챙겨요.",
  hard: "시간 약속이 있는 배송에 쫓겼어요.",
  choices: [
    { label: "🙇 사과하고 회사 절차대로 접수", tone: "good", result: "고객이 \"다음엔 꼭 시간 지켜 주세요\" 했어요.", d: { perf: 2, stress: 5, hp: -4 }, log: "늦은 배송을 사과하고 절차대로 처리했어요." },
    { label: "😤 \"길이 막혀서요\" 변명하기", tone: "bad", result: "고객이 더 화가 나서 회사에 항의했어요.", d: { perf: -10, stress: 8, hp: -4 }, log: "늦은 배송에 변명부터 해서 일이 커졌어요." },
  ],
};

const freshOk: Sit = {
  title: "🥬 신선식품",
  text: "약속한 10시 전에 도착했어요.",
  choices: [{ label: "📦 전달하기", tone: "good", result: "10시 전에 도착! 고객이 고마워해요.", d: { perf: 6, hp: -4 }, log: "신선식품을 약속 시간 안에 전달했어요." }],
};

const lateOk: Sit = {
  title: "🏦 사무실이 열려 있어요",
  text: "오후 2시가 지나서 사람이 있어요.",
  choices: [{ label: "📦 전달하기", tone: "good", result: "딱 맞춰 와서 바로 받았어요.", d: { perf: 5, hp: -4 } }],
};

const broken: Sit = {
  title: "파손 항의",
  text: "\"상자 안 물건이 깨져 있어요!\"",
  real: "파손은 회사 규정대로 접수해요. 깨지기 쉬운 상자는 실을 때부터 위 칸에 두는 게 예방이에요.",
  hard: "적재 때 눌린 상자가 깨져 항의를 받았어요.",
  choices: [
    { label: "📸 사진 확인 후 규정대로 파손 접수하고 사과", tone: "good", result: "고객이 \"처리해 주셔서 고마워요\" 했어요.", d: { perf: 2, stress: 5 }, log: "파손 상자를 규정대로 접수하고 사과했어요." },
    { label: "🙅 내 잘못 아니라고 하기", tone: "bad", result: "고객이 회사에 항의 전화를 했어요.", d: { perf: -12, stress: 8 }, log: "적재를 잘못해 깨진 물건을 두고 고객과 다퉜어요." },
  ],
};

function sitFor(stop: Spot, min: number): Sit | null {
  switch (stop.kind) {
    case "normal":
      return null;
    case "absent":
      return absent("아무도 없어요", "초인종을 눌러도 대답이 없어요.");
    case "rice":
      return rice;
    case "rain":
      return rain;
    case "fresh":
      return min > START ? freshLate : freshOk;
    case "late":
      return min < 14 * 60 ? absent("오후 2시 전이라 아무도 없어요", "사무실 문이 잠겨 있어요.") : lateOk;
  }
}

export default function Deliver({ change, note, done, mem }: StageProps) {
  const route = (Array.isArray(mem.route) && mem.route.length ? mem.route : defaultRoute) as string[];
  const [i, setI] = useState(0);
  const [min, setMin] = useState(START);
  const [taps, setTaps] = useState(0);
  const [phase, setPhase] = useState<"main" | "complaint" | "end">("main");
  const [out, setOut] = useState<{ tone: Tone; text: string; real?: string } | null>(null);
  const [delivered, setDelivered] = useState(0);
  const [undelivered, setUndelivered] = useState(0);
  const [complained, setComplained] = useState(false);

  const stop = byId(route[i]);
  const riceIdx = route.indexOf("rice");
  const complaintAt = riceIdx + 1 < route.length ? riceIdx + 1 : route.length - 1;
  const needComplaint = mem.broken === true && !complained && i === complaintAt;
  const sit = phase === "complaint" ? broken : sitFor(stop, min);

  const choose = (c: Choice, s: Sit) => {
    change(c.d);
    if (s.hard) note("hard", s.hard);
    if (c.log && c.tone !== "info") note(c.tone, c.log);
    if (c.stairs) mem.stairs = ((mem.stairs as number) ?? 0) + 5;
    if (c.retry) {
      setUndelivered(undelivered + 1);
      setMin(min + 20);
    } else if (phase === "main") setDelivered(delivered + 1);
    if (phase === "complaint") setComplained(true);
    setOut({ tone: c.tone, text: c.result, real: s.real });
  };

  const tap = (k: number) => {
    if (k !== taps) return;
    const n = taps + 1;
    setTaps(n);
    if (n >= TAPS.length) {
      change({ hp: -3, perf: 3 });
      setDelivered(delivered + 1);
      setOut({ tone: "good", text: "스캔 기록이 남아서 고객도 회사도 안심이에요." });
    }
  };

  const next = () => {
    setOut(null);
    if (phase === "main" && needComplaint) {
      setPhase("complaint");
      return;
    }
    if (i + 1 < route.length) {
      const nxt = byId(route[i + 1]);
      setMin(min + 35 + blocks(stop, nxt) * 3);
      setI(i + 1);
      setTaps(0);
      setPhase("main");
    } else {
      const end = min + 35;
      mem.delivered = delivered;
      mem.undelivered = undelivered;
      mem.endMin = end;
      if (undelivered === 0) note("good", "맡은 상자를 하루 안에 모두 전달했어요.");
      setPhase("end");
    }
  };

  if (phase === "end") {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={undelivered ? "info" : "good"} title={undelivered ? "배송 끝! 다시 갈 곳이 있어요" : "배송 끝! 다 전달했어요"} emoji="🚚">
          배송 완료 {delivered} · 다시 가야 할 {undelivered} · 끝난 시각 {hhmm(mem.endMin as number)}
        </Result>
        <Btn tone="primary" onClick={done} className="self-end">
          배송 마치기
        </Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between">
        <p className="font-display text-4xl tabular-nums" aria-label={`지금 시각 ${hhmm(min)}`}>
          🕙 {hhmm(min)}
        </p>
        <p className="text-sm font-semibold text-[#1B2559]/70">
          {i + 1} / {route.length}
        </p>
      </div>

      <Panel className="slide-in" key={`${i}-${phase}`}>
        <div className="flex items-center gap-3">
          <span className="text-5xl" aria-hidden>{stop.emoji}</span>
          <div className="min-w-0">
            <p className="text-lg font-bold">{stop.name}</p>
            {stop.tag && <p className="text-sm font-semibold text-[#1B2559]/70">{stop.tag}</p>}
          </div>
        </div>
        {sit && (
          <div className="mt-3 border-t-2 border-dashed border-[#1B2559]/20 pt-3">
            <p className="font-bold">{sit.title}</p>
            <p className="mt-0.5">{sit.text}</p>
          </div>
        )}
      </Panel>

      {sit ? (
        <div className="grid gap-3">
          {sit.choices.map((c) => (
            <Btn key={c.label} tone={out && out.text === c.result ? "on" : "plain"} disabled={out !== null} onClick={() => choose(c, sit)} className={`text-left ${out && out.text !== c.result ? "opacity-40" : ""}`}>
              {c.label}
            </Btn>
          ))}
        </div>
      ) : (
        <div className="grid gap-3">
          <p className="text-sm font-semibold">순서대로 눌러요</p>
          {TAPS.map((t, k) => (
            <Btn key={t} tone={k < taps ? "on" : "plain"} disabled={k !== taps} onClick={() => tap(k)} className="text-left">
              {k < taps ? "✅ " : ""}
              {t}
            </Btn>
          ))}
        </div>
      )}

      {out && (
        <>
          <Result tone={out.tone}>{out.text}</Result>
          {out.real && <Callout title="실제로는">{out.real}</Callout>}
          <Btn tone="primary" onClick={next} className="self-end">
            {phase === "main" && needComplaint ? "다음" : i + 1 < route.length ? "다음 집으로" : "배송 정리"}
          </Btn>
        </>
      )}
    </div>
  );
}
