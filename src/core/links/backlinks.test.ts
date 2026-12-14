import { describe, expect, it } from "vitest";
import type { Note } from "../notes/types";
import { getBacklinks } from "./backlinks";

function makeNote(overrides: Partial<Note> & { id: string; title: string }): Note {
  return {
    content: "",
    tags: [],
    filePath: `${overrides.title}.md`,
    createdAt: 1000,
    updatedAt: 1000,
    extra: {},
    ...overrides,
  };
}

describe("getBacklinks", () => {
  it("separates explicit references from unlinked mentions and avoids duplicates", () => {
    const target = makeNote({ id: "t", title: "Recursion" });
    const refNote = makeNote({
      id: "r",
      title: "Ref",
      content: "这里链接了 [[recursion|递归]]，正文也提到 Recursion。",
      updatedAt: 2000,
    });
    const mentionNote = makeNote({
      id: "m",
      title: "Mention",
      content: "这里只提到了 recursion，没有双链。",
      updatedAt: 3000,
    });
    const selfNote = makeNote({
      id: "t",
      title: "Recursion",
      content: "自引 [[Recursion]] 不应进入反链。",
    });

    const groups = getBacklinks(target, [selfNote, refNote, mentionNote]);
    expect(groups.references.map((item) => item.note.id)).toEqual(["r"]);
    expect(groups.references[0].snippet).toContain("递归");
    expect(groups.references[0].snippet).not.toContain("recursion|");
    expect(groups.mentions.map((item) => item.note.id)).toEqual(["m"]);
  });

  it("ignores fenced code blocks and titles inside unrelated wiki links", () => {
    const target = makeNote({ id: "t", title: "图谱" });
    const inCodeOnly = makeNote({
      id: "c",
      title: "Code",
      content: "```\n[[图谱]] 和 图谱\n```",
    });
    const insideOtherLink = makeNote({
      id: "o",
      title: "Other",
      content: "只写了 [[知识图谱]]，没有单独提到目标。",
    });
    const bothOtherAndPlain = makeNote({
      id: "b",
      title: "Both",
      content: "先看 [[知识图谱]]，再单独讨论图谱设计。",
    });

    const groups = getBacklinks(target, [
      target,
      inCodeOnly,
      insideOtherLink,
      bothOtherAndPlain,
    ]);
    expect(groups.references).toHaveLength(0);
    expect(groups.mentions.map((item) => item.note.id)).toEqual(["b"]);
  });

  it("returns empty groups for an empty target title", () => {
    const target = makeNote({ id: "t", title: "   " });
    const other = makeNote({ id: "o", title: "Other", content: "正文" });
    expect(getBacklinks(target, [target, other])).toEqual({
      references: [],
      mentions: [],
    });
  });
});
