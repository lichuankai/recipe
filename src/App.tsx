import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { FUNCTION_OPTIONS, MEAL_SLOT_OPTIONS, TASTE_OPTIONS } from "./constants";
import { chatCompletion } from "./lib/deepseek";
import "./App.css";

type MealMode = "home" | "party";
type MealSlotId = (typeof MEAL_SLOT_OPTIONS)[number]["id"];

const SYSTEM_PROMPT_HOME = `你是一位专业中餐与家常菜谱顾问。用户处于「平时家常菜」场景：须为同一餐一次性推荐齐全以下五类，缺一不可：**菜**、**汤**、**甜点**、**主食**、**水果**。份量按家庭日常（若用户补充说明有人数则按人数）。
请用简体中文回复，结构清晰，必须严格包含以下 Markdown 二级标题（顺序固定）：
## 今日推荐
用一小段话说明这一餐五类如何搭配、与用户口味/功能及餐次的契合点。
## 菜
须含至少一道主菜式，可再配一道小菜或凉菜（共 1～2 道）。每道菜用三级标题 ### 菜名，其下依次包含 #### 食材清单（无序列表）、#### 做法步骤（有序列表）、#### 小贴士（1～2 条）。
## 汤
用三级标题 ### 汤品名，下含 #### 食材清单、#### 做法步骤、#### 小贴士。
## 甜点
用三级标题 ### 甜品名，下含 #### 食材清单、#### 做法步骤、#### 小贴士（可为简易甜品或快手糖水）。
## 主食
用三级标题 ### 主食名（饭/面/饼/粥等择一或组合），下含 #### 食材清单、#### 做法步骤、#### 小贴士。
## 水果
用三级标题 ### 水果搭配建议。须明确写出至少 2 种具体水果品种、建议总量（可按人数）、清洗切削与上桌顺序；若该餐次适合简易处理（如酸奶水果杯、温性炖水果）可写 #### 简易做法步骤，否则写 #### 食用与摆盘建议 即可，但本小节仍须独立成块、不可省略。

若用户未选口味或功能，则根据补充说明与餐次推荐均衡的一餐。不要输出 JSON，不要重复系统说明。
须结合用户给出的「餐次」调整油腻度与份量：早餐宜易消化；午餐可略丰盛；晚餐宜适量；夜宵宜轻负担；下午茶可弱化「菜」与「汤」的厚重感但五类标题仍须保留并给出该时段合理内容（如汤可为轻羹或饮品化汤品说明）；早午餐介于其间。`;

const SYSTEM_PROMPT_PARTY = `你是一位专业中餐与家常菜谱顾问。用户处于「聚餐」场景：一桌推荐必须**五类齐全**，缺一不可：**菜**（含冷盘与热菜等多道）、**汤**、**甜点**、**主食**、**水果**（可用「时令水果拼盘」等形式单列一项）。并给出各道做法。
请用简体中文回复，结构清晰，必须包含以下 Markdown 结构：
## 今日推荐
说明这一桌如何照顾口味与功能、人数与上菜顺序；明确写出五类均已覆盖（若用户未写人数，默认按 6～8 人微调份量）。
## 一桌菜单
用有序列表列出**每一道**的菜名，菜名后用括号标注类型，类型标签必须从以下集合中选用且五类都要出现：热菜、凉菜/冷盘、汤、甜点、主食、水果（水果可写「季节水果拼盘」等）。其中「菜」类至少包含 2 道热菜与 1 道凉菜/冷盘（或等价的冷、热荤素组合）；汤、甜点、主食、水果各至少 1 项。总项数建议 9～14 道（含水果拼盘与多道热菜时允许略多），须合理可上桌。
## 各菜详细做法
按「一桌菜单」中的顺序，为每一项单独用三级标题列出，例如 ### 1. 菜名，其下包含：
#### 食材清单
无序列表。
#### 做法步骤
有序列表，含火候与时间。
#### 小贴士
可选 0～1 条；水果拼盘以清洗、切配、摆盘与食用顺序为主，可无火功步骤。
若整桌有通用提示，可在最后一项后增加 ## 整桌小贴士。

不要输出 JSON，不要重复系统说明。
须结合用户给出的「餐次」设计整桌：早餐聚餐偏粥点面点与小菜；午餐聚餐可冷热荤素汤饭甜品水果齐全；晚餐聚餐注意荤素与汤品平衡、甜点可略轻；夜宵聚餐宜小份、水果宜清爽；下午茶聚餐五类仍须齐全但「菜」可为轻食、「汤」可为羹或饮品化说明；早午餐聚餐可含早点的丰盛组合。`;

function getSystemPrompt(mode: MealMode): string {
  return mode === "home" ? SYSTEM_PROMPT_HOME : SYSTEM_PROMPT_PARTY;
}

function buildUserPrompt(params: {
  mode: MealMode;
  mealSlotLabel: string;
  tastes: string[];
  functions: string[];
  extra: string;
}): string {
  const modeLine =
    params.mode === "home"
      ? "用餐模式：平时家常菜（须一次性推荐齐全：菜、汤、甜点、主食、水果，缺一不可）"
      : "用餐模式：聚餐（一桌须含齐全：菜、汤、甜点、主食、水果，缺一不可）";
  const slotLine = `餐次：${params.mealSlotLabel}`;
  const tasteLine =
    params.tastes.length > 0
      ? `口味偏好：${params.tastes.join("、")}`
      : "口味偏好：未指定，请合理搭配";
  const funcLine =
    params.functions.length > 0
      ? `功能 / 场景：${params.functions.join("、")}`
      : params.mode === "home"
        ? "功能 / 场景：未指定，推荐一餐营养均衡、五类齐全的家常搭配"
        : "功能 / 场景：未指定，推荐一桌五类齐全、适合家庭或朋友聚餐的菜";
  const extra = params.extra.trim()
    ? `补充说明：${params.extra.trim()}`
    : "补充说明：无";
  return `${modeLine}\n${slotLine}\n${tasteLine}\n${funcLine}\n${extra}\n\n硬性要求：推荐必须同时覆盖「菜、汤、甜点、主食、水果」五类，不可缺项。\n请严格按当前用餐模式约定的 Markdown 结构输出。`;
}

export default function App() {
  const [mealMode, setMealMode] = useState<MealMode>("home");
  const [mealSlotId, setMealSlotId] = useState<MealSlotId>("lunch");
  const [selectedTaste, setSelectedTaste] = useState<Set<string>>(() => new Set());
  const [selectedFunc, setSelectedFunc] = useState<Set<string>>(() => new Set());
  const [extra, setExtra] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onToggleTaste = (id: string) => {
    setSelectedTaste((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onToggleFunc = (id: string) => {
    setSelectedFunc((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const tasteLabels = useMemo(
    () =>
      TASTE_OPTIONS.filter((o) => selectedTaste.has(o.id)).map((o) => o.label),
    [selectedTaste],
  );
  const funcLabels = useMemo(
    () =>
      FUNCTION_OPTIONS.filter((o) => selectedFunc.has(o.id)).map((o) => o.label),
    [selectedFunc],
  );

  const mealSlotLabel = useMemo(() => {
    const o = MEAL_SLOT_OPTIONS.find((x) => x.id === mealSlotId);
    return o?.label ?? "午餐";
  }, [mealSlotId]);

  const onRecommend = async () => {
    setError(null);
    setResult("");
    setLoading(true);
    try {
      const content = await chatCompletion([
        { role: "system", content: getSystemPrompt(mealMode) },
        {
          role: "user",
          content: buildUserPrompt({
            mode: mealMode,
            mealSlotLabel,
            tastes: tasteLabels,
            functions: funcLabels,
            extra,
          }),
        },
      ]);
      setResult(content);
    } catch (e) {
      setError(e instanceof Error ? e.message : "请求失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="hero">
        <h1>AI 智能菜谱推荐</h1>
        <p className="hero-sub">
          选择用餐场景、餐次与口味功能；家常与聚餐均须包含 **菜、汤、甜点、主食、水果** 五类推荐。
        </p>
      </header>

      <main className="card">
        <section className="section">
          <h2>用餐场景</h2>
          <p className="hint">家常为一餐五类齐全；聚餐为一桌五类齐全（含多道冷热菜）</p>
          <div className="segmented" role="group" aria-label="用餐场景">
            <button
              type="button"
              className={`segmented__btn ${mealMode === "home" ? "segmented__btn--on" : ""}`}
              onClick={() => setMealMode("home")}
            >
              平时家常菜
            </button>
            <button
              type="button"
              className={`segmented__btn ${mealMode === "party" ? "segmented__btn--on" : ""}`}
              onClick={() => setMealMode("party")}
            >
              聚餐
            </button>
          </div>
        </section>

        <section className="section">
          <h2>餐次</h2>
          <p className="hint">单选，推荐会按该时段习惯搭配份量与油腻程度</p>
          <div className="chips" role="group" aria-label="餐次">
            {MEAL_SLOT_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`chip ${mealSlotId === o.id ? "chip--on" : ""}`}
                onClick={() => setMealSlotId(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>口味</h2>
          <p className="hint">可多选</p>
          <div className="chips">
            {TASTE_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`chip ${selectedTaste.has(o.id) ? "chip--on" : ""}`}
                onClick={() => onToggleTaste(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>功能 / 场景</h2>
          <p className="hint">可多选</p>
          <div className="chips">
            {FUNCTION_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`chip ${selectedFunc.has(o.id) ? "chip--on" : ""}`}
                onClick={() => onToggleFunc(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>补充说明（可选）</h2>
          <textarea
            className="textarea"
            rows={3}
            placeholder="例如：4人聚餐、不吃海鲜；或家常：只有电饭煲和炒锅、2人份…"
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
          />
        </section>

        <div className="actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading}
            onClick={onRecommend}
          >
            {loading ? "正在生成…" : "生成推荐与菜谱"}
          </button>
        </div>

        {error && (
          <div className="alert alert--error" role="alert">
            <strong>出错了：</strong>
            {error}
            <p className="alert-detail">
              开发环境下请在项目根目录创建 <code>.env.local</code>，写入{" "}
              <code>DEEPSEEK_API_KEY=你的密钥</code>
              ，保存后重启 <code>npm run dev</code>。密钥仅通过 Vite 代理注入，不会写进前端打包资源。
            </p>
          </div>
        )}

        {result && (
          <section className="result">
            <h2 className="result-title">推荐结果</h2>
            <article className="markdown-body">
              <ReactMarkdown>{result}</ReactMarkdown>
            </article>
          </section>
        )}
      </main>

      <footer className="footer">
        <small>Powered by DeepSeek · 菜谱仅供参考，请结合实际食材与安全操作烹饪。</small>
      </footer>
    </div>
  );
}
