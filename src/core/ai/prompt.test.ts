import { describe, expect, it } from "vitest";
import {
  blendModes,
  buildAppendPrompt,
  buildFullNotePrompt,
  buildInlinePrompt,
  CUSTOM_MODE_TEMPLATE,
  EMPTY_TOPIC_CONTEXT,
  extractSelectionContext,
  getFullNoteModes,
  getStandardModes,
  INLINE_ACTIONS,
  mergeModes,
  NOTE_MODES,
  resolveMode,
} from "./prompt";
import type { CustomMode } from "./settings";

function custom(overrides: Partial<CustomMode> = {}): CustomMode {
  return {
    id: "custom-test",
    name: "Custom Test",
    description: "test",
    prompt: 'Keep "{selection}" exactly.',
    ...overrides,
  };
}

describe("custom mode merge", () => {
  it("keeps a non-empty prompt byte-for-byte and resolves by id", () => {
    const mode = custom();
    const merged = mergeModes([mode]);
    expect(merged).toHaveLength(25);
    expect(merged.at(-1)?.prompt).toBe(mode.prompt);
    expect(resolveMode(mode.id, [mode]).id).toBe(mode.id);
  });

  it("falls back to the plugin template when the prompt is blank", () => {
    const mode = custom({ id: "custom-empty", prompt: "   " });
    expect(mergeModes([mode]).at(-1)?.prompt).toBe(CUSTOM_MODE_TEMPLATE);
  });

  it("falls back to explain for an unknown mode id", () => {
    expect(resolveMode("missing-mode", []).id).toBe("explain");
    expect(resolveMode("missing-mode", [custom()]).id).toBe("explain");
  });

  it("uses the custom prompt when building a full-note prompt", () => {
    const mode = custom({ prompt: 'Custom instructions for "{selection}".' });
    const prompt = buildFullNotePrompt(mode, "递归");
    expect(prompt).toContain('Custom instructions for "递归".');
  });
});

describe("inline actions", () => {
  it("keeps the nine plugin actions and fills selection plus context", () => {
    expect(INLINE_ACTIONS).toHaveLength(9);
    const action = INLINE_ACTIONS.find((item) => item.id === "simplify");
    expect(action).toBeTruthy();
    const prompt = buildInlinePrompt(
      action!,
      "需要简化的句子",
      "当前笔记正文",
    );
    expect(prompt).toContain("需要简化的句子");
    expect(prompt).toContain("当前笔记正文");
    expect(prompt).toContain("Output rules:");
  });

  it("appends optional extra instructions before output rules", () => {
    const action = INLINE_ACTIONS.find((item) => item.id === "add-examples")!;
    const prompt = buildInlinePrompt(
      action,
      "非侵入式自动化",
      "RPA 基础笔记",
      "2026-12-14",
      "请结合影刀 RPA 举例",
    );
    const extraIdx = prompt.indexOf("请结合影刀 RPA 举例");
    const rulesIdx = prompt.indexOf("Output rules:");
    expect(extraIdx).toBeGreaterThan(-1);
    expect(rulesIdx).toBeGreaterThan(extraIdx);
  });
});

describe("standard vs full-note modes, blending, and context extraction", () => {
  it("separates standard creation modes from full-note append modes", () => {
    const standard = getStandardModes([]);
    const fullNote = getFullNoteModes([]);
    expect(fullNote.map((m) => m.id)).toEqual([
      "question-generator",
      "active-recall-prep",
    ]);
    expect(standard.length + fullNote.length).toBe(NOTE_MODES.length);
    expect(standard.some((m) => m.fullNote)).toBe(false);
  });

  it("blends multiple modes into a cohesive prompt and keeps single mode as-is", () => {
    const feynman = NOTE_MODES.find((m) => m.id === "feynman")!;
    const compare = NOTE_MODES.find((m) => m.id === "compare")!;
    expect(blendModes([feynman])).toBe(feynman);

    const blended = blendModes([feynman, compare]);
    expect(blended.id).toBe("blended-feynman-compare");
    expect(blended.name).toBe("Feynman Teacher + Compare & Contrast");
    const prompt = buildFullNotePrompt(
      blended,
      "Agentic RPA",
      "RPA 基础上下文",
      "2026-12-14",
      "附带对比表格",
    );
    expect(prompt).toContain("Feynman Teacher");
    expect(prompt).toContain("Compare & Contrast");
    expect(prompt).toContain("RPA 基础上下文");
    expect(prompt).toContain("附带对比表格");
  });

  it("extracts selection-centered context and builds append prompts", () => {
    expect(extractSelectionContext("   ")).toBe(EMPTY_TOPIC_CONTEXT);
    const longDoc = `${"A".repeat(1500)}非侵入式RPA${"B".repeat(1500)}`;
    const ctx = extractSelectionContext(longDoc, {
      anchor: "非侵入式RPA",
      maxChars: 200,
    });
    expect(ctx).toContain("非侵入式RPA");
    expect(ctx.startsWith("...(truncated)\n")).toBe(true);
    expect(ctx.endsWith("\n...(truncated)")).toBe(true);

    const qMode = getFullNoteModes([])[0];
    const appendPrompt = buildAppendPrompt(
      qMode,
      "# RPA 基础\n正文",
      "2026-12-14",
      "重点出场景应用题",
    );
    expect(appendPrompt).toContain("# RPA 基础");
    expect(appendPrompt).toContain("重点出场景应用题");
    expect(appendPrompt).toContain("Do NOT include YAML frontmatter");
  });
});
