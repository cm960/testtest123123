import type { StageProps } from "../types";

type Expense = {
  id: string;
  item: string;
  proof: string;
  amount: number;
  deductible: boolean;
  reason: string;
};

type TaxCase = {
  shop: string;
  channel: string;
  clientLine: string;
  sales: { card: number; cash: number; orders: number; fee: number };
  expenses: Expense[];
  reviewField: "outputVat" | "inputVat" | "due";
};

function purchases(
  channel: string,
  fee: number,
  ingredients: { item: string; amount: number },
  supplies: { item: string; amount: number },
  unverified: { item: string; amount: number },
): Expense[] {
  return [
    {
      ...ingredients, id: "materials", proof: "가게 재료 · 세금계산서",
      deductible: true, reason: "가게 재료를 사고 세금계산서를 받았어요.",
    },
    {
      ...supplies, id: "packing", proof: "가게 포장재 · 부가세가 표시된 카드전표",
      deductible: true, reason: "사업용 포장재이고 카드전표에 부가세가 표시돼 있어요.",
    },
    {
      id: "platform", item: `${channel} 수수료`, amount: fee, proof: "가게 운영비 · 전자세금계산서",
      deductible: true, reason: "가게에서 쓴 수수료에 대한 세금계산서가 있어요.",
    },
    {
      id: "private", item: "가족 외식비", amount: 110_000, proof: "개인 지출 · 부가세가 표시된 카드전표",
      deductible: false, reason: "카드전표가 있어도 가게 일과 무관한 지출이에요.",
    },
    {
      ...unverified, id: "missing", proof: "가게 소모품 · 거래명세표만 있음",
      deductible: false, reason: "부가세 공제에 쓸 증빙을 추가로 받아야 해요.",
    },
  ];
}

export const taxCases: TaxCase[] = [
  {
    shop: "모퉁이 카페",
    channel: "배달앱",
    clientLine: "매장에서 카드와 현금을 받고, 배달앱으로도 주문을 받아요.",
    sales: { card: 6_600_000, cash: 1_100_000, orders: 2_200_000, fee: 220_000 },
    expenses: purchases("배달앱", 220_000, { item: "원두", amount: 1_650_000 }, { item: "테이크아웃 컵", amount: 550_000 }, { item: "냅킨", amount: 33_000 }),
    reviewField: "due",
  },
  {
    shop: "흙빛 도자기 공방",
    channel: "온라인 장터",
    clientLine: "매장에서 카드와 현금으로 팔고, 온라인 장터로도 컵을 보내요.",
    sales: { card: 5_500_000, cash: 880_000, orders: 3_300_000, fee: 330_000 },
    expenses: purchases("온라인 장터", 330_000, { item: "도자기용 흙", amount: 1_980_000 }, { item: "택배 상자", amount: 660_000 }, { item: "작업용 스펀지", amount: 44_000 }),
    reviewField: "inputVat",
  },
  {
    shop: "한 줄 문구점",
    channel: "쇼핑앱",
    clientLine: "가게에선 카드와 현금을 받고, 쇼핑앱에선 문구 세트를 팔아요.",
    sales: { card: 7_700_000, cash: 1_320_000, orders: 2_750_000, fee: 275_000 },
    expenses: purchases("쇼핑앱", 275_000, { item: "문구 세트 재료", amount: 2_200_000 }, { item: "포장 봉투", amount: 440_000 }, { item: "진열대 이름표", amount: 22_000 }),
    reviewField: "outputVat",
  },
];

type DayMemory = StageProps["mem"];

export function getTaxCase(mem: DayMemory) {
  return taxCases.find((taxCase) => taxCase.shop === mem.taxShop) ?? taxCases[0];
}

const won = new Intl.NumberFormat("ko-KR");
export const formatWon = (amount: number) => `${won.format(amount)}원`;

export function getTaxSummary(mem: DayMemory) {
  const { sales, expenses } = getTaxCase(mem);
  const gross = typeof mem.taxGrossSales === "number" ? mem.taxGrossSales : sales.card + sales.cash + sales.orders;
  const inputVat = typeof mem.taxInputVat === "number" ? mem.taxInputVat : expenses.reduce(
    (sum, expense) => sum + (expense.deductible ? expense.amount / 11 : 0), 0,
  );
  const outputVat = gross / 11;
  return { gross, outputVat, inputVat, due: outputVat - inputVat };
}
