import { useMemo, useState } from "react";
import { Check, Layers, Search, X } from "lucide-react";
import type { NoteMode } from "../../core/ai/prompt";
import {
  MODE_CATEGORIES,
  modeCategory,
  modeDisplayDescription,
  modeDisplayName,
  modeEnglishName,
  type ModeCategoryId,
} from "../../core/ai/modeCopy";
import { cn } from "../../ui/cn";
import { AiIcon, categoryIconTone } from "./aiIcons";

interface ModePickerProps {
  modes: NoteMode[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  maxBlend?: number;
  /** 可选自定义网格最大高度。 */
  gridMaxHeightClass?: string;
}

type CategoryFilter = "all" | ModeCategoryId;

export function ModePicker({
  modes,
  selectedIds,
  onChange,
  maxBlend = 3,
  gridMaxHeightClass = "max-h-[296px]",
}: ModePickerProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [blendEnabled, setBlendEnabled] = useState(selectedIds.length > 1);

  const effectiveBlend = blendEnabled || selectedIds.length > 1;

  const categoryCounts = useMemo(() => {
    const counts = new Map<ModeCategoryId, number>();
    for (const mode of modes) {
      const cat = modeCategory(mode);
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return counts;
  }, [modes]);

  const visibleCategories = useMemo(
    () => MODE_CATEGORIES.filter((cat) => (categoryCounts.get(cat.id) ?? 0) > 0),
    [categoryCounts],
  );

  const filteredModes = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return modes.filter((mode) => {
      if (category !== "all" && modeCategory(mode) !== category) return false;
      if (!keyword) return true;
      const zhName = modeDisplayName(mode).toLowerCase();
      const enName = modeEnglishName(mode).toLowerCase();
      const desc = modeDisplayDescription(mode).toLowerCase();
      return (
        zhName.includes(keyword) ||
        enName.includes(keyword) ||
        mode.id.toLowerCase().includes(keyword) ||
        desc.includes(keyword)
      );
    });
  }, [modes, query, category]);

  const selectedModes = useMemo(
    () =>
      selectedIds
        .map((id) => modes.find((mode) => mode.id === id))
        .filter((mode): mode is NoteMode => Boolean(mode)),
    [modes, selectedIds],
  );

  function handleSelect(mode: NoteMode, forceBlend: boolean) {
    const multi = effectiveBlend || forceBlend;
    if (!multi) {
      onChange([mode.id]);
      return;
    }

    if (forceBlend && !blendEnabled) setBlendEnabled(true);

    if (selectedIds.includes(mode.id)) {
      // 保留至少一个模式，避免空状态误触
      if (selectedIds.length === 1) return;
      onChange(selectedIds.filter((id) => id !== mode.id));
      return;
    }

    if (selectedIds.length >= maxBlend) {
      // 超出上限时替换最早的额外模式，保持顺滑无阻塞
      onChange([...selectedIds.slice(0, maxBlend - 1), mode.id]);
      return;
    }

    onChange([...selectedIds, mode.id]);
  }

  function removeSelected(id: string) {
    if (selectedIds.length <= 1) return;
    const next = selectedIds.filter((item) => item !== id);
    onChange(next);
    if (next.length <= 1) setBlendEnabled(false);
  }

  function toggleBlend() {
    if (effectiveBlend) {
      setBlendEnabled(false);
      if (selectedIds.length > 1) {
        onChange([selectedIds[0]]);
      }
    } else {
      setBlendEnabled(true);
    }
  }

  return (
    <div className="grid gap-2.5">
      {/* 搜索 + 多模式融合开关 */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search
            size={13}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索学习模式（如：费曼、对比、闪卡、流程图、eli5…）"
            aria-label="搜索学习模式"
            className="h-8 w-full rounded-lg border border-line bg-card pl-8 pr-7 text-[12px] text-ink placeholder:text-faint focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="清空搜索"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-faint hover:text-ink"
            >
              <X size={12} />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={toggleBlend}
          aria-pressed={effectiveBlend}
          title={`开启后可叠加最多 ${maxBlend} 种笔记风格（如：费曼教学 + 对比分析）；平时按住 Ctrl/Cmd 点击也可直接融合`}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors",
            effectiveBlend
              ? "border-accent/45 bg-accent-soft text-accent"
              : "border-line bg-card text-muted hover:border-line-strong hover:text-ink",
          )}
        >
          <Layers size={12} />
          <span>{effectiveBlend ? "融合多选已开" : "多模式融合"}</span>
        </button>
      </div>

      {/* 分类过滤胶囊 */}
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={cn(
            "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[10.5px] transition-colors",
            category === "all"
              ? "bg-ink font-medium text-canvas"
              : "bg-surface text-muted hover:bg-hover hover:text-ink",
          )}
        >
          <span>全部</span>
          <span className="tabular-nums opacity-70">{modes.length}</span>
        </button>
        {visibleCategories.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              title={cat.description}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[10.5px] transition-colors",
                active
                  ? "bg-ink font-medium text-canvas"
                  : "bg-surface text-muted hover:bg-hover hover:text-ink",
              )}
            >
              <span>{cat.label}</span>
              <span className="tabular-nums opacity-70">
                {categoryCounts.get(cat.id) ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* 已选风格摘要（尤其是融合多模式时一目了然） */}
      {selectedModes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[10.5px]">
          <span className="text-faint">
            {selectedModes.length > 1 ? "已融合风格：" : "当前风格："}
          </span>
          {selectedModes.map((mode, idx) => (
            <span
              key={mode.id}
              className="inline-flex items-center gap-1 rounded-md border border-accent/25 bg-accent-soft px-1.5 py-0.5 text-[10.5px] font-medium text-ink"
            >
              <AiIcon name={mode.icon} size={11} className="text-accent" />
              <span>{modeDisplayName(mode)}</span>
              {selectedModes.length > 1 ? (
                <button
                  type="button"
                  onClick={() => removeSelected(mode.id)}
                  aria-label={`移除 ${modeDisplayName(mode)}`}
                  className="ml-0.5 rounded text-faint hover:text-ink"
                >
                  <X size={10} />
                </button>
              ) : null}
              {idx < selectedModes.length - 1 ? null : null}
            </span>
          ))}
          {effectiveBlend && selectedModes.length < maxBlend ? (
            <span className="text-[10px] text-faint">
              {maxBlend - selectedModes.length === 1
                ? "还可再叠加 1 种风格"
                : `再点 1–${maxBlend - selectedModes.length} 张卡片即可叠加融合`}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* 模式卡片网格 */}
      {filteredModes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center text-[11.5px] text-faint">
          没有找到匹配「{query}」的模式，试试清空搜索或切回「全部」。
        </div>
      ) : (
        <div
          className={cn(
            "grid gap-2 overflow-y-auto pr-1 sm:grid-cols-2",
            gridMaxHeightClass,
          )}
        >
          {filteredModes.map((mode) => {
            const selectedIdx = selectedIds.indexOf(mode.id);
            const active = selectedIdx >= 0;
            const cat = modeCategory(mode);
            const zhName = modeDisplayName(mode);
            const enName = modeEnglishName(mode);
            const desc = modeDisplayDescription(mode);

            return (
              <button
                key={mode.id}
                type="button"
                onClick={(event) =>
                  handleSelect(mode, event.ctrlKey || event.metaKey)
                }
                aria-pressed={active}
                className={cn(
                  "group relative flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all",
                  active
                    ? "border-accent/50 bg-accent-soft/80 shadow-[0_1px_0_rgba(0,0,0,0.03)] ring-1 ring-accent/20"
                    : "border-line bg-card hover:border-line-strong hover:bg-hover/60",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                    active
                      ? "bg-accent text-accent-ink"
                      : categoryIconTone(cat),
                  )}
                >
                  <AiIcon name={mode.icon} size={14} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[12px] font-semibold text-ink">
                      {zhName}
                    </span>
                    {enName ? (
                      <span className="truncate text-[9.5px] text-faint">
                        {enName}
                      </span>
                    ) : null}
                    {mode.custom ? (
                      <span className="rounded bg-hover px-1 py-0.5 text-[8.5px] text-faint">
                        自定义
                      </span>
                    ) : null}
                    {active ? (
                      <span className="ml-auto inline-flex h-4 min-w-[16px] shrink-0 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-semibold text-accent-ink">
                        {selectedIds.length > 1 ? (
                          selectedIdx + 1
                        ) : (
                          <Check size={10} />
                        )}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-[10.5px] leading-relaxed text-muted">
                    {desc || "按当前模式生成结构化笔记。"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
