import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Loader2,
  Pencil,
  RefreshCw,
  Settings,
  Sparkles,
  Square,
  Wand2,
  X,
} from "lucide-react";
import {
  buildInlinePrompt,
  INLINE_ACTIONS,
  type InlineAction,
} from "../../core/ai/prompt";
import {
  inlineActionDefaultInsertion,
  inlineActionDisplayDescription,
  inlineActionDisplayName,
} from "../../core/ai/modeCopy";
import { getProvider, providerModel } from "../../core/ai/providers";
import {
  classifyGenerationError,
  type GenerationErrorInfo,
} from "../../core/ai/generate";
import { cancelRun, runProviderText } from "../../core/ai/runner";
import type { AiSettings } from "../../core/ai/settings";
import { isTauriRuntime } from "../../core/fs/runtime";
import {
  applyInlineResult,
  getEditorSelection,
  type EditorSelectionSnapshot,
  type InlineInsertionMode,
} from "../editor/editorBridge";
import { MarkdownView } from "../editor/MarkdownView";
import { useNotesStore } from "../notes/store";
import { useAiSettingsStore } from "./aiSettingsStore";
import { useUiStore } from "../../app/uiStore";
import { Button } from "../../ui/Button";
import { cn } from "../../ui/cn";
import { Dialog } from "../../ui/Dialog";
import { Segmented } from "../../ui/Segmented";
import { AiIcon, inlineActionIconTone } from "./aiIcons";

type Stage = "form" | "generating" | "preview" | "error" | "no-selection";

function newRequestId(): string {
  return `ai-inline-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function providerSummary(settings: AiSettings): string {
  const provider = getProvider(settings.provider);
  const model = providerModel(provider, settings);
  return `${provider.label} · ${model || "默认模型"}`;
}

function selectionPreview(text: string, maxChars = 480): string {
  return text.length > maxChars ? `${text.slice(0, maxChars)}…` : text;
}

const MERMAID_START =
  /^(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|mindmap|timeline|pie|journey|gitGraph)\b/i;

/** 模型偶发省略 ```mermaid 围栏时自动补齐，避免缩进被渲染成普通代码块或纯文本。 */
function normalizeInlineOutput(actionId: string, raw: string): string {
  const trimmed = raw.trim();
  if (actionId !== "add-diagram" || !trimmed) return trimmed;
  if (/^```/m.test(trimmed)) return trimmed;
  if (MERMAID_START.test(trimmed)) {
    return `\`\`\`mermaid\n${trimmed}\n\`\`\``;
  }
  return trimmed;
}

export function InlineActionDialog() {
  const open = useUiStore((state) => state.inlineActionOpen);
  const presetActionId = useUiStore((state) => state.inlineActionPresetId);
  const settings = useAiSettingsStore((state) => state.settings);
  const notes = useNotesStore((state) => state.notes);
  const selectedId = useNotesStore((state) => state.selectedId);
  const note = notes.find((item) => item.id === selectedId);
  const desktop = isTauriRuntime();
  const provider = getProvider(settings.provider);

  const [selection, setSelection] =
    useState<EditorSelectionSnapshot | null>(null);
  const [actionId, setActionId] = useState(INLINE_ACTIONS[0].id);
  const [insertionMode, setInsertionMode] = useState<InlineInsertionMode>(
    inlineActionDefaultInsertion(INLINE_ACTIONS[0]),
  );
  const [extraInstructions, setExtraInstructions] = useState("");
  const [generatedText, setGeneratedText] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("form");
  const [errorInfo, setErrorInfo] = useState<GenerationErrorInfo | null>(null);
  const [canceling, setCanceling] = useState(false);
  const requestRef = useRef<string | null>(null);
  const requestNoteIdRef = useRef<string | null>(null);
  const openNoteIdRef = useRef<string | null>(null);

  const action =
    INLINE_ACTIONS.find((item) => item.id === actionId) ?? INLINE_ACTIONS[0];
  const actionName = inlineActionDisplayName(action);

  useEffect(() => {
    if (!open) return;
    const state = useNotesStore.getState();
    const currentNote = state.notes.find(
      (item) => item.id === state.selectedId,
    );
    const snapshot = getEditorSelection();
    openNoteIdRef.current = currentNote?.id ?? null;
    setSelection(snapshot);
    setStage(
      snapshot && snapshot.text.trim() && currentNote
        ? "form"
        : "no-selection",
    );
    const initialAction =
      (presetActionId
        ? INLINE_ACTIONS.find((item) => item.id === presetActionId)
        : undefined) ?? INLINE_ACTIONS[0];
    setActionId(initialAction.id);
    setInsertionMode(inlineActionDefaultInsertion(initialAction));
    setExtraInstructions("");
    setGeneratedText(null);
    setErrorInfo(null);
    setCanceling(false);
  }, [open, presetActionId]);

  // 笔记切换后旧选区/旧请求都不再有效；先取消请求，再锁死本轮结果。
  useEffect(() => {
    if (!open) return;
    const currentId = note?.id ?? "";
    if (openNoteIdRef.current === null) return;
    if (openNoteIdRef.current === currentId) return;

    const requestId = requestRef.current;
    requestRef.current = null;
    requestNoteIdRef.current = null;
    if (requestId) void cancelRun(requestId);
    setSelection(null);
    setGeneratedText(null);
    setCanceling(false);
    setErrorInfo({
      code: "CANCELED",
      title: "已切换笔记",
      message: "笔记已切换，本次快捷改写已取消，没有修改任何笔记。",
      action: null,
      detail: null,
    });
    setStage("error");
  }, [open, note?.id]);

  useEffect(() => {
    if (!open) return;
    return () => {
      const requestId = requestRef.current;
      requestRef.current = null;
      requestNoteIdRef.current = null;
      openNoteIdRef.current = null;
      if (requestId) void cancelRun(requestId);
    };
  }, [open]);

  function selectAction(item: InlineAction) {
    setActionId(item.id);
    setInsertionMode(inlineActionDefaultInsertion(item));
  }

  function closeDialog() {
    const requestId = requestRef.current;
    requestRef.current = null;
    requestNoteIdRef.current = null;
    openNoteIdRef.current = null;
    if (requestId) void cancelRun(requestId);
    setSelection(null);
    setGeneratedText(null);
    setErrorInfo(null);
    setCanceling(false);
    setStage("form");
    useUiStore.getState().closeInlineAction();
  }

  function openSettings() {
    closeDialog();
    useUiStore.getState().navigate("settings");
  }

  function enterEditMode() {
    closeDialog();
    const ui = useUiStore.getState();
    ui.navigate("notes");
    ui.setMode("edit");
    ui.showToast("已进入编辑态，选中一段文字后再打开 AI 快捷改写。");
  }

  async function startGeneration() {
    if (requestRef.current) return;
    if (!desktop) {
      setErrorInfo({
        code: "NOT_DESKTOP",
        title: "需要桌面版",
        message: "浏览器演示版不能调用本机 CLI。请在桌面版里使用 AI 快捷改写。",
        action: null,
        detail: null,
      });
      setStage("error");
      return;
    }
    if (!selection || !selection.text.trim() || !note) {
      setStage("no-selection");
      return;
    }

    const prompt = buildInlinePrompt(
      action,
      selection.text.trim(),
      note.content,
      undefined,
      extraInstructions,
    );
    const requestId = newRequestId();
    requestRef.current = requestId;
    requestNoteIdRef.current = note.id;
    setStage("generating");
    setGeneratedText(null);
    setErrorInfo(null);
    setCanceling(false);

    try {
      const text = await runProviderText(settings.provider, settings, prompt, {
        requestId,
        timeoutMs: 180_000,
      });
      if (requestRef.current !== requestId) return;
      if (useNotesStore.getState().selectedId !== requestNoteIdRef.current) {
        requestRef.current = null;
        requestNoteIdRef.current = null;
        setSelection(null);
        setErrorInfo({
          code: "CANCELED",
          title: "已切换笔记",
          message: "笔记已切换，本次快捷改写已取消，没有修改任何笔记。",
          action: null,
          detail: null,
        });
        setStage("error");
        return;
      }
      requestRef.current = null;
      requestNoteIdRef.current = null;
      setGeneratedText(normalizeInlineOutput(action.id, text));
      setStage("preview");
    } catch (error) {
      if (requestRef.current !== requestId) return;
      requestRef.current = null;
      requestNoteIdRef.current = null;
      setErrorInfo(classifyGenerationError(error, provider, settings));
      setStage("error");
    } finally {
      if (requestRef.current === requestId) {
        requestRef.current = null;
        requestNoteIdRef.current = null;
        setCanceling(false);
      }
    }
  }

  function handleApplyPreview() {
    if (!selection || !generatedText) return;
    const applied = applyInlineResult(selection, generatedText, insertionMode);
    if (!applied.ok) {
      setErrorInfo({
        code: "RUN_FAILED",
        title: "结果没有写入",
        message: `${applied.reason}。结果没有修改笔记，请关闭后重新选中再试。`,
        action: null,
        detail: generatedText,
      });
      setStage("error");
      return;
    }

    const ui = useUiStore.getState();
    ui.closeInlineAction();
    ui.showToast(
      insertionMode === "replace"
        ? `已替换选区：${actionName}（Ctrl+Z 可撤销）`
        : `已插入到选区下方：${actionName}（Ctrl+Z 可撤销）`,
      "success",
    );
    setSelection(null);
    setGeneratedText(null);
    setStage("form");
  }

  function handleCancelGeneration() {
    const requestId = requestRef.current;
    if (!requestId || canceling) return;
    setCanceling(true);
    void cancelRun(requestId);
  }

  if (!open) return null;

  const canRetry = errorInfo?.action === "retry";
  const canGoSettings =
    errorInfo?.action === "settings" ||
    errorInfo?.code === "CLI_MISSING" ||
    errorInfo?.code === "AUTH_REQUIRED" ||
    errorInfo?.code === "PROVIDER_UNAVAILABLE";

  return (
    <Dialog
      open={open}
      onClose={closeDialog}
      className="max-w-[740px]"
      labelledBy="inline-action-title"
    >
      <header className="flex h-14 items-center gap-2.5 border-b border-line px-5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent">
          <Wand2 size={15} />
        </span>
        <div className="min-w-0">
          <h2
            id="inline-action-title"
            className="text-[13.5px] font-semibold text-ink"
          >
            AI 快捷改写与增强
          </h2>
          <p className="text-[10px] text-faint">{providerSummary(settings)}</p>
        </div>
        <button
          type="button"
          onClick={closeDialog}
          aria-label="关闭"
          className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-lg text-faint transition-colors hover:bg-hover hover:text-ink"
        >
          <X size={15} />
        </button>
      </header>

      <div className="max-h-[76vh] overflow-y-auto px-5 py-4">
        {stage === "no-selection" ? (
          <div className="py-8 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-faint">
              <Pencil size={18} />
            </span>
            <h3 className="mt-4 text-[14px] font-semibold text-ink">
              先在正文里选中一段文字
            </h3>
            <p className="mx-auto mt-1 max-w-[440px] text-[11.5px] leading-relaxed text-muted">
              AI 快捷改写只针对选中的句子或段落做展开、精简、补例子、画流程图等增强，不会新建笔记。选中文字后右键即可直接挑动作。
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <Button
                variant="primary"
                icon={<Pencil size={12} />}
                onClick={enterEditMode}
              >
                进入编辑态
              </Button>
              <Button variant="ghost" onClick={closeDialog}>
                关闭
              </Button>
            </div>
          </div>
        ) : null}

        {stage === "form" && selection ? (
          <div className="grid gap-4">
            {!desktop ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                浏览器演示版不能调用本机 CLI；请到桌面版使用 AI 快捷改写与增强。
              </div>
            ) : null}

            <div className="rounded-xl border border-line bg-surface px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[10px] text-faint">
                <span>当前选区</span>
                <span className="tabular-nums">
                  {selection.text.length} 字符
                </span>
              </div>
              <pre className="mt-1 max-h-24 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[10.5px] leading-relaxed text-ink">
                {selectionPreview(selection.text)}
              </pre>
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-medium text-ink">
                  选择处理动作
                </span>
                <span className="text-[10px] text-faint">
                  点击卡片自动匹配推荐写入方式，也可手动切换
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {INLINE_ACTIONS.map((item: InlineAction) => {
                  const active = item.id === action.id;
                  const defaultMode = inlineActionDefaultInsertion(item);
                  const zhName = inlineActionDisplayName(item);
                  const desc = inlineActionDisplayDescription(item);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectAction(item)}
                      aria-pressed={active}
                      className={cn(
                        "group flex flex-col gap-1.5 rounded-xl border p-2.5 text-left transition-all",
                        active
                          ? "border-accent/50 bg-accent-soft/80 ring-1 ring-accent/20"
                          : "border-line bg-card hover:border-line-strong hover:bg-hover/60",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors",
                            active
                              ? "bg-accent text-accent-ink"
                              : inlineActionIconTone(defaultMode),
                          )}
                        >
                          <AiIcon name={item.icon} size={13} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12px] font-semibold text-ink">
                            {zhName}
                          </div>
                          <div className="truncate text-[9px] text-faint">
                            {item.name}
                          </div>
                        </div>
                        <span className="shrink-0 rounded bg-surface px-1 py-0.5 text-[9px] text-faint">
                          {defaultMode === "replace" ? "替换" : "下方"}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-[10px] leading-relaxed text-muted">
                        {desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-start">
              <div className="grid gap-1.5">
                <span className="text-[11px] font-medium text-ink">
                  写入方式
                </span>
                <Segmented<InlineInsertionMode>
                  options={[
                    { value: "below", label: "插入到下方" },
                    { value: "replace", label: "替换选区" },
                  ]}
                  value={insertionMode}
                  onChange={setInsertionMode}
                  ariaLabel="内联结果写入方式"
                />
                <p className="max-w-[210px] text-[10px] leading-relaxed text-faint">
                  {insertionMode === "replace"
                    ? "确认预览后会替换当前选区，可 Ctrl+Z 撤销。"
                    : "确认预览后会保留原文，把结果插到选区下方。"}
                </p>
              </div>

              <div className="grid gap-1.5">
                <label
                  htmlFor="inline-extra"
                  className="text-[11px] font-medium text-ink"
                >
                  补充要求（可选）
                </label>
                <textarea
                  id="inline-extra"
                  value={extraInstructions}
                  onChange={(event) => setExtraInstructions(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      (event.ctrlKey || event.metaKey) &&
                      desktop &&
                      selection.text.trim()
                    ) {
                      event.preventDefault();
                      void startGeneration();
                    }
                  }}
                  rows={2}
                  placeholder="例如：结合当前业务场景举 2 个具体案例，控制在 200 字以内…"
                  className="w-full resize-y rounded-lg border border-line bg-card px-3 py-2 text-[12px] text-ink placeholder:text-faint focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/15"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <Button
                variant="primary"
                icon={<Sparkles size={13} />}
                disabled={!desktop || !selection.text.trim()}
                onClick={() => void startGeneration()}
              >
                生成预览 · {actionName}
              </Button>
              <Button
                variant="ghost"
                icon={<Settings size={12} />}
                onClick={openSettings}
              >
                AI 设置
              </Button>
              <span className="ml-auto text-[10px] text-faint">
                先预览效果，满意再写入原文。
              </span>
            </div>
          </div>
        ) : null}

        {stage === "generating" ? (
          <div className="py-10 text-center">
            <Loader2
              size={26}
              className="mx-auto animate-spin text-accent"
            />
            <h3 className="mt-4 text-[14px] font-semibold text-ink">
              正在执行「{actionName}」
            </h3>
            <p className="mx-auto mt-1 max-w-[460px] break-words text-[11.5px] leading-relaxed text-muted">
              {selection ? selectionPreview(selection.text, 160) : ""}
            </p>
            <p className="mt-2 text-[10.5px] text-faint">
              生成完成后会先让你预览，取消不会修改笔记。
            </p>
            <div className="mt-5">
              <Button
                variant="ghost"
                className="border border-line"
                icon={
                  canceling ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Square size={11} />
                  )
                }
                disabled={canceling}
                onClick={handleCancelGeneration}
              >
                {canceling ? "正在取消…" : "取消生成"}
              </Button>
            </div>
          </div>
        ) : null}

        {stage === "preview" && generatedText !== null && selection ? (
          <div className="grid gap-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-accent-soft text-accent">
                <AiIcon name={action.icon} size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-ink">
                预览「{actionName}」结果
              </h3>
              <span className="ml-auto text-[10px] tabular-nums text-faint">
                共 {generatedText.length} 字符
              </span>
            </div>

            <div
              className="max-h-[300px] overflow-y-auto rounded-xl border border-line bg-surface px-4 py-3"
              style={{ "--prose-size": "13px" } as CSSProperties}
            >
              <div className="pointer-events-none">
                <MarkdownView content={generatedText} />
              </div>
            </div>

            <details className="rounded-lg border border-line bg-card px-3 py-2">
              <summary className="cursor-pointer text-[10.5px] text-faint hover:text-ink">
                对照原选区文本（{selection.text.length} 字符）
              </summary>
              <pre className="mt-2 max-h-28 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[10.5px] leading-relaxed text-muted">
                {selection.text}
              </pre>
            </details>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2">
              <span className="text-[11px] font-medium text-ink">写入方式</span>
              <Segmented<InlineInsertionMode>
                options={[
                  { value: "below", label: "插入到下方" },
                  { value: "replace", label: "替换选区" },
                ]}
                value={insertionMode}
                onChange={setInsertionMode}
                ariaLabel="预览确认写入方式"
              />
              <span className="text-[10px] text-faint">
                写入后随时可 Ctrl+Z 撤销
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <Button
                variant="primary"
                icon={<Check size={13} />}
                onClick={handleApplyPreview}
              >
                {insertionMode === "replace" ? "确认替换选区" : "确认插至下方"}
              </Button>
              <Button
                variant="ghost"
                icon={<ArrowLeft size={12} />}
                onClick={() => setStage("form")}
              >
                返回修改
              </Button>
              <Button
                variant="ghost"
                icon={<RefreshCw size={12} />}
                onClick={() => void startGeneration()}
              >
                重新生成
              </Button>
            </div>
          </div>
        ) : null}

        {stage === "error" && errorInfo ? (
          <div className="grid gap-3">
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300">
                <AlertTriangle size={15} />
              </span>
              <div className="min-w-0">
                <h3 className="text-[13px] font-semibold text-ink">
                  {errorInfo.title}
                </h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  {errorInfo.message}
                </p>
              </div>
            </div>

            {errorInfo.detail ? (
              <details className="rounded-lg border border-line bg-surface px-3 py-2">
                <summary className="cursor-pointer text-[10.5px] text-faint">
                  查看原始输出
                </summary>
                <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-[10px] leading-relaxed text-muted">
                  {errorInfo.detail}
                </pre>
              </details>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              {canRetry ? (
                <Button
                  variant="primary"
                  icon={<RefreshCw size={13} />}
                  onClick={() => void startGeneration()}
                >
                  重试
                </Button>
              ) : null}
              {canGoSettings ? (
                <Button
                  variant="ghost"
                  className="border border-line"
                  icon={<Settings size={12} />}
                  onClick={openSettings}
                >
                  去设置
                </Button>
              ) : null}
              <Button
                variant="ghost"
                onClick={() => {
                  setErrorInfo(null);
                  setStage(selection ? "form" : "no-selection");
                }}
              >
                返回
              </Button>
              <Button variant="ghost" onClick={closeDialog}>
                关闭
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
