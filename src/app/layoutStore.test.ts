import { describe, expect, it } from "vitest";
import {
  LAYOUT_DEFAULTS,
  LAYOUT_STORAGE_KEY,
  clampPaneWidth,
  computeEffectiveWidths,
  computeNotesLayout,
  layoutViewport,
  limitDragWidth,
  resolveDragWidth,
  parseStoredLayout,
  serializeLayout,
  type LayoutWidths,
} from "./layoutStore";

describe("clampPaneWidth", () => {
  it("clamps below min and above max", () => {
    expect(clampPaneWidth("sidebar", 100)).toBe(180);
    expect(clampPaneWidth("sidebar", 999)).toBe(320);
    expect(clampPaneWidth("noteList", 500)).toBe(500);
    expect(clampPaneWidth("backlinks", 1000)).toBe(600);
  });

  it("falls back to that pane's default for non-finite numbers", () => {
    expect(clampPaneWidth("noteList", Number.NaN)).toBe(320);
    expect(clampPaneWidth("backlinks", Number.POSITIVE_INFINITY)).toBe(340);
  });
});

describe("stored layout", () => {
  it("falls back to defaults for missing, broken, or old data", () => {
    expect(parseStoredLayout(null)).toEqual(LAYOUT_DEFAULTS);
    expect(parseStoredLayout("{oops")).toEqual(LAYOUT_DEFAULTS);
    expect(parseStoredLayout("[]")).toEqual(LAYOUT_DEFAULTS);
    expect(
      parseStoredLayout(
        JSON.stringify({ version: 0, sidebar: 200, noteList: 300, backlinks: 340 }),
      ),
    ).toEqual(LAYOUT_DEFAULTS);
    expect(
      parseStoredLayout(
        JSON.stringify({ version: 1, sidebar: "220", noteList: 320, backlinks: 340 }),
      ),
    ).toEqual(LAYOUT_DEFAULTS);
  });

  it("clamps out-of-range numbers but keeps valid fields", () => {
    expect(
      parseStoredLayout(
        JSON.stringify({ version: 1, sidebar: 999, noteList: 250, backlinks: 10 }),
      ),
    ).toEqual({ sidebar: 320, noteList: 250, backlinks: 260 });
  });

  it("round-trips through serializeLayout", () => {
    const widths: LayoutWidths = { sidebar: 260, noteList: 400, backlinks: 300 };
    expect(parseStoredLayout(serializeLayout(widths))).toEqual(widths);
    expect(serializeLayout(widths)).toContain('"version":1');
    expect(LAYOUT_STORAGE_KEY).toBe("wikloom:layout.v1");
  });
});

describe("computeEffectiveWidths", () => {
  it("keeps saved widths on a roomy viewport", () => {
    const closed = computeEffectiveWidths(LAYOUT_DEFAULTS, 1280, false);
    expect(closed).toMatchObject({
      sidebar: 220,
      noteList: 320,
      backlinks: 0,
      main: 740,
      drawerTemporarilyCollapsed: false,
      noteListCompressed: false,
      overflow: false,
    });

    const open = computeEffectiveWidths(LAYOUT_DEFAULTS, 1280, true);
    expect(open).toMatchObject({ backlinks: 340, main: 400 });
  });

  it("temporarily collapses the drawer before touching the note list", () => {
    const result = computeEffectiveWidths(LAYOUT_DEFAULTS, 1100, true);
    expect(result.drawerTemporarilyCollapsed).toBe(true);
    expect(result.backlinks).toBe(0);
    expect(result.noteList).toBe(320);
    expect(result.main).toBe(560);
    expect(result.overflow).toBe(false);
  });

  it("compresses the note list down to 180 only when the drawer is already collapsed", () => {
    const result = computeEffectiveWidths(LAYOUT_DEFAULTS, 850, true);
    expect(result.drawerTemporarilyCollapsed).toBe(true);
    expect(result.noteListCompressed).toBe(true);
    expect(result.noteList).toBe(270);
    expect(result.main).toBe(360);
    expect(result.overflow).toBe(false);
  });

  it("keeps the main area at 360 even when minima do not fit", () => {
    const result = computeEffectiveWidths(LAYOUT_DEFAULTS, 700, true);
    expect(result.noteList).toBe(180);
    expect(result.main).toBe(360);
    expect(result.overflow).toBe(true);
  });

  it("compresses the note list on narrow windows when the drawer is closed", () => {
    const result = computeEffectiveWidths(LAYOUT_DEFAULTS, 800, false);
    expect(result.backlinks).toBe(0);
    expect(result.noteList).toBe(220);
    expect(result.noteListCompressed).toBe(true);
    expect(result.main).toBe(360);
  });
});

describe("limitDragWidth", () => {
  it("respects the pane range on a roomy viewport", () => {
    expect(
      limitDragWidth("sidebar", 500, LAYOUT_DEFAULTS, 1280, false),
    ).toBe(320);
  });

  it("stops before squeezing the main area below 360", () => {
    expect(limitDragWidth("sidebar", 320, LAYOUT_DEFAULTS, 900, false)).toBe(220);
    expect(limitDragWidth("noteList", 560, LAYOUT_DEFAULTS, 1280, true)).toBe(360);
    expect(limitDragWidth("backlinks", 600, LAYOUT_DEFAULTS, 1280, true)).toBe(380);
  });

  it("never returns less than the pane minimum", () => {
    expect(limitDragWidth("noteList", 10, LAYOUT_DEFAULTS, 700, true)).toBe(240);
  });
});

describe("full-width routes", () => {
  it("does not cap the sidebar by the note list on pages without it", () => {
    // 图谱等全宽页：900 宽、只有侧栏，侧栏可以拖到自身上限 320。
    expect(
      limitDragWidth("sidebar", 320, LAYOUT_DEFAULTS, 900, false, false),
    ).toBe(320);
    // 笔记页同样 900 宽，侧栏被列表 + 主内容 360 卡在 220。
    expect(limitDragWidth("sidebar", 320, LAYOUT_DEFAULTS, 900, false, true)).toBe(220);
  });
});

describe("computeNotesLayout (L3)", () => {
  it("subtracts the splitters that are actually rendered", () => {
    expect(layoutViewport(1280, true, true)).toBe(1262);
    expect(layoutViewport(1280, true, false)).toBe(1268);
    expect(layoutViewport(1280, false, false)).toBe(1274);
  });

  it("keeps the drawer open on a roomy window", () => {
    const result = computeNotesLayout(LAYOUT_DEFAULTS, 1440, true);
    expect(result.drawerTemporarilyCollapsed).toBe(false);
    expect(result.backlinks).toBe(340);
    expect(result.main).toBe(1440 - 18 - 220 - 320 - 340);
  });

  it("reproduces the 960px audit case without squeezing the main pane", () => {
    // 2026-11-06 复测：960 宽、默认宽度、打开反链 → 正文只剩 62px。
    const result = computeNotesLayout(LAYOUT_DEFAULTS, 960, true);
    expect(result.drawerTemporarilyCollapsed).toBe(true);
    expect(result.backlinks).toBe(0);
    expect(result.noteList).toBe(320);
    expect(result.main).toBe(960 - 12 - 220 - 320);
    expect(result.main).toBeGreaterThanOrEqual(360);
    expect(result.overflow).toBe(false);
  });

  it("compresses the list only after the drawer is gone, and never below 180", () => {
    const result = computeNotesLayout(LAYOUT_DEFAULTS, 860, true);
    expect(result.drawerTemporarilyCollapsed).toBe(true);
    expect(result.noteListCompressed).toBe(true);
    expect(result.noteList).toBe(860 - 12 - 220 - 360);
    expect(result.main).toBe(360);

    const tiny = computeNotesLayout(LAYOUT_DEFAULTS, 600, false);
    expect(tiny.noteList).toBe(180);
    expect(tiny.overflow).toBe(true);
    expect(tiny.drawerTemporarilyCollapsed).toBe(false);
  });

  it("never mutates the saved widths", () => {
    const saved: LayoutWidths = { sidebar: 260, noteList: 480, backlinks: 500 };
    const snapshot = { ...saved };
    computeNotesLayout(saved, 800, true);
    expect(saved).toEqual(snapshot);
    // 窗口恢复后按保存值还原。
    const wide = computeNotesLayout(saved, 1920, true);
    expect(wide).toMatchObject({ sidebar: 260, noteList: 480, backlinks: 500 });
  });
});

describe("resolveDragWidth (L3 narrow drag protection)", () => {
  it("protects saved noteList width when viewport compresses it below min 240", () => {
    // 820 宽下可用 808，sidebar=220，noteList 压到 228 < 240。
    // 任何拖动或键盘尝试都不应把保存值 320 悄悄改小成 240。
    expect(resolveDragWidth("noteList", 260, LAYOUT_DEFAULTS, 820, false, true)).toBeNull();
    expect(resolveDragWidth("noteList", 200, LAYOUT_DEFAULTS, 820, false, true)).toBeNull();
  });

  it("allows narrowing a compressed noteList when room >= 240, without downgrading on widen attempts", () => {
    // 900 宽下可用 888，sidebar=220，保存 noteList=400 被压到 308（>=240）。
    const saved: LayoutWidths = { sidebar: 220, noteList: 400, backlinks: 340 };
    // 试图往右拉宽：撞到上限，不应把保存值 400 降成 308。
    expect(resolveDragWidth("noteList", 340, saved, 900, false, true)).toBeNull();
    // 往左拉窄到 280：立即可调。
    expect(resolveDragWidth("noteList", 280, saved, 900, false, true)).toBe(280);
  });

  it("does not shrink sidebar when user drags right at a tight viewport", () => {
    // 700 宽极窄窗口：sidebar=220 已超过视口上限，往右拖应保持不动而不是反向缩成 180。
    expect(resolveDragWidth("sidebar", 240, LAYOUT_DEFAULTS, 700, false, true)).toBeNull();
    // 往左拖仍允许缩窄到 200。
    expect(resolveDragWidth("sidebar", 200, LAYOUT_DEFAULTS, 700, false, true)).toBe(200);
  });

  it("allows full sidebar range on full-width routes", () => {
    expect(resolveDragWidth("sidebar", 320, LAYOUT_DEFAULTS, 900, false, false)).toBe(320);
  });
});