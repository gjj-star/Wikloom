import { Brain, Link2, Sparkles, Wand2 } from "lucide-react";
import { INLINE_ACTIONS } from "../../core/ai/prompt";
import {
  inlineActionDefaultInsertion,
  inlineActionDisplayDescription,
  inlineActionDisplayName,
} from "../../core/ai/modeCopy";
import type { ContextMenuItem } from "../../ui/ContextMenu";
import { AiIcon } from "./aiIcons";

/** 把选中文字截成适合放进右键菜单里的短语，一眼看清正在操作哪个词。 */
export function shortSelectionLabel(text: string, maxChars = 14): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars)}…`;
}

/** 构建「选中文字后的 AI 右键菜单项」（编辑态与阅读态共用）。 */
export function buildSelectionAiMenuItems(options: {
  selectedText: string;
  separatorBefore?: boolean;
  onCreateLinkNote: () => void;
  onOpenInlineDialog: (presetActionId?: string) => void;
}): ContextMenuItem[] {
  const short = shortSelectionLabel(options.selectedText);

  const inlineChildren: ContextMenuItem[] = INLINE_ACTIONS.map((action) => {
    const mode = inlineActionDefaultInsertion(action);
    return {
      label: inlineActionDisplayName(action),
      description: inlineActionDisplayDescription(action),
      badge: mode === "replace" ? "替换" : "下方",
      icon: <AiIcon name={action.icon} size={13} />,
      onSelect: () => options.onOpenInlineDialog(action.id),
    };
  });

  return [
    {
      // 保留「创建双链笔记」前缀以便辨识与自动化回归定位一致
      label: `创建双链笔记：「${short}」`,
      description: "基于当前上下文用 AI 生成独立概念笔记，并把选区替换为 [[双链]]",
      icon: <Link2 size={13} />,
      separatorBefore: options.separatorBefore,
      onSelect: options.onCreateLinkNote,
    },
    {
      label: `AI 快捷改写：「${short}」…`,
      description: "展开、精简、补例子、画 Mermaid 流程图或转代码（预览后写入）",
      icon: <Wand2 size={13} />,
      onSelect: () => options.onOpenInlineDialog(),
    },
    {
      label: "AI 快捷动作",
      description: "悬停展开 9 种快捷改写与增强动作",
      icon: <Sparkles size={13} />,
      children: inlineChildren,
    },
  ];
}

/** 整篇笔记 AI 复盘/出题入口（编辑态与阅读态右键均可用）。 */
export function buildFullNoteStudyMenuItem(options: {
  separatorBefore?: boolean;
  onAnalyzeNote: () => void;
}): ContextMenuItem {
  return {
    label: "整篇生成复习题 / 主动回忆…",
    description: "通读当前笔记，在末尾追加分层复习题或挖空回忆练习",
    icon: <Brain size={13} />,
    separatorBefore: options.separatorBefore,
    onSelect: options.onAnalyzeNote,
  };
}
