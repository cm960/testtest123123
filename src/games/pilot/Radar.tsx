import { useEffect, useMemo, useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, Guide, How, paint, poly, Screen, Sides, TimeBar, todayOf, useArrows, useFrame, type Input } from "./Parts";

const W = 360;
const H = 270;
const LIMIT = 44;
/** 화면 위까지 보이는 앞날(초), 1초의 높이, 비행기 자리 */
const AHEAD = 8;
const PER = 28;
const Y = 232;
const SIT = 1.2;
const RED = 7;

export default function Radar({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const map = useMemo(() => {
    const rows: { t: number; x: number; s: number }[] = [];
    let gap = 50;
    for (let t = 6; t < LIMIT - 3; t += 5.2) {
      let next = 20 + Math.random() * 60;
      if (Math.abs(next - gap) < 16) next = gap + (gap < 50 ? 24 : -24);
      gap = Math.max(gap - 46, Math.min(gap + 46, next));
      for (let x = gap - day.gap - RED; x > -8; x -= 17) rows.push({ t: t + Math.random() * 0.7, x, s: 0.85 + Math.random() * 0.25 });
      for (let x = gap + day.gap + RED; x < 108; x += 17) rows.push({ t: t + Math.random() * 0.7, x, s: 0.85 + Math.random() * 0.25 });
    }
    const shake = [8.4, 18.8, 29.2].map((t) => ({ from: t + Math.random() * 0.3, to: t + 2 }));
    return { rows, shake };
  }, [day.gap]);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [belt, setBelt] = useState(false);
  const [ui, setUi] = useState({ left: LIMIT, msg: "", bad: false });
  const cv = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<Input>({ x: 0, y: 0 }).current;
  const g = useRef({ t: 0, x: 50, vx: 0, sat: 0, belt: 0, hit: 0, loose: 0, drawn: 0 }).current;
  useArrows(phase === "run", input);

  const draw = (bump: number) =>
    paint(cv.current, W, H, (c) => {
      c.fillStyle = "#0E1A33";
      c.fillRect(0, 0, W, H);
      c.save();
      c.translate(Math.sin(g.t * 60) * bump, Math.cos(g.t * 47) * bump);
      const px = (x: number) => 20 + x * 3.2;
      const py = (t: number) => Y - (t - g.t) * PER;
      c.strokeStyle = "#35507F";
      c.lineWidth = 1.2;
      for (const r of [80, 160, 240]) {
        c.beginPath();
        c.arc(px(g.x), Y, r, Math.PI, 0);
        c.stroke();
      }
      c.strokeStyle = "#E58BFF";
      c.setLineDash([9, 7]);
      c.lineDashOffset = -g.t * PER;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(px(50), 0);
      c.lineTo(px(50), H);
      c.stroke();
      c.setLineDash([]);
      for (const s of map.shake) {
        const top = py(s.to);
        const bottom = py(s.from);
        if (bottom < 0 || top > H) continue;
        c.fillStyle = "rgba(255,159,69,.28)";
        c.fillRect(0, top, W, bottom - top);
        c.strokeStyle = "#FF9F45";
        c.lineWidth = 2.2;
        for (let y = top + 9; y < bottom; y += 15) {
          c.beginPath();
          for (let x = 0; x <= W; x += 9) c.lineTo(x, y + ((x / 9) % 2 ? 4 : -4));
          c.stroke();
        }
      }
      const near = map.rows.filter((r) => r.t > g.t - 2.5 && r.t < g.t + AHEAD + 3);
      for (const [k, color] of [[1.65, "#3FAE5A"], [1.32, "#F2D13C"], [1, "#E0412E"]] as const)
        for (const r of near) {
          const q = RED * 3.2 * r.s * k;
          c.fillStyle = color;
          c.beginPath();
          c.arc(px(r.x), py(r.t), q, 0, 7);
          c.arc(px(r.x) + q * 0.4, py(r.t) - q * 0.35, q * 0.72, 0, 7);
          c.fill();
        }
      c.restore();
      c.save();
      c.translate(px(g.x), Y);
      c.rotate(g.vx * 0.014);
      const wing: [number, number][] = [[0, -17], [3.5, -5], [17, 5], [17, 9], [3, 5], [2.4, 13], [7, 17], [-7, 17], [-2.4, 13], [-3, 5], [-17, 9], [-17, 5], [-3.5, -5]];
      poly(c, wing, "#fff");
      c.strokeStyle = "#0E1A33";
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();
    });

  const finish = () => {
    const off = Math.abs(g.x - 50) > 15;
    const long = g.belt > 26;
    let pts = 11;
    if (g.hit > 0.3) pts -= Math.min(12, 3 + Math.round(g.hit * 3));
    if (g.loose > 0.3) pts -= Math.min(9, 2 + Math.round(g.loose * 2.5));
    if (off) pts -= 2;
    if (long) pts -= 2;
    g.belt = long ? 99 : g.belt;
    change({ perf: Math.max(-11, pts), hp: -5 - Math.round(day.hp / 2), stress: pts >= 7 ? 3 : 8 });
    if (g.hit <= 0.3) note("good", "위험한 비구름을 모두 피했어요.");
    else note("bad", "비구름 속으로 들어가 크게 흔들렸어요.");
    if (g.loose > 0.3) note("bad", "안전띠 표시등을 늦게 켰어요.");
    note("hard", "승객이 편히 쉬는 동안에도 레이더를 봤어요.");
    setPhase("end");
  };
  useFrame(phase === "run", (dt) => {
    g.t += dt;
    g.vx += (input.x * 95 - g.vx * 2.4) * dt;
    g.x += g.vx * dt;
    if (g.x < 2 || g.x > 98) {
      g.x = Math.max(2, Math.min(98, g.x));
      g.vx = 0;
    }
    g.sat = belt ? g.sat + dt : 0;
    if (belt) g.belt += dt;
    const inRed = map.rows.some((r) => Math.hypot((r.x - g.x) * 3.2, (r.t - g.t) * PER) < RED * 3.2 * r.s + 4);
    const inShake = map.shake.some((s) => g.t > s.from && g.t < s.to);
    if (inRed) g.hit += dt;
    if (inShake && g.sat < SIT) g.loose += dt;
    if (g.t >= LIMIT) return finish();
    draw(inRed ? 5 : inShake ? 2.5 : 0);
    if (g.t - g.drawn < 0.2) return;
    g.drawn = g.t;
    const soon = map.shake.some((s) => s.from > g.t && s.from < g.t + 3);
    const [msg, bad] = inRed
      ? ["비구름 속이에요. 빠져나가세요", true]
      : inShake
        ? g.sat < SIT
          ? ["서 있던 승객이 비틀거려요", true]
          : ["모두 앉아 있어 다친 사람이 없어요", false]
        : soon && !belt
          ? ["앞에 흔들리는 하늘이 있어요", true]
          : ["분홍 점선이 제주로 가는 길이에요", false];
    setUi({ left: LIMIT - g.t, msg: msg as string, bad: bad as boolean });
    if (root.current) {
      const next = map.rows.filter((r) => r.t > g.t - 0.8);
      const row = next.filter((r) => r.t < (next[0]?.t ?? 0) + 2).map((r) => r.x).sort((a, b) => a - b);
      const edges = [-10, ...row, 110];
      let to = 50;
      let best = 25;
      if (row.length) edges.forEach((e, i) => i && e - edges[i - 1] > best && ((best = e - edges[i - 1]), (to = (e + edges[i - 1]) / 2)));
      root.current.dataset.sim = JSON.stringify({ x: Math.round(g.x), to: Math.round(to), belt: map.shake.some((s) => s.from < g.t + 2.4 && s.to > g.t) });
    }
  });
  useEffect(() => {
    if (phase === "run") draw(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const clean = g.hit <= 0.3;
  const safe = g.loose <= 0.3;
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="빨간 비구름을 피해 제주로 가요." />
      {phase === "ready" && (
        <>
          <How
            rows={[
              [<i key="a" className="block size-7 rounded-full bg-[#E0412E]" />, "빨간 곳은 위험한 비구름이에요", "초록과 노랑은 지나가도 괜찮아요."],
              [<b key="b" className="text-[#A85600]">≋</b>, "주황 물결은 흔들리는 하늘이에요", "닿기 전에 안전띠 표시등을 켜고, 지나면 꺼요."],
              ["◀▶", "비행기는 조금 늦게 움직여요", "구름 사이 틈이 보이면 미리 방향을 돌려요."],
            ]}
          />
          <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>레이더 켜기</Btn>
        </>
      )}
      {phase === "run" && (
        <Board>
          <TimeBar left={ui.left} total={LIMIT} />
          <div ref={root} className="flex flex-col gap-3" data-sim="">
            <Screen ref={cv} w={W} h={H} label="비구름이 보이는 기상레이더" className="mx-auto max-w-xl" />
            <p role="status" className={`min-h-6 text-center font-semibold ${ui.bad ? "text-[#C22F1D]" : ""}`}>{ui.msg}</p>
            <Sides input={input}>
              <Btn data-act="belt" aria-pressed={belt} className={`!px-2 ${belt ? "!bg-[#FFC93C]" : ""}`} onClick={() => setBelt(!belt)}>안전띠 {belt ? "켜짐" : "꺼짐"}</Btn>
            </Sides>
          </div>
        </Board>
      )}
      {phase === "end" && (
        <>
          <Result tone={clean && safe ? "good" : g.hit > 2 || g.loose > 2 ? "bad" : "info"} title={clean ? "비구름을 모두 피했어요" : `비구름 속에 ${g.hit.toFixed(1)}초 있었어요`}>
            {!safe ? "안전띠를 매지 못한 승객이 넘어질 뻔했어요" : g.belt > 90 ? "표시등이 오래 켜져 화장실에 못 간 승객이 있어요" : Math.abs(g.x - 50) > 15 ? "길에서 벗어나 연료를 더 썼어요" : "승객이 편안하게 쉬었어요"}
          </Result>
          <Callout title="실제로는 이래요">자동으로 날 때도 조종사는 레이더와 계기를 계속 살펴요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>관제탑에 알리기</Btn>
        </>
      )}
    </div>
  );
}
