import { create } from "zustand";

export const LAYOUT_STORAGE_KEY = "wikloom:layout.v1";
export const LAYOUT_STORAGE_VERSION = 1;
/** 主内容（编辑器/阅读区）的最小宽度。 */
export const MAIN_MIN_WIDTH = 360;
/** 窄窗时笔记列表允许临时压到的最小值；这个值不写回保存值。 */
export const NOTE_LIST_NARROW_MIN = 180;

export type PaneKey = "sidebar" | "noteList" | "backlinks";

export interface LayoutWidths {
  sidebar: number;
  noteList: number;
  backlinks: number;
}

export interface EffectiveWidths extends LayoutWidths {
  /** 主内容拿到的宽度，始终不小于 MAIN_MIN_WIDTH。 */
  main: number;
  /** 抽屉本来开着，但因为窗口不够宽被临时收起（保存值不变）。 */
  drawerTemporarilyCollapsed: boolean;
  /** 笔记列表被临时压窄（保存值不变）。 */
  noteListCompressed: boolean;
  /** 连最小宽度都放不下：主内容仍保持 360，超出的部分允许横向溢出。 */
  overflow: boolean;
}

export const LAYOUT_DEFAULTS: LayoutWidths = {
  sidebar: 220,
  noteList: 320,
  backlinks: 340,
};

export const LAYOUT_RANGES: Record<PaneKey, { min: number; max: number }> = {
  sidebar: { min: 180, max: 320 },
  noteList: { min: 240, max: 560 },
  backlinks: { min: 260, max: 600 },
};

/** 单栏 clamp：数字超范围夹到边界，非有限数字回落该栏默认值。 */
export function clampPaneWidth(pane: PaneKey, value: number): number {
  const { min, max } = LAYOUT_RANGES[pane];
  if (!Number.isFinite(value)) return LAYOUT_DEFAULTS[pane];
  return Math.min(max, Math.max(min, value));
}

function fallbackWidths(): LayoutWidths {
  return { ...LAYOUT_DEFAULTS };
}

/**
 * 解析 localStorage 里的宽度。
 * 两层兜底：JSON/版本/字段类型任一不对 → 整体回落默认；
 * 字段是数字但超范围 → 逐项 clamp，其他字段保留。
 */
export function parseStoredLayout(raw: string | null): LayoutWidths {
  if (!raw) return fallbackWidths();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fallbackWidths();
  }
  if (typeof parsed !== "object" || parsed === null) return fallbackWidths();
  const record = parsed as Record<string, unknown>;
  if (record.version !== LAYOUT_STORAGE_VERSION) return fallbackWidths();
  const values = [record.sidebar, record.noteList, record.backlinks];
  if (
    !values.every(
      (value) => typeof value === "number" && Number.isFinite(value),
    )
  ) {
    return fallbackWidths();
  }
  return {
    sidebar: clampPaneWidth("sidebar", record.sidebar as number),
    noteList: clampPaneWidth("noteList", record.noteList as number),
    backlinks: clampPaneWidth("backlinks", record.backlinks as number),
  };
}

export function serializeLayout(widths: LayoutWidths): string {
  return JSON.stringify({
    version: LAYOUT_STORAGE_VERSION,
    sidebar: widths.sidebar,
    noteList: widths.noteList,
    backlinks: widths.backlinks,
  });
}

/**
 * 把保存宽度换算成当前窗口下的实际宽度。
 * 窄窗让位顺序（定稿口径）：先临时收起反链抽屉 → 仍不够把笔记列表压到 180
 * → 主内容始终 ≥360；全程只算有效宽度，不修改保存值。
 */
export function computeEffectiveWidths(
  widths: LayoutWidths,
  viewportWidth: number,
  drawerOpen: boolean,
): EffectiveWidths {
  const available = Math.max(0, Math.floor(viewportWidth));
  const sidebar = clampPaneWidth("sidebar", widths.sidebar);
  let noteList = clampPaneWidth("noteList", widths.noteList);
  let backlinks = drawerOpen ? clampPaneWidth("backlinks", widths.backlinks) : 0;

  let drawerTemporarilyCollapsed = false;
  if (
    drawerOpen &&
    sidebar + noteList + backlinks + MAIN_MIN_WIDTH > available
  ) {
    backlinks = 0;
    drawerTemporarilyCollapsed = true;
  }

  let noteListCompressed = false;
  if (sidebar + noteList + backlinks + MAIN_MIN_WIDTH > available) {
    const allowed = available - sidebar - backlinks - MAIN_MIN_WIDTH;
    const target = Math.max(NOTE_LIST_NARROW_MIN, Math.min(noteList, allowed));
    if (target < noteList) {
      noteListCompressed = true;
      noteList = target;
    }
  }

  const main = available - sidebar - noteList - backlinks;
  return {
    sidebar,
    noteList,
    backlinks,
    main: Math.max(main, MAIN_MIN_WIDTH),
    drawerTemporarilyCollapsed,
    noteListCompressed,
    overflow: main < MAIN_MIN_WIDTH,
  };
}

/**
 * 拖动时的宽度上限：既受单栏范围限制，也不能把主内容压到 360 以下。
 * 其他两栏用当前保存值算出的有效宽度（窄窗下可能已经临时压缩）。
 */
export function limitDragWidth(
  pane: PaneKey,
  next: number,
  widths: LayoutWidths,
  viewportWidth: number,
  drawerOpen: boolean,
  /** 全宽页（图谱/标签/剪藏/设置）不挂笔记列表，侧栏上限不该被列表宽度卡住。 */
  hasNoteList = true,
): number {
  const requested = clampPaneWidth(pane, next);
  const effective: LayoutWidths = hasNoteList
    ? computeEffectiveWidths(widths, viewportWidth, drawerOpen)
    : { sidebar: clampPaneWidth("sidebar", widths.sidebar), noteList: 0, backlinks: 0 };
  const others =
    effective.sidebar +
    effective.noteList +
    effective.backlinks -
    effective[pane];
  const maxByViewport = viewportWidth - MAIN_MIN_WIDTH - others;
  const { min } = LAYOUT_RANGES[pane];
  return Math.min(requested, Math.max(min, maxByViewport));
}

/** 分隔条是 6px 的 flex 项，占布局宽度，算主内容时必须扣掉。 */
export const SPLITTER_WIDTH = 6;

/**
 * 各栏可分到的总宽度：视口减去当前会渲染的分隔条。
 * 笔记页有 S1、S2，抽屉真正显示时再加 S3；全宽页只有 S1。
 */
export function layoutViewport(
  viewportWidth: number,
  notesRoute: boolean,
  drawerVisible: boolean,
): number {
  const splitters = notesRoute ? (drawerVisible ? 3 : 2) : 1;
  return Math.max(0, viewportWidth - splitters * SPLITTER_WIDTH);
}

/**
 * 笔记页的实际布局（L3）：在 computeEffectiveWidths 的让位顺序上再把分隔条算进去。
 * 抽屉被临时收起时 S3 不渲染，所以收起后按两条分隔条重新计算。
 */
export function computeNotesLayout(
  widths: LayoutWidths,
  viewportWidth: number,
  drawerOpen: boolean,
): EffectiveWidths {
  if (drawerOpen) {
    const withDrawer = computeEffectiveWidths(
      widths,
      layoutViewport(viewportWidth, true, true),
      true,
    );
    if (!withDrawer.drawerTemporarilyCollapsed) return withDrawer;
  }
  const withoutDrawer = computeEffectiveWidths(
    widths,
    layoutViewport(viewportWidth, true, false),
    false,
  );
  return { ...withoutDrawer, drawerTemporarilyCollapsed: drawerOpen };
}

/**
 * 分隔条拖动/键盘调整的最终目标宽度（L3）：
 * - 全宽页与笔记页统一扣掉当前实际渲染的分隔条宽度；
 * - 窄窗把某栏压在视口上限以下时，往宽处拖不动不能反向把保存值改小；
 * - noteList 已被压到 240 以下（如 820 宽）时，任何合法保存值渲染效果都一样，直接不动保存值。
 * 返回 null 表示本次操作不应改写保存值。
 */
export function resolveDragWidth(
  pane: PaneKey,
  requested: number,
  widths: LayoutWidths,
  viewportWidth: number,
  drawerOpen: boolean,
  notesRoute = true,
): number | null {
  const { min } = LAYOUT_RANGES[pane];
  const available = layoutViewport(viewportWidth, notesRoute, drawerOpen);

  if (notesRoute && pane === "noteList") {
    const effective = computeNotesLayout(widths, viewportWidth, drawerOpen);
    const maxByViewport =
      available - MAIN_MIN_WIDTH - effective.sidebar - effective.backlinks;
    if (effective.noteListCompressed) {
      if (maxByViewport < min) return null;
      if (requested >= effective.noteList) return null;
      return clampPaneWidth("noteList", requested);
    }
  }

  const effective: LayoutWidths = notesRoute
    ? computeNotesLayout(widths, viewportWidth, drawerOpen)
    : {
        sidebar: clampPaneWidth("sidebar", widths.sidebar),
        noteList: 0,
        backlinks: 0,
      };
  const current = effective[pane];
  const others =
    effective.sidebar + effective.noteList + effective.backlinks - current;
  const maxByViewport = available - MAIN_MIN_WIDTH - others;
  if (maxByViewport < current) {
    if (requested >= current) return null;
    return clampPaneWidth(pane, requested);
  }

  return limitDragWidth(
    pane,
    requested,
    widths,
    available,
    drawerOpen,
    notesRoute,
  );
}

function currentViewport(): number {
  return typeof window === "undefined" ? 1280 : window.innerWidth;
}

interface LayoutState extends LayoutWidths {
  /** 当前窗口宽度；只在内存里，不写 localStorage。 */
  viewport: number;
  setViewport: (width: number) => void;
  setWidth: (pane: PaneKey, value: number) => void;
  resetWidth: (pane: PaneKey) => void;
  hydrate: () => void;
  persist: () => void;
}

function readStorage(): LayoutWidths {
  try {
    return parseStoredLayout(localStorage.getItem(LAYOUT_STORAGE_KEY));
  } catch {
    return fallbackWidths();
  }
}

function writeStorage(widths: LayoutWidths): void {
  try {
    localStorage.setItem(LAYOUT_STORAGE_KEY, serializeLayout(widths));
  } catch {
    // 隐私模式/配额满：宽度保持内存态即可，不影响使用。
  }
}

// 初始值直接读盘：避免首帧先按默认宽度画一遍、hydrate 后再跳一下。
export const useLayoutStore = create<LayoutState>((set, get) => ({
  ...readStorage(),
  viewport: currentViewport(),
  setViewport(width) {
    if (get().viewport !== width) set({ viewport: width });
  },
  setWidth(pane, value) {
    set({ [pane]: clampPaneWidth(pane, value) } as Partial<LayoutWidths>);
  },
  resetWidth(pane) {
    set({ [pane]: LAYOUT_DEFAULTS[pane] } as Partial<LayoutWidths>);
  },
  hydrate() {
    set(readStorage());
  },
  persist() {
    const { sidebar, noteList, backlinks } = get();
    writeStorage({ sidebar, noteList, backlinks });
  },
}));
