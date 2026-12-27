export const evidence = {
  intake: {
    title: "첫 상담 메모",
    detail: "의뢰인은 위층 배관 공사가 있던 날, 자기 공방의 천장에서 물이 떨어졌다고 말했어요.",
  },
  timeline: {
    title: "의뢰인 진술",
    detail: "의뢰인은 오전 10시 40분쯤 처음 물방울을 봤다고 기억해요.",
  },
  receipt: {
    title: "복구비 영수증",
    detail: "공방 천장 건조와 복구에 280만 원을 결제한 내역이에요.",
  },
  estimate: {
    title: "선반 교체 견적서",
    detail: "선반을 바꾸는 데 140만 원이 들 것으로 안내받았어요. 결제 내역은 없어요.",
  },
  inspection: {
    title: "배관 점검 기록",
    detail: "점검 중 새 연결부에서 물이 샜고 공방 천장 같은 자리에서 물방울이 떨어졌어요. 연결부를 조인 후 재시험에서는 멈췄어요.",
  },
  photo: {
    title: "누수 현장 사진",
    detail: "공방 천장에서 물이 떨어진 위치와 촬영 시각이 남아 있어요.",
  },
  log: {
    title: "관리실 일지",
    detail: "오전 10시 위층 배관 작업 시작, 오전 11시 아래층 누수 신고가 기록돼 있어요.",
  },
  oldPhoto: {
    title: "공사 전 사진",
    detail: "공사 전에도 천장에 작은 얼룩이 있었어요. 사진만으로 그 얼룩이 왜 생겼는지는 알 수 없어요.",
  },
};

export type EvidenceId = keyof typeof evidence;
type IssueId = "timeline" | "cause" | "damage";
type Issue = {
  id: IssueId;
  title: string;
  support: EvidenceId;
  question: string;
  opposition?: string;
  verified: string;
  limited: string;
  overclaim: string;
  explanation: string;
};

export const issues: Issue[] = [
  {
    id: "timeline",
    title: "시간 순서",
    support: "log",
    question: "위층 작업과 공방의 신고는 각각 언제였습니까?",
    verified: "관리실에 오전 10시 작업 시작과 오전 11시 누수 신고가 기록돼 있습니다.",
    limited: "의뢰인은 작업을 하던 날 누수를 봤다고 기억합니다. 정확한 시각은 더 확인해야 합니다.",
    overclaim: "공사를 시작하자마자 누수가 생겼습니다. 의뢰인이 그렇게 기억합니다.",
    explanation: "작업 시작과 누수 신고 시각은 관리실 일지에서 확인할 수 있어요.",
  },
  {
    id: "cause",
    title: "누수 원인",
    support: "inspection",
    question: "이번에 떨어진 물이 어디에서 왔다고 보십니까?",
    opposition: "천장 얼룩은 우리 공사 전부터 있었습니다.",
    verified: "기존 얼룩과 별개로, 배관 점검 때 교체한 연결부에서 같은 자리로 물이 새는 것을 확인했습니다.",
    limited: "천장에서 물이 떨어졌지만, 확보한 자료만으로는 물이 나온 곳까지 확인하기 어렵습니다.",
    overclaim: "누수가 있었으니 천장의 예전 얼룩까지 모두 이번 공사 탓입니다.",
    explanation: "물방울이 떨어진 곳은 사진에, 누수 원인을 보여 주는 시험 결과는 배관 점검 기록에 남아 있어요.",
  },
  {
    id: "damage",
    title: "확인된 지출",
    support: "receipt",
    question: "의뢰인이 실제로 지출했다고 확인된 비용은 얼마입니까?",
    opposition: "선반 교체비는 아직 지불하지 않은 견적 금액입니다.",
    verified: "복구비 영수증에서 확인한 실제 지출액은 280만 원입니다. 선반 교체 견적은 별도로 살피겠습니다.",
    limited: "준비한 자료로는 실제 지출액을 뒷받침하기 어렵습니다. 결제 내역을 더 확인하겠습니다.",
    overclaim: "천장 복구와 선반 교체에 합쳐서 420만 원을 이미 지출했습니다.",
    explanation: "예상 비용은 견적서로, 결제액은 영수증으로 확인해요.",
  },
];

export type Brief = Partial<Record<IssueId, EvidenceId>>;
type CaseFile = { evidence: EvidenceId[]; brief: Brief };

export function readCase(mem: Record<string, unknown>): CaseFile {
  return (mem.lawyer as CaseFile | undefined) ?? { evidence: ["intake"], brief: {} };
}
