import type { InlineAction, NoteMode } from "./prompt";

export type ModeCategoryId =
  | "understand"
  | "thinking"
  | "review"
  | "practice"
  | "custom";

export interface ModeCategoryInfo {
  id: ModeCategoryId;
  label: string;
  description: string;
}

export const MODE_CATEGORIES: ModeCategoryInfo[] = [
  {
    id: "understand",
    label: "理解入门",
    description: "讲透概念、类比启发、脉络导图与学习路径",
  },
  {
    id: "thinking",
    label: "深度思辨",
    description: "追问前提、对比取舍、多视角辩论与深度调研",
  },
  {
    id: "review",
    label: "复习巩固",
    description: "闪卡、康奈尔、读书摘要与主动回忆练习",
  },
  {
    id: "practice",
    label: "实战结构",
    description: "分步指南、速查表、项目拆解与真实案例",
  },
  {
    id: "custom",
    label: "自定义",
    description: "你自己在设置里添加的专属提示词模式",
  },
];

interface ModeCopy {
  name: string;
  description: string;
  category: Exclude<ModeCategoryId, "custom">;
}

/**
 * 内置模式的界面文案与分类。提示词仍用 docs/plugin-modes.json 的英文原文，
 * 这里只提供给用户看的中文名称、一句话说明与学习场景分类。
 */
export const MODE_COPY: Record<string, ModeCopy> = {
  explain: {
    name: "概念解释",
    description: "用清晰的结构把概念讲透，适合第一次系统理解。",
    category: "understand",
  },
  "deep-inquiry": {
    name: "深度追问",
    description: "拆前提、找反例、权衡取舍，检验一个想法是否站得住。",
    category: "thinking",
  },
  feynman: {
    name: "费曼教学",
    description: "用类比和白话讲给外行听，暴露理解里的空洞。",
    category: "understand",
  },
  "book-summary": {
    name: "读书摘要",
    description: "按章节提炼脉络、关键要点和可执行清单。",
    category: "review",
  },
  researcher: {
    name: "主题研究",
    description: "汇总证据、不同观点和未解问题，适合做主题调研。",
    category: "thinking",
  },
  flashcard: {
    name: "记忆卡片",
    description: "生成问答卡片，方便间隔复习。",
    category: "review",
  },
  compare: {
    name: "对比分析",
    description: "把概念、工具或方案并排比较，列出差异和适用场景。",
    category: "thinking",
  },
  cheatsheet: {
    name: "速查表",
    description: "压缩成命令、语法和常用模式的快速参考。",
    category: "practice",
  },
  socratic: {
    name: "苏格拉底提问",
    description: "用连续追问带你自己想出答案，而不是直接给结论。",
    category: "thinking",
  },
  cornell: {
    name: "康奈尔笔记",
    description: "按线索、笔记、总结三栏整理，方便复习。",
    category: "review",
  },
  glossary: {
    name: "术语表",
    description: "把相关术语、定义和关系整理成结构化词表。",
    category: "understand",
  },
  debate: {
    name: "多角度辩论",
    description: "让正反双方各自最强地论证，暴露分歧点。",
    category: "thinking",
  },
  howto: {
    name: "操作指南",
    description: "给出前置条件、分步骤操作和常见故障排查。",
    category: "practice",
  },
  mindmap: {
    name: "思维导图",
    description: "用层级关系画出一张概念地图。",
    category: "understand",
  },
  eli5: {
    name: "讲给小白",
    description: "用极简语言解释，假设读者完全没有背景。",
    category: "understand",
  },
  timeline: {
    name: "时间线",
    description: "按时间顺序梳理一个概念或技术的来龙去脉。",
    category: "understand",
  },
  "devils-advocate": {
    name: "魔鬼代言人",
    description: "专门挑假设和漏洞，压力测试你的观点。",
    category: "thinking",
  },
  "project-breakdown": {
    name: "项目拆解",
    description: "把想法拆成阶段、任务和里程碑。",
    category: "practice",
  },
  "case-study": {
    name: "案例研究",
    description: "用真实案例复盘决策、结果和可迁移的经验。",
    category: "practice",
  },
  "question-generator": {
    name: "复习题",
    description: "围绕主题生成一组复习问题，附答案要点。",
    category: "review",
  },
  "active-recall-prep": {
    name: "主动回忆",
    description: "把解释改写成挖空练习，逼自己回忆关键步骤。",
    category: "review",
  },
  lesson: {
    name: "单课设计",
    description: "只讲一个最小知识点，配练习、速查卡和原始出处。",
    category: "understand",
  },
  "general-deep-article": {
    name: "深度长文",
    description: "面向任意主题写一篇有证据、有细节的长文。",
    category: "thinking",
  },
  "further-reading": {
    name: "延伸阅读",
    description: "从入门到进阶整理书、视频、课程和文章。",
    category: "understand",
  },
};

export type InlineInsertionDefault = "replace" | "below";

interface InlineActionCopy {
  name: string;
  description: string;
  defaultInsertion: InlineInsertionDefault;
}

/**
 * 9 个内置选区快捷动作的中文界面文案与自然写入方式。
 * 改写类（展开、精简、润色、白话）默认替换选区；补充类（实例、图示、摘要、追问、代码）默认插至下方。
 */
export const INLINE_ACTION_COPY: Record<string, InlineActionCopy> = {
  expand: {
    name: "深度展开",
    description: "补充细节、子要点与推理论据，把简短句子写透。",
    defaultInsertion: "replace",
  },
  simplify: {
    name: "精简提炼",
    description: "删掉冗余与生僻表述，改写得更短更清楚。",
    defaultInsertion: "replace",
  },
  "add-examples": {
    name: "补充实例",
    description: "在选区下方生成 2–4 个具体可落地的实战案例。",
    defaultInsertion: "below",
  },
  "add-diagram": {
    name: "生成流程图",
    description: "把选区里的逻辑转成 Mermaid 流程图或架构图。",
    defaultInsertion: "below",
  },
  summarize: {
    name: "提炼摘要",
    description: "用 2–5 句直白的话浓缩选区的核心要点。",
    defaultInsertion: "below",
  },
  challenge: {
    name: "批判追问",
    description: "提出犀利追问、反例和盲区，帮你压测观点。",
    defaultInsertion: "below",
  },
  "fix-polish": {
    name: "润色纠错",
    description: "修正语病、标点与格式，保留原意让行文更流畅。",
    defaultInsertion: "replace",
  },
  "eli5-inline": {
    name: "通俗白话",
    description: "去掉术语用日常类比重写，零基础也能一眼看懂。",
    defaultInsertion: "replace",
  },
  "to-code": {
    name: "转代码示例",
    description: "把抽象概念转成带注释的可运行代码片段。",
    defaultInsertion: "below",
  },
};

export function modeDisplayName(mode: NoteMode): string {
  if (mode.custom) return mode.name;
  return MODE_COPY[mode.id]?.name ?? mode.name;
}

export function modeDisplayDescription(mode: NoteMode): string {
  if (mode.custom) return mode.description ?? "";
  return MODE_COPY[mode.id]?.description ?? mode.description ?? "";
}

export function modeEnglishName(mode: NoteMode): string {
  if (mode.custom) return "";
  return mode.name;
}

export function modeCategory(mode: NoteMode): ModeCategoryId {
  if (mode.custom) return "custom";
  return MODE_COPY[mode.id]?.category ?? "understand";
}

export function modeCategoryLabel(category: ModeCategoryId): string {
  return (
    MODE_CATEGORIES.find((item) => item.id === category)?.label ?? "理解入门"
  );
}

export function inlineActionDisplayName(action: InlineAction): string {
  return INLINE_ACTION_COPY[action.id]?.name ?? action.name;
}

export function inlineActionDisplayDescription(action: InlineAction): string {
  return (
    INLINE_ACTION_COPY[action.id]?.description ?? action.description ?? ""
  );
}

export function inlineActionDefaultInsertion(
  action: InlineAction,
): InlineInsertionDefault {
  return INLINE_ACTION_COPY[action.id]?.defaultInsertion ?? "below";
}
