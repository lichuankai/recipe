/** 餐次 */
export const MEAL_SLOT_OPTIONS = [
  { id: "breakfast", label: "早餐" },
  { id: "lunch", label: "午餐" },
  { id: "dinner", label: "晚餐" },
  { id: "late_night", label: "夜宵" },
  { id: "afternoon", label: "下午茶" },
  { id: "brunch", label: "早午餐" },
] as const;

/** 口味标签 */
export const TASTE_OPTIONS = [
  { id: "sour", label: "酸" },
  { id: "sweet", label: "甜" },
  { id: "spicy", label: "辣" },
  { id: "salty", label: "咸" },
  { id: "fresh", label: "鲜" },
  { id: "numbing", label: "麻" },
  { id: "light", label: "清淡" },
  { id: "rich", label: "浓郁" },
  { id: "aromatic", label: "香醇" },
  { id: "crispy", label: "酥脆" },
] as const;

/** 功能 / 场景 */
export const FUNCTION_OPTIONS = [
  { id: "lose_weight", label: "减脂低卡" },
  { id: "high_protein", label: "增肌高蛋白" },
  { id: "warm_stomach", label: "暖胃养生" },
  { id: "quick", label: "快手菜（30分钟内）" },
  { id: "guest", label: "宴客硬菜" },
  { id: "kid_friendly", label: "儿童友好" },
  { id: "elderly", label: "软烂易消化" },
  { id: "vegetarian", label: "素食 / 少肉" },
  { id: "budget", label: "经济实惠" },
  { id: "seasonal", label: "应季时令" },
] as const;
