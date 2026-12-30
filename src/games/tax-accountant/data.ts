import type { StageProps } from "../types";

type Expense = {
  id: string;
  item: string;
  proof: string;
  amount: number;
  deductible: boolean;
  why: string;
};

type TaxCase = {
  shop: string;
  channel: string;
  clientLine: string;
  sales: { card: number; cash: number; orders: number; fee: number };
  expenses: Expense[];
};

function purchases(
  channel: string,
  fee: number,
  ingredients: { item: string; amount: number },
  supplies: { item: string; amount: number },
  unverified: { item: string; amount: number },
  power: number,
  gift: { item: string; amount: number },
  fuel: number,
): Expense[] {
  return [
    { ...ingredients, id: "materials", proof: "가게 재료 · 세금계산서", deductible: true, why: "가게에서 쓰고 세금계산서도 있어요." },
    { ...supplies, id: "packing", proof: "가게 포장재 · 부가세가 표시된 카드전표", deductible: true, why: "가게에서 쓰고 카드전표에 부가세가 있어요." },
    { id: "platform", item: `${channel} 수수료`, amount: fee, proof: "가게 운영비 · 전자세금계산서", deductible: true, why: "가게 운영에 쓴 수수료예요." },
    { id: "power", item: "가게 전기요금", amount: power, proof: "가게 운영비 · 전자세금계산서", deductible: true, why: "가게에서 쓴 전기예요." },
    { id: "private", item: "가족 외식비", amount: 110_000, proof: "주말 저녁 · 부가세가 표시된 카드전표", deductible: false, why: "가게와 관계없는 지출이에요." },
    { ...unverified, id: "missing", proof: "가게 소모품 · 거래명세표만 있음", deductible: false, why: "세금계산서나 카드전표가 없어요." },
    { ...gift, id: "gift", proof: "거래처에 선물 · 세금계산서", deductible: false, why: "거래처 접대에 쓴 돈은 공제하지 않아요." },
    { id: "fuel", item: "승용차 주유비", amount: fuel, proof: "점주의 5인승 승용차 · 부가세가 표시된 카드전표", deductible: false, why: "일반 승용차 유지비는 공제하지 않아요." },
  ];
}

export const taxCases: TaxCase[] = [
  {
    shop: "모퉁이 카페",
    channel: "배달앱",
    clientLine: "매장에서 카드와 현금을 받고, 배달앱으로도 주문을 받아요.",
    sales: { card: 6_600_000, cash: 1_100_000, orders: 2_200_000, fee: 220_000 },
    expenses: purchases("배달앱", 220_000, { item: "원두", amount: 1_650_000 }, { item: "테이크아웃 컵", amount: 550_000 }, { item: "냅킨", amount: 33_000 }, 220_000, { item: "과일 바구니", amount: 88_000 }, 77_000),
  },
  {
    shop: "흙빛 도자기 공방",
    channel: "온라인 장터",
    clientLine: "매장에서 카드와 현금으로 팔고, 온라인 장터로도 컵을 보내요.",
    sales: { card: 5_500_000, cash: 880_000, orders: 3_300_000, fee: 330_000 },
    expenses: purchases("온라인 장터", 330_000, { item: "도자기용 흙", amount: 1_980_000 }, { item: "택배 상자", amount: 660_000 }, { item: "작업용 스펀지", amount: 44_000 }, 330_000, { item: "수건 세트", amount: 66_000 }, 99_000),
  },
  {
    shop: "한 줄 문구점",
    channel: "쇼핑앱",
    clientLine: "가게에선 카드와 현금을 받고, 쇼핑앱에선 문구 세트를 팔아요.",
    sales: { card: 7_700_000, cash: 1_320_000, orders: 2_750_000, fee: 275_000 },
    expenses: purchases("쇼핑앱", 275_000, { item: "문구 세트 재료", amount: 2_200_000 }, { item: "포장 봉투", amount: 440_000 }, { item: "진열대 이름표", amount: 22_000 }, 165_000, { item: "텀블러 세트", amount: 99_000 }, 55_000),
  },
];

type DayMemory = StageProps["mem"];

export function getTaxCase(mem: DayMemory) {
  return taxCases.find((taxCase) => taxCase.shop === mem.taxShop) ?? taxCases[0];
}

const won = new Intl.NumberFormat("ko-KR");
export const formatWon = (amount: number) => `${won.format(amount)}원`;

export type Filed = Record<string, "deduct" | "exclude">;

/** 플레이어가 나눈 증빙. 분류 단계를 건너뛰고 들어오면 바르게 나눈 것으로 본다. */
export function getFiled(mem: DayMemory): Filed {
  return (mem.taxFiled as Filed | undefined) ?? Object.fromEntries(getTaxCase(mem).expenses.map((e) => [e.id, e.deductible ? "deduct" : "exclude"]));
}

export function getTaxSummary(mem: DayMemory, filed: Filed) {
  const { sales, expenses } = getTaxCase(mem);
  const gross = sales.card + sales.cash + sales.orders;
  const purchase = expenses.reduce((sum, e) => sum + (filed[e.id] === "deduct" ? e.amount : 0), 0);
  const outputVat = gross / 11;
  const inputVat = purchase / 11;
  return { gross, purchase, outputVat, inputVat, due: outputVat - inputVat };
}

/** 옮겨 적다가 숫자가 바뀌거나 한 자리가 빠진 금액 */
export function mistype(amount: number) {
  if (amount === 0) return 1;
  const digits = String(amount);
  for (let i = 0; i < digits.length - 1; i++) {
    if (digits[i] === digits[i + 1] || (i === 0 && digits[1] === "0")) continue;
    return Number(digits.slice(0, i) + digits[i + 1] + digits[i] + digits.slice(i + 2));
  }
  return Math.floor(amount / 10);
}
