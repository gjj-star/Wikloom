import { describe, expect, it } from "vitest";
import { extractWikiLinks, preprocessWikiLinks } from "./wikiLinks";

describe("extractWikiLinks", () => {
  it("extracts plain and aliased wiki links with source offsets", () => {
    const md = "先看 [[递归]]，再看 [[动态规划|DP]]。";
    const links = extractWikiLinks(md);

    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({ target: "递归", label: "递归" });
    expect(md.slice(links[0].start, links[0].end)).toBe("[[递归]]");
    expect(links[1]).toMatchObject({ target: "动态规划", label: "DP" });
    expect(md.slice(links[1].start, links[1].end)).toBe("[[动态规划|DP]]");
  });

  it("ignores wiki syntax inside fenced code blocks and inline code", () => {
    const md = [
      "正文 `[[行内代码]]` 之后有 [[真实链接]]。",
      "```md",
      "[[围栏代码]]",
      "```",
      "~~~",
      "[[波浪围栏]]",
      "~~~",
      "末尾 [[有效]]",
    ].join("\n");

    const links = extractWikiLinks(md);
    expect(links.map((link) => link.target)).toEqual(["真实链接", "有效"]);
  });

  it("skips empty targets and trims surrounding whitespace", () => {
    const md = "[[   ]] 和 [[  目标 | 别名  ]]";
    const links = extractWikiLinks(md);
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({ target: "目标", label: "别名" });
  });
});

describe("preprocessWikiLinks", () => {
  it("converts wiki links outside code into markdown wikilink URLs", () => {
    const md = "看 `[[不要改]]` 与 [[目标 1|别名]]";
    expect(preprocessWikiLinks(md)).toBe(
      "看 `[[不要改]]` 与 [别名](wikilink:%E7%9B%AE%E6%A0%87%201)",
    );
  });

  it("leaves fenced code blocks untouched", () => {
    const md = "```\n[[保留原样]]\n```\n[[外面]]";
    expect(preprocessWikiLinks(md)).toBe(
      "```\n[[保留原样]]\n```\n[外面](wikilink:%E5%A4%96%E9%9D%A2)",
    );
  });
});
