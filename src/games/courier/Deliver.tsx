import { useMemo, useState } from "react";
import type { StageProps, Stats } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { WEATHER, blocks, dayOf, hhmm, type Spot } from "./data";
import { Guide } from "./Guide";

type Tone = "good" | "bad" | "info";
type Choice = { label: string; tone: Tone; result: string; d: Partial<Stats>; log?: string; retry?: boolean; stairs?: boolean; mins?: number };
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

const heavy = (item: string, floors: number): Sit => ({
  title: `${item}, ${floors}층 계단`,
  text: "엘리베이터가 없어요. 어떻게 올릴까요?",
  real: "무거운 짐은 무릎을 굽히고 허리를 펴서 들어요. 허리·무릎 부상은 택배 기사가 가장 조심하는 일이에요.",
  hard: `엘리베이터 없는 ${floors}층까지 ${item}을 들고 올랐어요.`,
  choices: [
    { label: "🦵 무릎 굽혀 허리 펴고, 두 번에 나눠 오르기", tone: "good", result: "숨은 차지만 허리는 멀쩡해요.", d: { hp: -2 * floors, perf: 4 }, log: "무거운 짐을 안전한 자세로 나눠 올렸어요.", stairs: true },
    { label: "🏋️ 허리 숙여 한 번에 번쩍", tone: "bad", result: "허리가 찌릿! 남은 하루가 걱정돼요.", d: { hp: -4 * floors, stress: 6 }, log: "무거운 짐을 허리 숙여 한 번에 들다 허리를 다칠 뻔했어요.", stairs: true },
  ],
});

const guard: Sit = {
  title: "공동현관이 잠겨 있어요",
  text: "비밀번호를 몰라요. 고객은 전화를 안 받아요.",
  real: "아파트 공동현관은 기사가 하루에도 수십 번 마주치는 벽이에요. 경비실에 맡길 땐 꼭 고객에게 어디 두었는지 알려요.",
  hard: "잠긴 공동현관 앞에서 들어갈 방법을 찾아야 했어요.",
  choices: [
    { label: "🛎️ 경비실에 맡기고 고객에게 알림 보내기", tone: "good", result: "경비 아저씨가 받아 주셨고 고객도 알림을 봤어요.", d: { perf: 5, hp: -3 }, log: "공동현관이 잠겼을 때 경비실에 맡기고 고객에게 알렸어요." },
    { label: "🔢 아무 호수나 눌러서 문 열어 달라고 하기", tone: "bad", result: "모르는 주민이 화를 냈고 관리실에 민원이 들어갔어요.", d: { perf: -8, stress: 8, hp: -3 }, log: "공동현관을 열려고 다른 집 벨을 눌러 민원을 받았어요." },
    { label: "⏳ 문 앞에서 기다리기", tone: "info", result: "10분을 기다려 주민이 나올 때 들어갔어요. 시간이 많이 갔어요.", d: { hp: -4, stress: 4 } },
  ],
};

const heat: Sit = {
  title: "어지러워요",
  text: "트럭 안이 찜통이에요. 머리가 띵하고 땀이 비 오듯 나요.",
  real: "폭염엔 온열질환이 가장 무서워요. 어지럽거나 메스꺼우면 바로 그늘에서 쉬고 물을 마셔요. 쉬는 것도 일이에요.",
  hard: "폭염 속 트럭에서 어지러움을 참으며 일했어요.",
  choices: [
    { label: "🧊 그늘에서 물 마시고 5분 쉬기", tone: "good", result: "머리가 맑아졌어요. 5분 늦었지만 안전해요.", d: { hp: 6, stress: -3, perf: -1 }, log: "폭염에 어지러울 때 참지 않고 그늘에서 쉬었어요.", mins: 5 },
    { label: "😓 참고 계속 배송하기", tone: "bad", result: "계단에서 다리가 풀려 주저앉았어요.", d: { hp: -15, stress: 6 }, log: "폭염에 어지러운데도 참고 일하다 쓰러질 뻔했어요." },
  ],
};

const icy: Sit = {
  title: "계단이 얼었어요",
  text: "언덕 위 집, 계단에 얼음이 반질반질해요.",
  real: "눈 오는 날 택배 기사가 가장 많이 다치는 곳이 계단과 언덕이에요. 한 손은 난간, 상자는 한 번에 적게 들어요.",
  hard: "얼어붙은 언덕 계단을 상자를 들고 올라야 했어요.",
  choices: [
    { label: "🧤 난간 잡고 한 번에 하나씩 천천히", tone: "good", result: "느리지만 한 번도 안 미끄러졌어요.", d: { hp: -6, perf: 3 }, log: "빙판 계단에서 난간을 잡고 천천히 올라 안전하게 배송했어요.", stairs: true },
    { label: "🏃 상자 다 들고 빨리 뛰어오르기", tone: "bad", result: "미끄러져 넘어지고 상자가 굴렀어요.", d: { hp: -14, perf: -6, stress: 6 }, log: "빙판 계단을 뛰어오르다 넘어져 상자를 떨어뜨렸어요.", stairs: true },
  ],
};

const wrong: Sit = {
  title: "주소가 이상해요",
  text: "송장엔 '파란 대문 집'인데 이 골목엔 파란 대문이 두 집이에요.",
  real: "오배송은 찾아오는 데 시간이 두 배로 들어요. 헷갈리면 반드시 고객에게 확인하고, 사진을 남겨요.",
  hard: "헷갈리는 주소 때문에 어느 집인지 확인해야 했어요.",
  choices: [
    { label: "📞 고객에게 전화해 확인하고 사진 남기기", tone: "good", result: "\"왼쪽 집이에요!\" 정확히 전달했어요.", d: { perf: 5, hp: -3 }, log: "헷갈리는 주소를 고객에게 확인하고 정확히 배송했어요." },
    { label: "🤔 가까운 파란 대문에 그냥 두기", tone: "bad", result: "저녁에 '상자가 안 왔어요' 전화. 옆집에 잘못 갔어요.", d: { perf: -12, stress: 8, hp: -3 }, log: "주소 확인 없이 비슷한 집에 두어 오배송이 났어요." },
  ],
};

const ret: Sit = {
  title: "반품 수거 요청",
  text: "\"이거 반품이요, 가져가 주세요.\" 송장이 아직 안 붙어 있어요.",
  real: "배송만 하는 게 아니라 반품 수거도 기사 일이에요. 송장 없는 상자는 받으면 안 돼요. 기록이 없으면 분실 책임이 기사에게 와요.",
  hard: "배송 중에 반품 수거까지 처리해야 했어요.",
  choices: [
    { label: "🏷️ 반품 송장 확인 후 수거하고 스캔", tone: "good", result: "앱에서 반품 송장이 떴어요. 스캔하고 받았어요.", d: { perf: 5, hp: -3 }, log: "반품 수거를 송장 확인 후 규정대로 처리했어요." },
    { label: "📦 송장 없이 일단 받아 가기", tone: "bad", result: "기록이 없어서 반품이 사라졌다며 책임을 묻게 됐어요.", d: { perf: -10, stress: 8 }, log: "송장 없는 반품을 받아 기록이 남지 않았어요." },
    { label: "🙅 \"바빠서요\" 하고 그냥 가기", tone: "bad", result: "고객이 회사에 불만을 접수했어요.", d: { perf: -6, stress: 4 }, log: "반품 수거 요청을 바쁘다고 거절했어요." },
  ],
};

const dog: Sit = {
  title: "큰 개가 짖어요",
  text: "마당 문이 열려 있고 큰 개가 달려와요.",
  real: "개 물림은 기사가 실제로 자주 겪는 사고예요. 마당 안으로 함부로 들어가지 않고 고객을 불러요.",
  hard: "마당의 큰 개 때문에 집에 들어가기가 무서웠어요.",
  choices: [
    { label: "📞 문 밖에서 고객을 불러 직접 받게 하기", tone: "good", result: "주인이 나와 개를 잡고 상자를 받았어요.", d: { perf: 4, hp: -2, stress: 2 }, log: "개가 있는 집에 들어가지 않고 고객을 불러 안전하게 전달했어요." },
    { label: "🚶 개를 피해 문 앞까지 뛰어가기", tone: "bad", result: "바지가 물렸어요! 다행히 살은 안 다쳤어요.", d: { hp: -10, stress: 10 }, log: "개가 있는 마당에 들어갔다가 물릴 뻔했어요." },
  ],
};

const rain: Sit = {
  title: "비가 와요",
  text: "문 앞에 두면 상자가 젖을 것 같아요.",
  real: "비·눈이 와도 배송은 계속돼요. 비닐 포장은 기사가 늘 챙기는 기본 도구예요.",
  hard: "비 오는 날 상자가 젖지 않게 신경 쓰며 배송했어요.",
  choices: [
    { label: "🛍️ 비닐로 감싸서 전달", tone: "good", result: "상자가 뽀송하게 도착했어요.", d: { perf: 5, hp: -4 }, log: "비 오는 날 상자를 비닐로 감싸 지켰어요." },
    { label: "📦 그냥 두기", tone: "bad", result: "상자가 젖어 안의 물건이 상했어요.", d: { perf: -8, hp: -3 }, log: "비 오는 날 상자를 그냥 두어 젖게 했어요." },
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
    case "heavy":
      return heavy(stop.item ?? "쌀 20kg", stop.floors ?? 5);
    case "rain":
      return rain;
    case "guard":
      return guard;
    case "heat":
      return heat;
    case "icy":
      return icy;
    case "wrong":
      return wrong;
    case "return":
      return ret;
    case "dog":
      return dog;
    case "fresh":
      return min > START ? freshLate : freshOk;
    case "late":
      return min < 14 * 60 ? absent("오후 2시 전이라 아무도 없어요", "사무실 문이 잠겨 있어요.") : lateOk;
  }
}

export default function Deliver({ change, note, done, mem }: StageProps) {
  const day = useMemo(() => dayOf(mem), [mem]);
  const w = WEATHER[day.weather];
  const byId = (id: string) => day.stops.find((x) => x.id === id)!;
  const route = (Array.isArray(mem.route) && mem.route.length ? mem.route : day.stops.map((x) => x.id)) as string[];
  const [i, setI] = useState(0);
  const [min, setMin] = useState(START);
  const [taps, setTaps] = useState(0);
  const [phase, setPhase] = useState<"main" | "complaint" | "end">("main");
  const [out, setOut] = useState<{ tone: Tone; text: string; real?: string } | null>(null);
  const [delivered, setDelivered] = useState(0);
  const [undelivered, setUndelivered] = useState(0);
  const [complained, setComplained] = useState(false);

  const stop = byId(route[i]);
  const riceIdx = route.indexOf("heavy");
  const complaintAt = riceIdx + 1 < route.length ? riceIdx + 1 : route.length - 1;
  const needComplaint = mem.broken === true && !complained && i === complaintAt;
  const sit = phase === "complaint" ? broken : sitFor(stop, min);

  const choose = (c: Choice, s: Sit) => {
    change(c.d);
    if (s.hard) note("hard", s.hard);
    if (c.log && c.tone !== "info") note(c.tone, c.log);
    if (c.stairs) mem.stairs = ((mem.stairs as number) ?? 0) + (stop.floors ?? 3);
    if (c.mins) setMin(min + c.mins);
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
      if (w.stopHp) change({ hp: w.stopHp });
      setMin(min + 35 + w.travel + blocks(stop, nxt) * 3);
      setI(i + 1);
      setTaps(0);
      setPhase("main");
    } else {
      const end = min + 35;
      mem.delivered = delivered;
      mem.undelivered = undelivered;
      mem.endMin = end;
      if (w.stopHp <= -2) note("hard", `${w.name} 속에서 하루 종일 차에 타고 내리며 배송했어요.`);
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
      <Guide goal="스캔 → 두기 → 알림. 부재·파손은 규정대로" day={day} />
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
