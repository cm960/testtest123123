import { useMemo, useRef, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel } from "../ui";

type Scene = { emoji: string; place: string; text: string; options: { t: string; ok: boolean }[]; why: string; miss: string };
const scenes: Scene[] = [
  {
    emoji: "🍳",
    place: "주방",
    text: "가스레인지 위 기름 냄비에서 불길이 확 올라와요.",
    options: [
      { t: "냄비 뚜껑이나 젖은 담요로 덮어 공기를 막는다", ok: true },
      { t: "컵에 물을 받아 냄비에 붓는다", ok: false },
      { t: "부채로 세게 부쳐 불을 날린다", ok: false },
    ],
    why: "기름 불에 물을 부으면 뜨거운 기름이 튀면서 불이 더 커져요. 뚜껑이나 젖은 담요로 덮어 공기를 막고, 가스레인지 불도 꺼요.",
    miss: "기름 냄비 불에는 물 대신 덮어서 공기를 막아야 해요.",
  },
  {
    emoji: "🔌",
    place: "거실",
    text: "멀티탭 콘센트에서 타닥타닥 불꽃이 튀고 작은 불이 붙었어요.",
    options: [
      { t: "전기를 먼저 차단하고 소화기를 쓴다", ok: true },
      { t: "바로 물을 뿌린다", ok: false },
      { t: "손으로 플러그를 잡아 뽑는다", ok: false },
    ],
    why: "전기가 흐르는 곳에 물을 뿌리면 감전될 수 있어요. 차단기로 전기를 먼저 끊고 소화기로 꺼요. 불붙은 플러그를 맨손으로 만지는 것도 위험해요.",
    miss: "전기 불에는 물보다 전기 차단이 먼저예요.",
  },
  {
    emoji: "📦",
    place: "창고",
    text: "종이 상자와 나무 의자에 불이 붙었어요. 전기나 기름은 없어요.",
    options: [
      { t: "물을 뿌려 불을 끄고 남은 불씨까지 식힌다", ok: true },
      { t: "모래를 한 줌만 뿌리고 나간다", ok: false },
      { t: "문을 활짝 열어 바람을 들인다", ok: false },
    ],
    why: "종이나 나무처럼 흔한 물건이 타는 불은 물로 끄는 게 좋아요. 다 꺼진 것 같아도 속에 불씨가 남을 수 있어서 충분히 식혀요. 바람이 들면 불이 더 커져요.",
    miss: "종이·나무 불은 물로 충분히 꺼야 해요.",
  },
  {
    emoji: "🔥",
    place: "보일러실",
    text: "가스 냄새가 진하게 나고, 가스관 근처에서 불꽃이 보여요.",
    options: [
      { t: "가스 밸브를 먼저 잠근다", ok: true },
      { t: "환풍기 스위치를 켠다", ok: false },
      { t: "바로 물을 뿌린다", ok: false },
    ],
    why: "가스가 계속 새어 나오면 불이 다시 붙어요. 밸브를 잠가 가스를 먼저 끊어요. 가스 냄새가 날 때 전기 스위치를 켜면 작은 불꽃이 생겨 위험해요.",
    miss: "가스 불은 밸브부터 잠가야 해요.",
  },
];

export default function FireType({ change, note, done }: StageProps) {
  const list = useMemo(() => scenes.map((s) => ({ ...s, options: shuffle(s.options) })), []);
  const [i, setI] = useState(0);
  const [pickd, setPickd] = useState<number | null>(null);
  const rightRef = useRef(0);
  const [end, setEnd] = useState(false);
  const s = list[i];

  const choose = (k: number) => {
    setPickd(k);
    change({ hp: -2 });
    if (s.options[k].ok) {
      rightRef.current++;
      change({ perf: 6 });
    } else {
      change({ perf: -5, stress: 4 });
      note("bad", s.miss);
    }
  };
  const next = () => {
    setPickd(null);
    if (i + 1 >= list.length) {
      if (rightRef.current === list.length) note("good", "불의 종류마다 알맞은 방법으로 불을 껐어요.");
      setEnd(true);
    } else setI(i + 1);
  };

  if (end) {
    return (
      <div className="flex flex-col gap-4">
        <Callout tone={rightRef.current >= 3 ? "good" : "info"} title={`${list.length}곳 중 ${rightRef.current}곳을 알맞게 판단했어요`}>
          불마다 끄는 법이 달라요. 기름은 덮고, 전기는 끊고, 가스는 잠그고, 종이·나무는 물로 꺼요.
        </Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          안으로 들어가기
        </Btn>
      </div>
    );
  }

  const o = pickd === null ? null : s.options[pickd];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[#1B2559]/70">
        현장 {i + 1} / {list.length}
      </p>
      <Panel>
        <div className="flex gap-4">
          <span className="text-5xl" aria-hidden>{s.emoji}</span>
          <div>
            <h3 className="text-xl font-bold">{s.place}</h3>
            <p className="mt-1 leading-relaxed break-keep">{s.text}</p>
          </div>
        </div>
      </Panel>
      {o === null ? (
        <div className="grid gap-3">
          {s.options.map((op, k) => (
            <Btn key={op.t} onClick={() => choose(k)} className="text-left">
              {op.t}
            </Btn>
          ))}
        </div>
      ) : (
        <>
          <Callout tone={o.ok ? "good" : "bad"} title={o.ok ? "불이 잡혔어요!" : "앗, 불이 더 커질 뻔했어요"}>
            {s.why}
          </Callout>
          <Btn tone="primary" onClick={next} className="self-end">
            {i + 1 >= list.length ? "판단 마치기" : "다음 방"}
          </Btn>
        </>
      )}
    </div>
  );
}
