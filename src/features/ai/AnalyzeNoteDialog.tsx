import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  Check,
  Loader2,
  RefreshCw,
  Settings,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import {
  buildAppendPrompt,
  getFullNoteModes,
  type NoteMode,
} from "../../core/ai/prompt";
import {
  modeDisplayDescription,
  modeDisplayName,
  modeEnglishName,
} from "../../core/ai/modeCopy";
import { getProvider, providerModel } from "../../core/ai/providers";
import {
  classifyGenerationError,
  type GenerationErrorInfo,
} from "../../core/ai/generate";
import { cancelRun, runProviderText } from "../../core/ai/runner";
import type { AiSettings } from "../../core/ai/settings";
import { isTauriRuntime } from "../../core/fs/runtime";
import { countCharacters } from "../../core/text/plainText";
import { MarkdownView } from "../editor/MarkdownView";
import { useNotesStore } from "../notes/store";
import { useAiSettingsStore } from "./aiSettingsStore";
import { useUiStore } from "../../app/uiStore";
import { Button } from "../../ui/Button";
import { cn } from "../../ui/cn";
import { Dialog } from "../../ui/Dialog";
import { AiIcon, categoryIconTone } from "./aiIcons";

type Stage = "form" | "generating" | "preview" | "saving" | "error";

function newRequestId(): string {
  return `ai-analyze-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function providerSummary(settings: AiSettings): string {
  const provider = getProvider(settings.provider);
  const model = providerModel(provider, settings);
  return `${provider.label} · ${model || "默认模型"}`;
}

export function AnalyzeNoteDialog() {
  const open = useUiStore((state) => state.analyzeNoteOpen);
  const settings = useAiSettingsStore((state) => state.settings);
  const notes = useNotesStore((state) => state.notes);
  const selectedId = useNotesStore((state) => state.selectedId);
  const note = notes.find((item) => item.id === selectedId);
  const desktop = isTauriRuntime();
  const provider = getProvider(settings.provider);

  const studyModes = useMemo(
    () => getFullNoteModes(settings.customModes),
    [settings.customModes],
  );

  const [modeId, setModeId] = useState(studyModes[0]?.id ?? "question-generator");
  const [extraInstructions, setExtraInstructions] = useState("");
  const [resultText, setResultText] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("form");
  const [errorInfo, setErrorInfo] = useState<GenerationErrorInfo | null>(null);
  const [canceling, setCanceling] = useState(false);

  const requestRef = useRef<string | null>(null);
  const openNoteIdRef = useRef<string | null>(null);

  const selectedMode: NoteMode | undefined =
    studyModes.find((item) => item.id === modeId) ?? studyModes[0];

  useEffect(() => {
    if (!open) return;
    const state = useNotesStore.getState();
    openNoteIdRef.current = state.selectedId ?? null;
    setModeId(studyModes[0]?.id ?? "question-generator");
    setExtraInstructions("");
    setResultText(null);
    setErrorInfo(null);
    setCanceling(false);
    setStage("form");
  }, [open, studyModes]);

  useEffect(() => {
    if (!open) return;
    const currentId = note?.id ?? "";
    if (openNoteIdRef.current === null || openNoteIdRef.current === currentId) {
      return;
    }
    const requestId = requestRef.current;
    requestRef.current = null;
    if (requestId) void cancelRun(requestId);
    setResultText(null);
    setCanceling(false);
    setErrorInfo({
      code: "CANCELED",
      title: "已切换笔记",
      message: "笔记已切换，本次整篇复盘生成已取消，没有修改任何笔记。",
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
      openNoteIdRef.current = null;
      if (requestId) void cancelRun(requestId);
    };
  }, [open]);

  function closeDialog() {
    const requestId = requestRef.current;
    requestRef.current = null;
    openNoteIdRef.current = null;
    if (requestId) void cancelRun(requestId);
    setResultText(null);
    setErrorInfo(null);
    setCanceling(false);
    setStage("form");
    useUiStore.getState().closeAnalyzeNote();
  }

  function openSettings() {
    closeDialog();
    useUiStore.getState().navigate("settings");
  }

  async function startGeneration() {
    if (requestRef.current || !selectedMode || !note) return;
    if (!desktop) {
      setErrorInfo({
        code: "NOT_DESKTOP",
        title: "需要桌面版",
        message: "浏览器演示版不能调用本机 CLI。请在桌面版里使用整篇复盘出题。",
        action: null,
        detail: null,
      });
      setStage("error");
      return;
    }

    const prompt = buildAppendPrompt(
      selectedMode,
      note.content,
      undefined,
      extraInstructions,
    );
    const requestId = newRequestId();
    requestRef.current = requestId;
    setStage("generating");
    setResultText(null);
    setErrorInfo(null);
    setCanceling(false);

    try {
      const text = await runProviderText(settings.provider, settings, prompt, {
        requestId,
        timeoutMs: 180_000,
      });
      if (requestRef.current !== requestId) return;
      requestRef.current = null;
      setResultText(text.trim());
      setStage("preview");
    } catch (error) {
      if (requestRef.current !== requestId) return;
      requestRef.current = null;
      setErrorInfo(classifyGenerationError(error, provider, settings));
      setStage("error");
    } finally {
      if (requestRef.current === requestId) {
        requestRef.current = null;
        setCanceling(false);
      }
    }
  }

  async function handleAppend() {
    if (!note || !resultText) return;
    setStage("saving");
    const store = useNotesStore.getState();
    const base = note.content.trimEnd();
    const nextContent = `${base}\n\n${resultText}\n`;
    store.updateContent(note.id, nextContent);
    const saved = await store.saveNote(note.id);
    const ui = useUiStore.getState();
    ui.closeAnalyzeNote();
    if (saved) {
      ui.showToast(
        `已把「${selectedMode ? modeDisplayName(selectedMode) : "练习"}」追加到《${note.title}》末尾`,
        "success",
      );
    } else {
      ui.showToast("已追加到正文，但保存磁盘失败，请手动 Ctrl+S 保存。", "error");
    }
    setResultText(null);
    setStage("form");
  }

  function handleCancel() {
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
      className="max-w-[680px]"
      labelledBy="analyze-note-title"
    >
      <header className="flex h-14 items-center gap-2.5 border-b border-line px-5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent">
          <Brain size={15} />
        </span>
        <div className="min-w-0">
          <h2
            id="analyze-note-title"
            className="text-[13.5px] font-semibold text-ink"
          >
            整篇笔记 AI 复盘与出题
          </h2>
          <p className="text-[10px] text-faint">
            {providerSummary(settings)}
            {note ? ` · 当前笔记《${note.title}》` : ""}
          </p>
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
        {!note ? (
          <div className="py-8 text-center text-[12px] text-muted">
            请先打开一篇笔记，再生成复习题或主动回忆练习。
          </div>
        ) : stage === "form" ? (
          <div className="grid gap-4">
            {!desktop ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                浏览器演示版不能调用本机 CLI；请到桌面版使用整篇复盘与出题。
              </div>
            ) : null}

            <div className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[11px] leading-relaxed text-muted">
              AI 会通读整篇《<span className="font-medium text-ink">{note.title}</span>》（共{" "}
              {countCharacters(note.content)} 字），在确认预览后把练习追加到笔记末尾，方便间隔复习。
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {studyModes.map((mode) => {
                const active = mode.id === selectedMode?.id;
                const zhName = modeDisplayName(mode);
                const enName = modeEnglishName(mode);
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setModeId(mode.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-3 text-left transition-all",
                      active
                        ? "border-accent/50 bg-accent-soft/80 ring-1 ring-accent/20"
                        : "border-line bg-card hover:border-line-strong hover:bg-hover/60",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        active
                          ? "bg-accent text-accent-ink"
                          : categoryIconTone("review"),
                      )}
                    >
                      <AiIcon name={mode.icon} size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="text-[12.5px] font-semibold text-ink">
                          {zhName}
                        </span>
                        {enName ? (
                          <span className="truncate text-[9.5px] text-faint">
                            {enName}
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-1 block text-[10.5px] leading-relaxed text-muted">
                        {modeDisplayDescription(mode)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-1.5">
              <label
                htmlFor="analyze-extra"
                className="text-[11px] font-medium text-ink"
              >
                补充要求（可选）
              </label>
              <textarea
                id="analyze-extra"
                value={extraInstructions}
                onChange={(event) => setExtraInstructions(event.target.value)}
                rows={2}
                placeholder="例如：用中文出题，侧重区分易混淆概念和实战排错场景…"
                className="w-full resize-y rounded-lg border border-line bg-card px-3 py-2 text-[12px] text-ink placeholder:text-faint focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <Button
                variant="primary"
                icon={<Sparkles size={13} />}
                disabled={!desktop || !selectedMode}
                onClick={() => void startGeneration()}
              >
                生成预览 · {selectedMode ? modeDisplayName(selectedMode) : ""}
              </Button>
              <Button
                variant="ghost"
                icon={<Settings size={12} />}
                onClick={openSettings}
              >
                AI 设置
              </Button>
            </div>
          </div>
        ) : stage === "generating" ? (
          <div className="py-10 text-center">
            <Loader2 size={26} className="mx-auto animate-spin text-accent" />
            <h3 className="mt-4 text-[14px] font-semibold text-ink">
              正在为《{note.title}》生成
              {selectedMode ? modeDisplayName(selectedMode) : "练习"}
            </h3>
            <p className="mt-1.5 text-[11px] text-faint">
              完成后先让你预览，确认才会追加到笔记末尾。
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
                onClick={handleCancel}
              >
                {canceling ? "正在取消…" : "取消生成"}
              </Button>
            </div>
          </div>
        ) : stage === "preview" && resultText ? (
          <div className="grid gap-3">
            <div className="flex items-center gap-2">
              <Check size={14} className="text-accent" />
              <h3 className="text-[13px] font-semibold text-ink">
                预览追加内容
              </h3>
              <span className="ml-auto text-[10px] text-faint">
                共 {countCharacters(resultText)} 字
              </span>
            </div>

            <div
              className="max-h-[320px] overflow-y-auto rounded-xl border border-line bg-surface px-4 py-3"
              style={{ "--prose-size": "13px" } as CSSProperties}
            >
              <div className="pointer-events-none">
                <MarkdownView content={resultText} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <Button
                variant="primary"
                icon={<Check size={13} />}
                onClick={() => void handleAppend()}
              >
                追加到笔记末尾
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
        ) : stage === "saving" ? (
          <div className="py-10 text-center">
            <Loader2 size={24} className="mx-auto animate-spin text-accent" />
            <p className="mt-3 text-[12.5px] text-muted">正在追加并保存笔记…</p>
          </div>
        ) : stage === "error" && errorInfo ? (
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
              <Button variant="ghost" onClick={() => setStage("form")}>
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
