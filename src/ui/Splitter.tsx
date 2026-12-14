import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "./cn";
import {
  LAYOUT_RANGES,
  clampPaneWidth,
  computeNotesLayout,
  resolveDragWidth,
  useLayoutStore,
  type LayoutWidths,
  type PaneKey,
} from "../app/layoutStore";
import { useNotesLayout } from "../app/useLayout";

/** 键盘 ←/→ 每次调整的宽度。 */
const KEYBOARD_STEP = 16;

interface SplitterProps {
  pane: PaneKey;
  /** 无障碍名称，例如「调整侧栏宽度」。 */
  label: string;
  /** 反链抽屉是否打开；决定拖动上限里抽屉占多少宽度。 */
  drawerOpen?: boolean;
  /**
   * 这一栏往哪个方向变宽：侧栏/笔记列表的分隔条在右缘（向右拖变宽），
   * 反链抽屉的分隔条在左缘（向左拖变宽）。
   */
  growDirection?: "right" | "left";
  /** 是否在笔记页；全宽页只有侧栏分隔条，上限不计笔记列表。 */
  notesRoute?: boolean;
}

interface DragState {
  pointerId: number;
  startX: number;
  startWidth: number;
  latestX: number;
  frame: number | null;
  drawerOpen: boolean;
  moved: boolean;
}

function readWidths(): LayoutWidths {
  const { sidebar, noteList, backlinks } = useLayoutStore.getState();
  return { sidebar, noteList, backlinks };
}

/** 当前在屏幕上实际渲染出来的宽度：窄窗压缩 noteList 时拖动与 ARIA 都按它算。 */
function currentRenderedWidth(
  pane: PaneKey,
  drawerOpen: boolean,
  notesRoute: boolean,
): number {
  const widths = readWidths();
  if (notesRoute && pane === "noteList") {
    return computeNotesLayout(widths, window.innerWidth, drawerOpen).noteList;
  }
  return clampPaneWidth(pane, widths[pane]);
}

function limitFor(
  pane: PaneKey,
  requested: number,
  drawerOpen: boolean,
  notesRoute: boolean,
): number | null {
  return resolveDragWidth(
    pane,
    requested,
    readWidths(),
    window.innerWidth,
    drawerOpen,
    notesRoute,
  );
}

/**
 * 栏间分隔条：6px 命中区，视觉上 1px 竖线。
 * 拖动用 pointer capture + rAF 合并；松手/取消才写 localStorage；
 * 双击恢复该栏默认宽度；←/→ 调 16px，Home/End 到端点。
 */
export function Splitter({
  pane,
  label,
  drawerOpen = false,
  growDirection = "right",
  notesRoute = true,
}: SplitterProps) {
  const width = useLayoutStore((state) => state[pane]);
  const notesLayout = useNotesLayout();
  const displayWidth =
    notesRoute && pane === "noteList"
      ? notesLayout.noteList
      : clampPaneWidth(pane, width);
  const setWidth = useLayoutStore((state) => state.setWidth);
  const resetWidth = useLayoutStore((state) => state.resetWidth);
  const persist = useLayoutStore((state) => state.persist);

  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const drawerOpenRef = useRef(drawerOpen);
  // 分隔条在栏的左缘时，指针往左移才是变宽。
  const growSign = growDirection === "left" ? -1 : 1;

  useEffect(() => {
    drawerOpenRef.current = drawerOpen;
  }, [drawerOpen]);

  const applyWidth = useCallback(
    (clientX: number) => {
      const drag = dragRef.current;
      if (!drag) return;
      const next = limitFor(
        pane,
        drag.startWidth + (clientX - drag.startX) * growSign,
        drag.drawerOpen,
        notesRoute,
      );
      if (next !== null) setWidth(pane, next);
    },
    [pane, setWidth, growSign, notesRoute],
  );

  const clearBodyStyles = useCallback(() => {
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    delete document.body.dataset.dragging;
  }, []);

  const releasePointer = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const element = event.currentTarget;
    if (element.hasPointerCapture(event.pointerId)) {
      element.releasePointerCapture(event.pointerId);
    }
  }, []);

  // 组件卸载时（例如切到全宽页）丢掉未执行的帧，别把拖动样式留在 body 上。
  useEffect(() => {
    return () => {
      const drag = dragRef.current;
      if (drag?.frame != null) cancelAnimationFrame(drag.frame);
      dragRef.current = null;
      clearBodyStyles();
    };
  }, [clearBodyStyles]);

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    element.focus({ preventScroll: true });
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: currentRenderedWidth(pane, drawerOpenRef.current, notesRoute),
      latestX: event.clientX,
      frame: null,
      drawerOpen: drawerOpenRef.current,
      moved: false,
    };
    setDragging(true);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.body.dataset.dragging = "true";
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (event.clientX !== drag.startX) drag.moved = true;
    drag.latestX = event.clientX;
    if (drag.frame !== null) return;
    drag.frame = requestAnimationFrame(() => {
      const current = dragRef.current;
      if (!current) return;
      current.frame = null;
      applyWidth(current.latestX);
    });
  }

  function finishDrag(
    event: ReactPointerEvent<HTMLDivElement>,
    applyFinal: boolean,
  ) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.frame !== null) {
      cancelAnimationFrame(drag.frame);
      drag.frame = null;
    }
    if (applyFinal && drag.moved) applyWidth(event.clientX);
    const shouldPersist = drag.moved;
    dragRef.current = null;
    setDragging(false);
    clearBodyStyles();
    releasePointer(event);
    if (shouldPersist) persist();
  }

  function handleDoubleClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    resetWidth(pane);
    persist();
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const { min, max } = LAYOUT_RANGES[pane];
    const step = KEYBOARD_STEP * growSign;
    let requested: number;
    switch (event.key) {
      case "ArrowLeft":
        requested = displayWidth - step;
        break;
      case "ArrowRight":
        requested = displayWidth + step;
        break;
      case "Home":
        requested = min;
        break;
      case "End":
        requested = max;
        break;
      default:
        return;
    }
    event.preventDefault();
    const next = limitFor(pane, requested, drawerOpenRef.current, notesRoute);
    if (next === null) return;
    setWidth(pane, next);
    persist();
  }

  const { min, max } = LAYOUT_RANGES[pane];

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(displayWidth)}
      aria-valuemin={Math.min(min, Math.round(displayWidth))}
      aria-valuemax={max}
      tabIndex={0}
      data-splitter={pane}
      title="拖动调整宽度，双击恢复默认"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => finishDrag(event, true)}
      onPointerCancel={(event) => finishDrag(event, false)}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        "group relative w-1.5 shrink-0 cursor-col-resize touch-none select-none focus-visible:outline-none",
        dragging && "cursor-col-resize",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-line transition-colors",
          "group-hover:bg-accent group-focus-visible:bg-accent",
          dragging && "bg-accent",
        )}
      />
    </div>
  );
}
