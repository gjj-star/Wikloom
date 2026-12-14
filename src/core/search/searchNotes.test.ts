import { describe, expect, it } from "vitest";
import type { Note } from "../notes/types";
import { searchNotes } from "./searchNotes";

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

describe("searchNotes", () => {
  const notes: Note[] = [
    makeNote({
      id: "body",
      title: "杂记",
      content: "这里提到了 React Hooks",
      updatedAt: 4000,
    }),
    makeNote({
      id: "tag",
      title: "状态管理",
      tags: ["react"],
      content: "Zustand 笔记",
      updatedAt: 3000,
    }),
    makeNote({
      id: "prefix",
      title: "React 渲染机制",
      updatedAt: 2000,
    }),
    makeNote({
      id: "exact",
      title: "React",
      updatedAt: 1000,
    }),
  ];

  it("sorts by updatedAt descending when query is blank", () => {
    expect(searchNotes(notes, "   ").map((note) => note.id)).toEqual([
      "body",
      "tag",
      "prefix",
      "exact",
    ]);
  });

  it("ranks exact title > prefix title > tag > body case-insensitively", () => {
    expect(searchNotes(notes, "  REACT ").map((note) => note.id)).toEqual([
      "exact",
      "prefix",
      "tag",
      "body",
    ]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(searchNotes(notes, "不存在的关键词")).toEqual([]);
  });
});
