import { useState } from "react";
import type { StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { evidence, issues, readCase, type Brief, type EvidenceId } from "./case";

export default function Preparation({ mem, change, note, done }: StageProps) {
  const file = readCase(mem);
  const [selected, setSelected] = useState<EvidenceId | null>(null);
  const [brief, setBrief] = useState<Brief>({});
  const [finished, setFinished] = useState(false);
  const supported = issues.filter((issue) => brief[issue.id] === issue.support).length;

  function assign(id: keyof Brief) {
    const next = { ...brief };
    if (selected) {
      const previous = issues.find((issue) => next[issue.id] === selected);
      if (previous) delete next[previous.id];
      next[id] = selected;
    } else {
      delete next[id];
    }
    setBrief(next);
    setSelected(null);
  }

  function submit() {
    mem.lawyer = { ...file, brief };
    change({ hp: -5, perf: [-4, 4, 8, 12][supported], stress: supported >= 2 ? 2 : 5 });
    if (supported) note("good", `쟁점 ${supported}개에 맞는 근거를 붙였어요.`);
    if (supported < issues.length) note("bad", "변론에 쓸 근거가 일부 부족했어요.");
    note("hard", "자료가 어디까지 입증하는지 따져야 했어요.");
    setFinished(true);
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-4">
        <Result
          tone={supported === issues.length ? "good" : supported ? "info" : "bad"}
          title={`근거를 붙인 쟁점 ${supported} / ${issues.length}개`}
          emoji="🗂️"
        />
        <Panel>
          <ul className="space-y-3">
            {issues.map((issue) => {
              const attached = brief[issue.id];
              const match = attached === issue.support;
              return (
                <li key={issue.id}>
                  <p className="font-bold">{match ? "✓" : "○"} {issue.title} · {attached ? evidence[attached].title : "자료 없음"}</p>
                  {!match && <p className="text-sm leading-relaxed">{issue.explanation}</p>}
                </li>
              );
            })}
          </ul>
        </Panel>
        <Btn tone="primary" onClick={done} className="self-end">법정으로 이동하기</Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <h3 className="font-display text-xl">변론 준비판</h3>
        <p className="mt-1 text-sm">자료를 하나 고르고 붙일 칸을 누르세요. 자료를 고르지 않은 채 칸을 누르면 떼어낼 수 있어요.</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {issues.map((issue) => {
            const attached = brief[issue.id];
            return (
              <Btn
                key={issue.id}
                onClick={() => assign(issue.id)}
                disabled={!selected && !attached}
                className="min-w-0 px-2 py-2 text-sm"
              >
                <span className="block font-bold">{issue.title}</span>
                <span className="mt-1 block text-xs opacity-75">{attached ? evidence[attached].title : "빈 칸"}</span>
              </Btn>
            );
          })}
        </div>
      </Panel>
      <Panel>
        <h3 className="font-bold">확보한 자료</h3>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {file.evidence.map((id) => (
            <Btn
              key={id}
              tone={selected === id ? "on" : "plain"}
              aria-pressed={selected === id}
              onClick={() => setSelected(selected === id ? null : id)}
              className="px-2 py-2 text-sm"
            >
              {evidence[id].title}
            </Btn>
          ))}
        </div>
        <p className="mt-3 min-h-10 text-sm leading-relaxed" aria-live="polite">
          {selected ? evidence[selected].detail : "자료를 누르면 내용을 읽을 수 있어요."}
        </p>
      </Panel>
      <Btn tone="primary" onClick={submit} className="self-end">변론 계획 확정하기</Btn>
    </div>
  );
}
