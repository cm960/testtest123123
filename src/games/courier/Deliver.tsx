import { useEffect, useMemo, useRef, useState } from "react";
import type { StageProps, Stats } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { WEATHER, blocks, dayOf, hhmm, type Spot } from "./data";
import { shuffle } from "../types";
import { Guide } from "./Guide";

type Tone = "good" | "bad" | "info";
type Choice = { label: string; tone: Tone; result: string; d: Partial<Stats>; log?: string; retry?: boolean; stairs?: boolean; mins?: number };
type Sit = { title: string; text: string; real?: string; hard?: string; choices: Choice[] };

const START = 10 * 60;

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


const FIND_MS = 8000;
const SCAN_PERIOD = 1500;
const ZONE: [number, number] = [0.4, 0.62];
const BRAKE_MS = 1600;

const HAZARDS = [
  { emoji: "🚸", text: "아이가 공을 쫓아 길로 뛰어들어요!" },
  { emoji: "🚲", text: "자전거가 갑자기 끼어들어요!" },
  { emoji: "🚗", text: "앞차가 급정거해요!" },
  { emoji: "🐈", text: "고양이가 길을 건너요!" },
];

function useClock(key: string, running: boolean) {
  const [e, setE] = useState(0);
  useEffect(() => {
    setE(0);
    if (!running) return;
    const s = performance.now();
    let r = 0;
    const tick = () => {
      setE(performance.now() - s);
      r = requestAnimationFrame(tick);
    };
    r = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(r);
  }, [key, running]);
  return e;
}

type Cell = { town: string; num: number; ok: boolean };

export default function Deliver({ change, note, done, mem }: StageProps) {
  const day = useMemo(() => dayOf(mem), [mem]);
  const w = WEATHER[day.weather];
  const byId = (id: string) => day.stops.find((x) => x.id === id)!;
  const route = (Array.isArray(mem.route) && mem.route.length ? mem.route : day.stops.map((x) => x.id)) as string[];
  const driveAt = useMemo(
    () => (mem.driveAt as number[]) ?? (mem.driveAt = shuffle(Array.from({ length: route.length - 1 }, (_, k) => k)).slice(0, 2)),
    [mem, route.length],
  );

  const [i, setI] = useState(0);
  const [min, setMin] = useState(START);
  const [phase, setPhase] = useState<"find" | "scan" | "sit" | "drive" | "end">("find");
  const [out, setOut] = useState<{ tone: Tone; text: string; real?: string } | null>(null);
  const [delivered, setDelivered] = useState(0);
  const [undelivered, setUndelivered] = useState(0);
  const [complained, setComplained] = useState(false);
  const [pendingComplaint, setPendingComplaint] = useState(false);
  const [wrongCell, setWrongCell] = useState<number | null>(null);
  const [scanMiss, setScanMiss] = useState(0);
  const [hazard, setHazard] = useState<{ emoji: string; text: string; at: number } | null>(null);
  const [driving, setDriving] = useState(false);
  const [frozen, setFrozen] = useState<number | null>(null);
  const [brakeAt, setBrakeAt] = useState<number | null>(null);
  const stats = useRef({ findMiss: 0, findOut: 0, scanMiss: 0, brakeOk: 0, brakeBad: 0 });
  const findDone = useRef(false);

  const stop = byId(route[i]);
  const town = stop.name.split(" ")[0];
  const num = Number(stop.name.match(/(\d+)번지/)?.[1] ?? 0);

  const cells = useMemo<Cell[]>(() => {
    const used = new Set([num]);
    const towns = [...day.zone, ...day.zone, ...day.others.slice(0, 2)];
    const decoys: Cell[] = Array.from({ length: 8 }, (_, k) => {
      let n = 1 + Math.floor(Math.random() * 40);
      while (used.has(n)) n = 1 + Math.floor(Math.random() * 40);
      used.add(n);
      return { town: towns[k % towns.length], num: n, ok: false };
    });
    // 같은 동네 다른 번지도 섞어 헷갈리게
    decoys[0].town = town;
    decoys[1].town = town;
    return shuffle([...decoys, { town, num, ok: true }]);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const clock = useClock(`${i}-${phase}-${driving}`, phase === "find" || phase === "scan" || (phase === "drive" && driving));
  const shown = frozen ?? clock;

  const sit = phase === "sit" ? (pendingComplaint ? broken : sitFor(stop, min)) : null;
  const heavyIdx = route.indexOf("heavy");
  const complaintAt = heavyIdx + 1 < route.length ? heavyIdx + 1 : route.length - 1;
  const needComplaint = mem.broken === true && !complained && i === complaintAt;

  // 상자 찾기 시간 초과
  useEffect(() => {
    if (phase !== "find" || clock < FIND_MS || findDone.current) return;
    findDone.current = true;
    setFrozen(FIND_MS);
    stats.current.findOut++;
    change({ hp: -4, stress: 4 });
    setMin((m) => m + 10);
    setOut({ tone: "bad", text: "상자를 못 찾아 짐칸을 다 뒤졌어요. 10분이 날아갔어요." });
  }, [phase, clock, change]);

  // 운전 중 돌발 등장
  useEffect(() => {
    if (phase !== "drive" || !driving || hazard || out) return;
    const at = 1500 + Math.random() * 2500;
    setHazard({ ...HAZARDS[Math.floor(Math.random() * HAZARDS.length)], at });
  }, [phase, driving, hazard, out]);

  const afterFind = () => {
    setOut(null);
    setFrozen(null);
    setPhase("scan");
  };

  const tapCell = (k: number) => {
    if (findDone.current) return;
    if (cells[k].ok) {
      findDone.current = true;
      setFrozen(clock);
      const fast = clock < 3000;
      change({ perf: fast ? 3 : 1 });
      setOut({ tone: "good", text: fast ? "바로 찾았어요! 잘 실어 둔 덕이에요." : "찾았어요. 다음엔 더 빨리!" });
    } else {
      stats.current.findMiss++;
      change({ stress: 2 });
      setWrongCell(k);
      setTimeout(() => setWrongCell(null), 350);
    }
  };

  const marker = (() => {
    const p = (clock % (SCAN_PERIOD * 2)) / SCAN_PERIOD;
    return p <= 1 ? p : 2 - p;
  })();

  const scan = () => {
    if (out) return;
    if (marker >= ZONE[0] && marker <= ZONE[1]) {
      change({ perf: 2 });
      const s = sitFor(stop, min);
      if (s) {
        setPhase("sit");
      } else {
        setDelivered((d) => d + 1);
        setOut({ tone: "good", text: "삑! 스캔 완료. 문 앞에 두고 알림을 보냈어요." });
      }
    } else {
      stats.current.scanMiss++;
      setScanMiss((n) => n + 1);
      change({ stress: 1 });
    }
  };

  const choose = (c: Choice, s: Sit) => {
    change(c.d);
    if (s.hard) note("hard", s.hard);
    if (c.log && c.tone !== "info") note(c.tone, c.log);
    if (c.stairs) mem.stairs = ((mem.stairs as number) ?? 0) + (stop.floors ?? 3);
    if (c.mins) setMin((m) => m + c.mins!);
    if (c.retry) {
      setUndelivered((u) => u + 1);
      setMin((m) => m + 20);
    } else if (!pendingComplaint) setDelivered((d) => d + 1);
    if (pendingComplaint) setComplained(true);
    setOut({ tone: c.tone, text: c.result, real: s.real });
  };

  const brake = () => {
    if (!hazard || out) return;
    if (clock < hazard.at) {
      change({ stress: 2 });
      setOut({ tone: "info", text: "아직 아무 일도 없는데 밟았어요. 다시 출발!" });
      setTimeout(() => setOut(null), 700);
      return;
    }
    const dt = clock - hazard.at;
    setBrakeAt(dt);
    if (dt <= 600) {
      stats.current.brakeOk++;
      change({ stress: 1, perf: 2 });
      setOut({ tone: "good", text: `완벽! ${(dt / 1000).toFixed(1)}초 만에 여유 있게 멈췄어요.` });
    } else if (dt <= BRAKE_MS) {
      stats.current.brakeOk++;
      change({ stress: 4 });
      setOut({ tone: "good", text: `끼익! ${(dt / 1000).toFixed(1)}초. 코앞에서 아슬아슬하게 멈췄어요.` });
    } else {
      brakeFail();
    }
  };
  const brakeFail = () => {
    setBrakeAt(BRAKE_MS + 1);
    stats.current.brakeBad++;
    change({ hp: -5, perf: -5, stress: 8 });
    note("bad", "운전 중 돌발 상황에 늦게 반응해 급정거했어요.");
    setOut({ tone: "bad", text: "끼익! 겨우 멈췄지만 뒷칸 상자가 와르르 쏟아졌어요.", real: "하루 종일 운전하는 택배 기사에게 가장 큰 위험은 사고예요. 서두를수록 더 위험해져요." });
  };
  useEffect(() => {
    if (phase === "drive" && hazard && !out && clock > hazard.at + BRAKE_MS) brakeFail();
  }, [phase, hazard, out, clock]); // eslint-disable-line react-hooks/exhaustive-deps

  const goNextStop = () => {
    const nxt = byId(route[i + 1]);
    if (w.stopHp) change({ hp: w.stopHp });
    setMin((m) => m + 35 + w.travel + blocks(stop, nxt) * 3);
    setI(i + 1);
    setScanMiss(0);
    findDone.current = false;
    setHazard(null);
    setDriving(false);
    setBrakeAt(null);
    setFrozen(null);
    setPhase("find");
  };

  const next = () => {
    setOut(null);
    if (phase === "find") return afterFind();
    if (phase !== "sit" && phase !== "scan" && phase !== "drive") return;
    if (phase !== "drive" && needComplaint && !pendingComplaint) {
      setPendingComplaint(true);
      setPhase("sit");
      return;
    }
    setPendingComplaint(false);
    if (i + 1 < route.length) {
      if (phase !== "drive" && driveAt.includes(i)) {
        setPhase("drive");
        return;
      }
      goNextStop();
    } else {
      const end = min + 35;
      mem.delivered = delivered;
      mem.undelivered = undelivered;
      mem.endMin = end;
      const s = stats.current;
      if (w.stopHp <= -2) note("hard", `${w.name} 속에서 하루 종일 차에 타고 내리며 배송했어요.`);
      if (!s.findMiss && !s.findOut) note("good", "트럭 짐칸에서 상자를 한 번에 척척 찾아냈어요.");
      else if (s.findOut) note("bad", `상자를 못 찾아 짐칸을 뒤진 게 ${s.findOut}번이에요.`);
      if (s.brakeOk && !s.brakeBad) note("good", "운전 중 돌발 상황에 침착하게 바로 멈췄어요.");
      note("hard", "집마다 상자 찾기, 스캔, 운전을 하루 종일 반복했어요.");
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

  const nextLabel = () => {
    if (phase === "find") return "스캔하러";
    if (phase === "drive") return "다시 출발";
    if (needComplaint && !pendingComplaint) return "다음";
    return i + 1 < route.length ? "다음 집으로" : "배송 정리";
  };

  if (phase === "drive") {
    const dest = byId(route[i + 1]).name.split(" ").slice(0, 2).join(" ");
    const show = !!hazard && driving && clock >= hazard.at;
    const dt = show ? (brakeAt ?? clock - hazard!.at) : 0;
    const prog = Math.min(1, dt / BRAKE_MS); // 0 = 멀리, 1 = 코앞
    const crashed = out?.tone === "bad";
    const stopped = !!out && out.tone === "good";
    return (
      <div className="flex flex-col gap-4">
        <Guide goal="갑자기 무언가 튀어나오면 바로 🛑 브레이크!" day={day} />
        <Panel className={`relative min-h-80 overflow-hidden !bg-[#3B4461] !p-0 text-white ${show && !out ? "shake" : ""}`}>
          {/* 도로 */}
          <div
            className="absolute inset-0"
            style={{
              background: "linear-gradient(90deg, #6B7A55 0 12%, #56627F 12% 88%, #6B7A55 88% 100%)",
            }}
          />
          <div
            className="absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2"
            style={{ backgroundImage: "repeating-linear-gradient(180deg, #fff 0 28px, transparent 28px 64px)", backgroundPositionY: `${driving && !out ? (clock / 3) % 64 : 0}px` }}
          />
          <p className="absolute left-3 top-3 rounded-full bg-black/30 px-3 py-1 text-xs font-semibold">🚚 {dest}(으)로 이동 중</p>

          {/* 돌발 */}
          {show && (
            <>
              {!out && <div className="absolute inset-0 animate-pulse bg-[#E0412E]/25" />}
              <div
                className="absolute left-1/2 text-center"
                style={{ top: `${22 + prog * 42}%`, transform: `translateX(-50%) scale(${0.7 + prog * 1.1})`, transition: brakeAt !== null ? "none" : undefined }}
                aria-hidden
              >
                <span className="block text-5xl drop-shadow">{hazard!.emoji}</span>
              </div>
              <p className={`absolute inset-x-0 top-9 text-center text-xl font-bold drop-shadow ${!out ? "animate-pulse" : ""}`}>⚠️ {hazard!.text}</p>
            </>
          )}
          {!show && driving && <p className="absolute inset-x-0 top-12 text-center text-base font-semibold opacity-80">도로를 잘 보세요…</p>}

          {/* 내 트럭 */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-center">
            <span className="block text-6xl" style={{ transform: crashed ? "rotate(-12deg)" : undefined }} aria-hidden>
              {crashed ? "💥" : "🚚"}
            </span>
            {stopped && <span className="rounded-full bg-[#E0412E] px-3 py-0.5 text-xs font-bold">🛑 정지</span>}
          </div>
          {show && !out && (
            <div className="absolute bottom-3 right-3 rounded-lg bg-black/40 px-2 py-1 text-right text-xs font-bold tabular-nums">
              거리 {Math.max(0, (1 - prog) * 15).toFixed(0)}m
            </div>
          )}
        </Panel>

        {!driving ? (
          <>
            <Callout title="운전 구간">
              다음 집까지 운전해요. 가는 길에 <b>갑자기 무언가 튀어나오면</b> 빨간 🛑 브레이크를 최대한 빨리 눌러요. 늦으면 사고예요.
            </Callout>
            <Btn tone="primary" onClick={() => setDriving(true)} className="self-end">
              🚚 출발
            </Btn>
          </>
        ) : (
          !out && (
            <Btn tone="primary" onClick={brake} className="!bg-[#E0412E] py-5 text-2xl">
              🛑 브레이크!
            </Btn>
          )
        )}
        {out && (
          <>
            <Result tone={out.tone}>{out.text}</Result>
            {out.real && <Callout title="실제로는">{out.real}</Callout>}
            {out.tone !== "info" && (
              <Btn tone="primary" onClick={next} className="self-end">
                {nextLabel()}
              </Btn>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Guide goal={phase === "find" ? "짐칸에서 이 집 상자 빨리 찾기" : phase === "scan" ? "초록 구간에서 스캔 누르기" : "부재·파손·반품은 규정대로"} day={day} />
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

      {phase === "find" && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>🚚 짐칸에서 <b>{town} {num}번지</b> 상자를 찾아요</span>
            <span className="tabular-nums">{Math.max(0, (FIND_MS - shown) / 1000).toFixed(1)}초</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full border border-[#1B2559] bg-white">
            <div className={`h-full ${frozen !== null ? "bg-[#1E8E55]" : shown > FIND_MS * 0.7 ? "bg-[#E0412E]" : "bg-[#3A7BFF]"}`} style={{ width: `${Math.max(0, 100 - (shown / FIND_MS) * 100)}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-2xl border-2 border-[#1B2559] bg-[#56627F] p-2">
            {cells.map((c, k) => (
              <button
                key={k}
                onClick={() => tapCell(k)}
                disabled={out !== null}
                className={`rounded-xl border-2 border-[#1B2559] bg-[#E8C48A] px-1 py-3 text-sm leading-tight text-[#1B2559] shadow-[2px_2px_0_#1B2559] active:translate-y-0.5 ${wrongCell === k ? "shake !bg-[#F7B8B0]" : ""} ${out && c.ok ? "!bg-[#BDEBC8]" : ""}`}
              >
                <span className="block font-bold">{c.town}</span>
                <span className="block text-xs">{c.num}번지</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === "scan" && (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold">📷 바코드에 초점이 맞을 때 눌러요{scanMiss > 0 && <span className="text-[#E0412E]"> · 빗나감 {scanMiss}</span>}</p>
          <div className="relative h-14 overflow-hidden rounded-2xl border-2 border-[#1B2559] bg-white">
            <div className="absolute inset-y-0 bg-[#BDEBC8]" style={{ left: `${ZONE[0] * 100}%`, width: `${(ZONE[1] - ZONE[0]) * 100}%` }} />
            <div className="absolute inset-y-2 left-0 right-0 mx-3 flex items-center justify-between opacity-40" aria-hidden>
              {Array.from({ length: 28 }, (_, k) => (
                <span key={k} className="h-full bg-[#1B2559]" style={{ width: k % 3 === 0 ? 3 : 1 }} />
              ))}
            </div>
            <div className="absolute inset-y-0 w-1.5 rounded bg-[#E0412E]" style={{ left: `calc(${marker * 100}% - 3px)` }} />
          </div>
          {!out && (
            <Btn tone="primary" onClick={scan} className="py-4 text-xl">
              📷 스캔!
            </Btn>
          )}
        </div>
      )}

      {phase === "sit" && sit && (
        <div className="grid gap-3">
          {sit.choices.map((c) => (
            <Btn key={c.label} tone={out && out.text === c.result ? "on" : "plain"} disabled={out !== null} onClick={() => choose(c, sit)} className={`text-left ${out && out.text !== c.result ? "opacity-40" : ""}`}>
              {c.label}
            </Btn>
          ))}
        </div>
      )}

      {out && (
        <>
          <Result tone={out.tone}>{out.text}</Result>
          {out.real && <Callout title="실제로는">{out.real}</Callout>}
          <Btn tone="primary" onClick={next} className="self-end">
            {nextLabel()}
          </Btn>
        </>
      )}
    </div>
  );
}
