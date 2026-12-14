import { useEffect, useMemo } from "react";
import {
  computeNotesLayout,
  useLayoutStore,
  type EffectiveWidths,
} from "./layoutStore";
import { useUiStore } from "./uiStore";

/**
 * 监听窗口宽度，rAF 合并到每帧最多一次写入 layoutStore.viewport。
 * 只在 Shell 挂一次；全程不写 localStorage，保存值不受窄窗影响。
 */
export function useViewportTracking(): void {
  const setViewport = useLayoutStore((state) => state.setViewport);

  useEffect(() => {
    let frame: number | null = null;
    const sync = () => {
      frame = null;
      setViewport(window.innerWidth);
    };
    const handleResize = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [setViewport]);
}

/**
 * 笔记页三栏的有效宽度：保存值 + 当前窗口 + 抽屉开关 → 让位后的实际宽度。
 * 只选原始数字，再用 useMemo 组合，避免 selector 每次返回新对象导致重渲染。
 */
export function useNotesLayout(): EffectiveWidths {
  const sidebar = useLayoutStore((state) => state.sidebar);
  const noteList = useLayoutStore((state) => state.noteList);
  const backlinks = useLayoutStore((state) => state.backlinks);
  const viewport = useLayoutStore((state) => state.viewport);
  const drawerOpen = useUiStore((state) => state.backlinksOpen);

  return useMemo(
    () =>
      computeNotesLayout({ sidebar, noteList, backlinks }, viewport, drawerOpen),
    [sidebar, noteList, backlinks, viewport, drawerOpen],
  );
}
