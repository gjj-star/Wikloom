import {
  AlertTriangle,
  AlignLeft,
  Book,
  BookOpen,
  Brain,
  Briefcase,
  CheckSquare,
  Clock,
  Code,
  Compass,
  FileText,
  GitBranch,
  GitCompare,
  GraduationCap,
  HelpCircle,
  Layers,
  Layout,
  Lightbulb,
  List,
  ListChecks,
  ListPlus,
  Maximize2,
  MessageCircle,
  Microscope,
  Minimize2,
  Pencil,
  Scale,
  Search,
  Smile,
  Sparkles,
  Target,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import type { ModeCategoryId } from "../../core/ai/modeCopy";

const ICON_MAP: Record<string, LucideIcon> = {
  "book-open": BookOpen,
  search: Search,
  lightbulb: Lightbulb,
  book: Book,
  microscope: Microscope,
  layers: Layers,
  "git-compare": GitCompare,
  "file-text": FileText,
  "message-circle": MessageCircle,
  layout: Layout,
  list: List,
  scale: Scale,
  "check-square": CheckSquare,
  "git-branch": GitBranch,
  smile: Smile,
  clock: Clock,
  "alert-triangle": AlertTriangle,
  "list-checks": ListChecks,
  briefcase: Briefcase,
  "help-circle": HelpCircle,
  brain: Brain,
  target: Target,
  "graduation-cap": GraduationCap,
  compass: Compass,
  "maximize-2": Maximize2,
  "minimize-2": Minimize2,
  "list-plus": ListPlus,
  "align-left": AlignLeft,
  wand: Wand2,
  code: Code,
  pencil: Pencil,
};

export function AiIcon({
  name,
  size = 14,
  className,
}: {
  name?: string;
  size?: number;
  className?: string;
}) {
  const Icon = (name ? ICON_MAP[name] : undefined) ?? Sparkles;
  return <Icon size={size} className={className} />;
}

/** 不同学习分类用克制的低饱和色区分，既保持纸墨气质又能一扫辨认。 */
export function categoryIconTone(category: ModeCategoryId): string {
  switch (category) {
    case "understand":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "thinking":
      return "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300";
    case "review":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "practice":
      return "bg-sky-500/10 text-sky-700 dark:text-sky-300";
    case "custom":
      return "bg-accent-soft text-accent";
  }
}

export function inlineActionIconTone(
  defaultInsertion: "replace" | "below",
): string {
  return defaultInsertion === "replace"
    ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
    : "bg-accent-soft text-accent";
}
