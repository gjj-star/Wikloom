import { Suspense, lazy, useEffect, useRef } from "react";
import { BacklinkDrawer } from "../features/links/BacklinkDrawer";
import { ClipperPage } from "../features/clipper/ClipperPage";
import { ClipDialog } from "../features/clipper/ClipDialog";
import { AnalyzeNoteDialog } from "../features/ai/AnalyzeNoteDialog";
import { GenerateNoteDialog } from "../features/ai/GenerateNoteDialog";
import { InlineActionDialog } from "../features/ai/InlineActionDialog";
import { CreateLinkNoteDialog } from "../features/ai/CreateLinkNoteDialog";
import { NoteList } from "../features/notes/NoteList";
import { NotePane } from "../features/notes/NotePane";
import { TagsPage } from "../features/notes/TagsPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { useUiStore } from "./uiStore";
import { CommandPalette } from "./CommandPalette";
import { Sidebar } from "./Sidebar";
import { Splitter } from "../ui/Splitter";
import { useNotesLayout, useViewportTracking } from "./useLayout";

// cytoscape 体积较大，只在切到图谱路由时按需加载，不进首屏主包。
const GraphPage = lazy(() =>
  import("../features/graph/GraphPage").then((module) => ({
    default: module.GraphPage,
  })),
);

export function Shell() {
  const route = useUiStore((state) => state.route);
  const backlinksOpen = useUiStore((state) => state.backlinksOpen);
  useViewportTracking();
  const layout = useNotesLayout();
  const notesRoute = route === "notes";
  // 窗口不够宽时抽屉临时收起：S3 不渲染，保存的抽屉宽度不动。
  const drawerVisible =
    notesRoute && backlinksOpen && !layout.drawerTemporarilyCollapsed;

  // 抽屉「打开但放不下」时提示一次，避免点了反链按钮却看不到任何变化。
  const collapsedNotice = notesRoute && layout.drawerTemporarilyCollapsed;
  const collapsedNoticeRef = useRef(false);
  useEffect(() => {
    if (collapsedNotice && !collapsedNoticeRef.current) {
      useUiStore
        .getState()
        .showToast("窗口较窄，反链面板已临时收起；拉宽窗口后会自动恢复。");
    }
    collapsedNoticeRef.current = collapsedNotice;
  }, [collapsedNotice]);

  return (
    <div className="flex h-full w-full overflow-hidden bg-canvas text-ink">
      <Sidebar />
      <Splitter
        pane="sidebar"
        label="调整侧栏宽度"
        drawerOpen={drawerVisible}
        notesRoute={notesRoute}
      />
      <main className="flex min-w-0 flex-1">
        {notesRoute ? (
          <>
            <NoteList />
            <Splitter
              pane="noteList"
              label="调整笔记列表宽度"
              drawerOpen={drawerVisible}
            />
            <NotePane />
            {drawerVisible ? (
              <Splitter
                pane="backlinks"
                label="调整反链面板宽度"
                growDirection="left"
                drawerOpen
              />
            ) : null}
            <BacklinkDrawer />
          </>
        ) : route === "tags" ? (
          <TagsPage />
        ) : route === "graph" ? (
          <Suspense
            fallback={
              <div className="flex min-w-0 flex-1 items-center justify-center bg-canvas text-[12px] text-muted">
                正在加载图谱…
              </div>
            }
          >
            <GraphPage />
          </Suspense>
        ) : route === "clipper" ? (
          <ClipperPage />
        ) : (
          <SettingsPage />
        )}
      </main>
      <CommandPalette />
      <GenerateNoteDialog />
      <InlineActionDialog />
      <CreateLinkNoteDialog />
      <AnalyzeNoteDialog />
      <ClipDialog />
    </div>
  );
}
