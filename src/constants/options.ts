/** 口味标签（可多选） */
export const TASTE_OPTIONS = [
  { id: "xian", label: "鲜香" },
  { id: "suan", label: "酸爽" },
  { id: "tian", label: "微甜" },
  { id: "la", label: "香辣 / 麻辣" },
  { id: "qingdan", label: "清淡" },
  { id: "nongyu", label: "浓郁" },
  { id: "sucui", label: "酥脆" },
  { id: "ruannen", label: "软糯" },
] as const;

/** 功能 / 场景（可多选） */
export const FUNCTION_OPTIONS = [
  { id: "jianzhi", label: "减脂 / 低卡" },
  { id: "zengji", label: "增肌 / 高蛋白" },
  { id: "yangwei", label: "暖胃 / 滋补" },
  { id: "kuaishou", label: "快手（≤30 分钟）" },
  { id: "ertong", label: "儿童友好" },
  { id: "sutang", label: "控糖 / 少糖" },
  { id: "diyan", label: "低盐 / 少油" },
  { id: "yanke", label: "宴客 / 有仪式感" },
  { id: "xiaoye", label: "夜宵 / 小食" },
  { id: "sushi", label: "素食 / 斋菜" },
] as const;

export type TasteId = (typeof TASTE_OPTIONS)[number]["id"];
export type FunctionId = (typeof FUNCTION_OPTIONS)[number]["id"];
