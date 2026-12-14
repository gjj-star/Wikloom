import pluginData from "../../../docs/plugin-modes.json";
import type { CustomMode } from "./settings";

export interface NoteMode {
  id: string;
  name: string;
  icon?: string;
  description?: string;
  isDefault?: boolean;
  fullNote?: boolean;
  analyzesExisting?: boolean;
  prompt: string;
  custom?: boolean;
}

export interface InlineAction {
  id: string;
  name: string;
  icon?: string;
  description?: string;
  prompt: string;
}

export interface PromptSuffixes {
  description?: string;
  fullNoteRules: string;
  inlineRules: string;
  appendRules: string;
}

const data = pluginData as unknown as {
  noteModes: NoteMode[];
  inlineActions: InlineAction[];
  promptSuffixes: PromptSuffixes;
  customModes: {
    defaultTemplate: string;
    defaultObject: Omit<NoteMode, "prompt" | "custom"> & { prompt: string };
    uiCopy: string;
  };
};

/** 原样来自插件 bundle 的 CLI system prompt（JSON 未收录）。 */
export const CLI_SYSTEM_PROMPT =
  "Output ONLY the note content as markdown text directly to stdout. Write from your training knowledge. You CAN use web search if needed. Do not ask questions. Do not offer alternatives. Do not attempt to save or write files. Just output the note content directly as your response.";

/** Ollama 分支的 system prompt，同样原样来自 bundle。 */
export const OLLAMA_SYSTEM_PROMPT =
  "Output ONLY the note content as markdown text directly. Write from your training knowledge. Do not ask questions. Do not offer alternatives. Just output the note content directly as your response.";

export const EMPTY_TOPIC_CONTEXT =
  "This note is being created from scratch. There is no existing source note.";

export const NOTE_MODES = data.noteModes;
export const INLINE_ACTIONS = data.inlineActions;
export const PROMPT_SUFFIXES = data.promptSuffixes;
export const CUSTOM_MODE_TEMPLATE = data.customModes.defaultTemplate;
export const CUSTOM_MODE_DEFAULT_OBJECT = data.customModes.defaultObject;
export const CUSTOM_MODE_UI_COPY = data.customModes.uiCopy;

/** 自定义模式与内置模式合并；非空提示词原样保留，空提示词回退到插件模板。 */
export function mergeModes(customModes: CustomMode[]): NoteMode[] {
  return [
    ...NOTE_MODES,
    ...customModes.map((mode) => ({
      id: mode.id,
      name: mode.name,
      icon: "pencil",
      description: mode.description,
      prompt: mode.prompt.trim() ? mode.prompt : CUSTOM_MODE_TEMPLATE,
      custom: true,
    })),
  ];
}

/** 仅返回适合新建笔记的标准模式（排除追加到全文末尾的 fullNote 练习模式）。 */
export function getStandardModes(customModes: CustomMode[]): NoteMode[] {
  return mergeModes(customModes).filter((mode) => !mode.fullNote);
}

/** 仅返回读取整篇笔记并追加到末尾的复盘/出题模式（复习题、主动回忆）。 */
export function getFullNoteModes(customModes: CustomMode[]): NoteMode[] {
  return mergeModes(customModes).filter((mode) => Boolean(mode.fullNote));
}

export function findMode(
  modeId: string,
  customModes: CustomMode[],
): NoteMode | undefined {
  return mergeModes(customModes).find((mode) => mode.id === modeId);
}

/** 未知模式回退到内置默认模式（explain）。 */
export function resolveMode(
  modeId: string,
  customModes: CustomMode[],
): NoteMode {
  const modes = mergeModes(customModes);
  return (
    modes.find((mode) => mode.id === modeId) ??
    modes.find((mode) => mode.isDefault) ??
    modes[0]
  );
}

/** 在标准模式中解析初始选中模式（跳过 fullNote 模式）。 */
export function resolveStandardMode(
  preferredModeId: string,
  customModes: CustomMode[],
): NoteMode {
  const modes = getStandardModes(customModes);
  return (
    modes.find((mode) => mode.id === preferredModeId) ??
    modes.find((mode) => mode.isDefault) ??
    modes[0]
  );
}

/**
 * 融合多个笔记风格，生成一篇连贯的综合笔记（沿用原型 second_brain_builder 的融合策略）。
 * 单模式传入时原样返回。
 */
export function blendModes(modes: NoteMode[]): NoteMode {
  if (modes.length === 0) return NOTE_MODES[0];
  if (modes.length === 1) return modes[0];

  const styleList = modes
    .map(
      (mode, index) =>
        `${index + 1}. **${mode.name}** - ${mode.description ?? mode.name}`,
    )
    .join("\n");

  const prompt = `You are a knowledge assistant creating a note that seamlessly combines multiple note-taking styles into one cohesive document for an Obsidian vault.

The user selected "{selection}" while reading the following note:

---
{context}
---

Create a comprehensive note on "{selection}" that blends the following styles:

${styleList}

Guidelines for blending:
- Do NOT create separate sections for each style. Weave their strengths together naturally into a single cohesive note.
- Draw on the structural depth of more analytical styles and the clarity of more accessible styles.
- If one style emphasizes examples and another emphasizes theory, include both - interleaved, not segregated.
- If styles have overlapping sections (e.g. both want "Related Concepts"), merge them into one.
- Use the strongest elements from each style: analogies, diagrams, critical questions, worked examples, proofs, trade-off analysis, etc.
- Maintain a consistent tone throughout - do not shift voice between sections.
- Use mermaid diagrams, tables, code blocks, and LaTeX where appropriate.
- Link related concepts as \`[[WikiLinks]]\`.
- Use Obsidian callouts (\`> [!tip]\`, \`> [!warning]\`, \`> [!info]\`, \`> [!question]\`, etc.) where they add value.`;

  return {
    id: `blended-${modes.map((mode) => mode.id).join("-")}`,
    name: modes.map((mode) => mode.name).join(" + "),
    icon: modes[0].icon,
    description: `Blended: ${modes.map((mode) => mode.name).join(", ")}`,
    prompt,
  };
}

export function escapePromptValue(value: string): string {
  // 插件行为：只转义双引号，让 {selection}/{context} 落在模板引号里也安全。
  return value.replace(/"/g, '\\"');
}

export function fillPrompt(
  template: string,
  values: { selection: string; context: string },
): string {
  return template
    .replace(/\{selection\}/g, escapePromptValue(values.selection))
    .replace(/\{context\}/g, escapePromptValue(values.context));
}

export function todayIso(): string {
  // 与插件一致：用 ISO/UTC 日期，不随本地时区跨日漂移。
  return new Date().toISOString().slice(0, 10);
}

export function renderSuffix(
  suffix: string,
  today: string = todayIso(),
): string {
  return suffix
    .replace(/\$\{today\}/g, today)
    .replace(/\{today\}/g, today);
}

export function inlineContext(content: string): string {
  return content.length > 2000
    ? `${content.slice(0, 2000)}\n...(truncated)`
    : content;
}

/**
 * 提取以选区或目标词为中心的上下文窗口（默认最多 2000 字符），
 * 让建链生成的笔记准确贴合来源笔记的语境（如在 RPA 笔记里解释「非侵入式」）。
 */
export function extractSelectionContext(
  content: string,
  options?: { from?: number; to?: number; anchor?: string; maxChars?: number },
): string {
  if (!content.trim()) return EMPTY_TOPIC_CONTEXT;
  const maxChars = options?.maxChars ?? 2000;
  if (content.length <= maxChars) return content;

  let center = 0;
  if (
    typeof options?.from === "number" &&
    typeof options?.to === "number" &&
    options.from >= 0
  ) {
    center = Math.floor((options.from + options.to) / 2);
  } else if (options?.anchor) {
    const idx = content.indexOf(options.anchor);
    if (idx >= 0) center = idx + Math.floor(options.anchor.length / 2);
  }

  let start = Math.max(0, center - Math.floor(maxChars / 2));
  let end = Math.min(content.length, start + maxChars);
  if (end - start < maxChars) {
    start = Math.max(0, end - maxChars);
  }

  const slice = content.slice(start, end);
  const prefix = start > 0 ? "...(truncated)\n" : "";
  const suffix = end < content.length ? "\n...(truncated)" : "";
  return `${prefix}${slice}${suffix}`;
}

function appendExtraInstructions(
  base: string,
  extraInstructions?: string,
): string {
  const extra = extraInstructions?.trim();
  if (!extra) return base;
  return `${base}\n\nAdditional user instructions:\n${extra}`;
}

export function buildFullNotePrompt(
  mode: NoteMode,
  topic: string,
  context = EMPTY_TOPIC_CONTEXT,
  today?: string,
  extraInstructions?: string,
): string {
  return (
    appendExtraInstructions(
      fillPrompt(mode.prompt, { selection: topic, context }),
      extraInstructions,
    ) + renderSuffix(PROMPT_SUFFIXES.fullNoteRules, today)
  );
}

export function buildInlinePrompt(
  action: InlineAction,
  selection: string,
  noteContent: string,
  today?: string,
  extraInstructions?: string,
): string {
  return (
    appendExtraInstructions(
      fillPrompt(action.prompt, {
        selection,
        context: inlineContext(noteContent),
      }),
      extraInstructions,
    ) + renderSuffix(PROMPT_SUFFIXES.inlineRules, today)
  );
}

/** 读取整篇笔记并追加到当前笔记末尾（复习题、主动回忆等 fullNote 模式）。 */
export function buildAppendPrompt(
  mode: NoteMode,
  noteContent: string,
  today?: string,
  extraInstructions?: string,
): string {
  return (
    appendExtraInstructions(
      fillPrompt(mode.prompt, { selection: "", context: noteContent }),
      extraInstructions,
    ) + renderSuffix(PROMPT_SUFFIXES.appendRules, today)
  );
}
