import { useState } from "react";
import type { StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { evidence, readCase, type EvidenceId } from "./case";

type Site = {
  title: string;
  icon: string;
  hint: string;
  action: string;
  evidence?: EvidenceId;
};

const building: { floor: string; sites: Site[] }[] = [
  {
    floor: "2층 · 공사 구역",
    sites: [
      {
        title: "배관 연결부", icon: "🔧", hint: "관리인과 함께 점검한 기사의 기록을 확인할 수 있어요.",
        action: "점검 기록 받기", evidence: "inspection",
      },
      {
        title: "옆 점포", icon: "🚪", hint: "문이 잠겨 있어요. 점주가 돌아오면 확인할 수 있도록 연락을 남겨요.",
        action: "확인 요청 남기기",
      },
    ],
  },
  {
    floor: "1층 · 누수 현장",
    sites: [
      {
        title: "공방 천장", icon: "📷", hint: "의뢰인의 허락을 받아 물이 떨어진 지점과 주변을 찍을 수 있어요.",
        action: "현장 촬영하기", evidence: "photo",
      },
      {
        title: "공방 사진첩", icon: "🖼️", hint: "의뢰인이 공사 전에 같은 자리에서 찍은 사진을 찾아 줬어요.",
        action: "공사 전 사진 받기", evidence: "oldPhoto",
      },
    ],
  },
  {
    floor: "출입구 · 관리실",
    sites: [
      {
        title: "관리실", icon: "📋", hint: "관리인이 작업 시작과 누수 신고가 적힌 부분을 보여 줄 수 있어요.",
        action: "일지 사본 받기", evidence: "log",
      },
    ],
  },
];
const visitLimit = 3;

export default function Investigation({ mem, change, note, done }: StageProps) {
  const [selected, setSelected] = useState<Site | null>(null);
  const [visited, setVisited] = useState<Site[]>([]);
  const [finished, setFinished] = useState(false);
  const found = visited.flatMap((site) => site.evidence ? [site.evidence] : []);
  const checked = selected !== null && visited.includes(selected);
  const hasInspection = found.includes("inspection");
  const hasLog = found.includes("log");

  function inspect(site: Site) {
    setVisited([...visited, site]);
    change({ hp: -3, stress: site.evidence ? 0 : 2 });
    if (!site.evidence) note("good", "옆 점포에 확인 요청을 남겼어요.");
  }

  function conclude() {
    const file = readCase(mem);
    mem.lawyer = { ...file, evidence: [...new Set([...file.evidence, ...found])] };
    const corroboration = Number(hasInspection) + Number(hasLog);
    change({ perf: [-4, 6, 12][corroboration], stress: corroboration === 0 ? 5 : 0 });
    if (hasInspection) note("good", "점검 기록으로 누수 원인을 확인했어요.");
    if (hasLog) note("good", "일지에서 작업·신고 시각을 확인했어요.");
    if (!hasInspection) note("bad", "누수 원인을 뒷받침할 기록이 없었어요.");
    note("hard", "짧은 시간에 조사 동의를 받아야 했어요.");
    setFinished(true);
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-4">
        <Result
          tone={hasInspection && hasLog ? "good" : found.length ? "info" : "bad"}
          title={found.length ? `현장 자료 ${found.length}건 확보` : "현장에서 확보한 자료가 없어요"}
          emoji="🔎"
        />
        {found.length > 0 && (
          <Panel>
            <ul className="space-y-2">
              {found.map((id) => (
                <li key={id}><strong>{evidence[id].title}</strong> · {evidence[id].detail}</li>
              ))}
            </ul>
          </Panel>
        )}
        <Btn tone="primary" onClick={done} className="self-end">현장 떠나기</Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xl">현장 배치도</h3>
          <span className="text-sm font-bold tabular-nums" aria-live="polite">조사 {visited.length} / {visitLimit}</span>
        </div>
        <div className="mt-3 overflow-hidden rounded-2xl border-2 border-[#1B2559]">
          {building.map(({ floor, sites }) => (
            <div key={floor} className="border-b-2 border-[#1B2559] bg-[#F3F8FF] px-3 py-2.5 last:border-b-0">
              <p className="text-sm font-bold">{floor}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {sites.map((site) => (
                  <Btn
                    key={site.title}
                    onClick={() => setSelected(site)}
                    tone={site === selected ? "on" : "plain"}
                    aria-pressed={site === selected}
                    className="flex items-center gap-2 px-2 py-2 text-left"
                  >
                    <span aria-hidden className="text-xl">{visited.includes(site) ? "✓" : site.icon}</span>
                    <span>{site.title}</span>
                  </Btn>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {selected && (
        <Panel>
          <div aria-live="polite">
            <h3 className="font-bold">{selected.title}</h3>
            <p className="mt-1 leading-relaxed">
              {checked
                ? selected.evidence
                  ? evidence[selected.evidence].detail
                  : "점주에게 요청을 남겼어요. 오늘 조사에 쓸 수 있는 자료는 아직 없어요."
                : selected.hint}
            </p>
          </div>
          {!checked && visited.length < visitLimit && (
            <Btn tone="primary" onClick={() => inspect(selected)} className="mt-3">{selected.action}</Btn>
          )}
          {!checked && visited.length === visitLimit && <p className="mt-2 text-sm font-bold">현장 조사 시간이 끝났어요.</p>}
        </Panel>
      )}
      <Btn tone="primary" onClick={conclude} disabled={visited.length === 0} className="self-end">조사 결과 정리하기</Btn>
    </div>
  );
}
