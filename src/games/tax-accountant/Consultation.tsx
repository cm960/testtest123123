import { useState } from "react";
import { Check, FolderOpen } from "lucide-react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { taxCases } from "./data";

let lastShop = "";

export default function Consultation({ mem, change, note, done }: StageProps) {
  const [client] = useState(() => pick(taxCases.filter((c) => c.shop !== lastShop)));
  const [documents] = useState(() => shuffle([
    { title: "매장 카드 매출표", needed: true },
    { title: "매장 현금영수증 매출표", needed: true },
    { title: `${client.channel} 정산서`, needed: true },
    { title: "가게 비용 증빙", needed: true },
    { title: "매장 상품 목록", needed: false },
    { title: "개인 카드 전체 내역", needed: false },
  ]));
  const [selected, setSelected] = useState<string[]>([]);
  const [omitted, setOmitted] = useState<string[] | null>(null);
  const requiredCount = documents.filter((document) => document.needed).length;

  function toggle(title: string) {
    setSelected((current) => current.includes(title) ? current.filter((item) => item !== title) : [...current, title]);
  }

  function sendRequest() {
    if (selected.length !== requiredCount || omitted) return;
    const missing = documents.filter((document) => document.needed && !selected.includes(document.title));
    setOmitted(missing.map((document) => document.title));
    mem.taxShop = client.shop;
    lastShop = client.shop;
    delete mem.taxFiled;
    change({ perf: missing.length ? 3 - missing.length * 4 : 14, hp: -5 - missing.length * 2, stress: missing.length * 3 });
    if (missing.length) {
      note("bad", "빠진 자료를 다시 요청했어요.");
      note("hard", "필요한 자료를 제때 모으기 어려워요.");
    } else {
      note("good", "신고 자료를 한 번에 모았어요.");
    }
  }

  if (omitted) {
    return (
      <div className="grid gap-4">
        <Result tone={omitted.length ? "info" : "good"} title={omitted.length ? "빠진 자료를 다시 받았어요" : "신고 자료를 받았어요"} emoji="📂">
          {omitted.length > 0 && omitted.join(" · ")}
        </Result>
        <Btn type="button" tone="primary" onClick={done} className="justify-self-end">자료 펼치기</Btn>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <Panel>
        <p className="font-bold">{client.shop} 점주</p>
        <p className="mt-1">{client.clientLine}</p>
        <p className="mt-2 text-sm text-[#1B2559]/75">일반과세자 · 부가세 신고</p>
      </Panel>
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="tax-documents-title" className="flex items-center gap-2 font-bold">
            <FolderOpen size={20} aria-hidden="true" />
            자료 요청함
          </h3>
          <span className="text-sm font-semibold tabular-nums" aria-live="polite">{selected.length} / {requiredCount}개</span>
        </div>
        <p className="mt-1 text-sm text-[#1B2559]/75">신고에 필요한 서류 {requiredCount}개를 담아요.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2" role="group" aria-labelledby="tax-documents-title">
          {documents.map(({ title }) => {
            const on = selected.includes(title);
            return (
              <Btn
                key={title}
                type="button"
                tone={on ? "on" : "plain"}
                aria-pressed={on}
                disabled={!on && selected.length === requiredCount}
                onClick={() => toggle(title)}
                className="flex items-center gap-2 px-3 text-left text-sm sm:text-base"
              >
                <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded border-2 border-current">
                  {on && <Check size={15} strokeWidth={3} />}
                </span>
                {title}
              </Btn>
            );
          })}
        </div>
        <div className="mt-4 flex justify-end">
          <Btn type="button" tone="primary" onClick={sendRequest} disabled={selected.length !== requiredCount}>자료 요청 보내기</Btn>
        </div>
      </Panel>
    </div>
  );
}
