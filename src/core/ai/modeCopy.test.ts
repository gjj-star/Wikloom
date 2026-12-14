import { describe, expect, it } from "vitest";
import modeCopyDoc from "../../../docs/mode-copy.zh.md?raw";
import { INLINE_ACTIONS, NOTE_MODES } from "./prompt";
import {
  inlineActionDefaultInsertion,
  inlineActionDisplayDescription,
  inlineActionDisplayName,
  MODE_CATEGORIES,
  modeCategory,
  modeDisplayDescription,
  modeDisplayName,
} from "./modeCopy";

describe("modeCopy", () => {
  it("provides a Chinese name, description, and category for every built-in mode", () => {
    const validCategories = new Set(MODE_CATEGORIES.map((item) => item.id));
    for (const mode of NOTE_MODES) {
      const name = modeDisplayName(mode);
      const description = modeDisplayDescription(mode);
      expect(name.trim(), mode.id).not.toBe("");
      expect(description.trim(), mode.id).not.toBe("");
      expect(name, mode.id).toMatch(/[\u4e00-\u9fff]/);
      expect(description, mode.id).toMatch(/[\u4e00-\u9fff]/);
      expect(validCategories.has(modeCategory(mode)), mode.id).toBe(true);
    }
  });

  it("provides a Chinese name, description, and default insertion mode for every inline action", () => {
    for (const action of INLINE_ACTIONS) {
      const name = inlineActionDisplayName(action);
      const description = inlineActionDisplayDescription(action);
      const insertion = inlineActionDefaultInsertion(action);
      expect(name.trim(), action.id).not.toBe("");
      expect(description.trim(), action.id).not.toBe("");
      expect(name, action.id).toMatch(/[\u4e00-\u9fff]/);
      expect(description, action.id).toMatch(/[\u4e00-\u9fff]/);
      expect(["replace", "below"]).toContain(insertion);
    }
    expect(inlineActionDefaultInsertion(INLINE_ACTIONS.find((a) => a.id === "simplify")!)).toBe("replace");
    expect(inlineActionDefaultInsertion(INLINE_ACTIONS.find((a) => a.id === "add-examples")!)).toBe("below");
    expect(inlineActionDefaultInsertion(INLINE_ACTIONS.find((a) => a.id === "add-diagram")!)).toBe("below");
  });

  it("keeps docs/mode-copy.zh.md in sync with the built-in mode list", () => {
    const rows = modeCopyDoc
      .split(/\r?\n/)
      .map((line) => /^\| ([a-z0-9-]+) \| (.+?) \| (.+?) \|$/.exec(line))
      .filter((match): match is RegExpExecArray => match !== null)
      .map((match) => ({
        id: match[1],
        name: match[2].trim(),
        description: match[3].trim(),
      }))
      .filter((row) => row.id !== "---");

    expect(rows.map((row) => row.id)).toEqual(NOTE_MODES.map((mode) => mode.id));
    for (const mode of NOTE_MODES) {
      const row = rows.find((item) => item.id === mode.id);
      expect(row, mode.id).toBeDefined();
      expect(row?.name, mode.id).toBe(modeDisplayName(mode));
      expect(row?.description, mode.id).toBe(modeDisplayDescription(mode));
    }
  });
});
