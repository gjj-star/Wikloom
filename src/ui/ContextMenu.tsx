import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ChevronRight } from "lucide-react";
import { cn } from "./cn";

export interface ContextMenuItem {
  label: string;
  /** 可选的一句话简短说明，显示在悬停提示或副标题里。 */
  description?: string;
  /** 可选微型标签，例如「替换」「下方」。 */
  badge?: string;
  icon?: ReactNode;
  onSelect?: () => void;
  /** 子菜单项；存在时鼠标悬停或点击展开二级菜单。 */
  children?: ContextMenuItem[];
  disabled?: boolean;
  /** 在这一项前面画一条分隔线。 */
  separatorBefore?: boolean;
}

export interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

type Listener = (state: ContextMenuState | null) => void;

let current: ContextMenuState | null = null;
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) listener(current);
}

interface TriggerEvent {
  clientX: number;
  clientY: number;
  preventDefault: () => void;
  stopPropagation: () => void;
}

/** 右键目标显式调用；不在列表里的位置由 App 的全局 listener 吃掉。 */
export function openContextMenu(
  event: TriggerEvent,
  items: ContextMenuItem[],
): void {
  event.preventDefault();
  event.stopPropagation();
  if (items.length === 0) return;
  current = { x: event.clientX, y: event.clientY, items };
  emit();
}

export function closeContextMenu(): void {
  if (current === null) return;
  current = null;
  emit();
}

function SubMenuPanel({
  items,
  anchorRect,
  onCloseParent,
}: {
  items: ContextMenuItem[];
  anchorRect: DOMRect;
  onCloseParent: () => void;
}) {
  const subRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0, ready: false });

  useLayoutEffect(() => {
    const el = subRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const margin = 8;
    const gap = 4;

    // 优先贴右侧展开；右侧空间不够时自动翻转到左侧。
    let left = anchorRect.right + gap;
    if (left + rect.width > window.innerWidth - margin) {
      left = Math.max(margin, anchorRect.left - rect.width - gap);
    }

    const maxTop = Math.max(margin, window.innerHeight - rect.height - margin);
    const top = Math.min(Math.max(margin, anchorRect.top - 4), maxTop);

    setPos({ left, top, ready: true });
  }, [anchorRect]);

  return (
    <div
      ref={subRef}
      role="menu"
      aria-label="子菜单"
      onContextMenu={(event) => event.preventDefault()}
      style={{
        left: pos.left,
        top: pos.top,
        visibility: pos.ready ? "visible" : "hidden",
      }}
      className="fixed z-[85] max-h-[calc(100vh-16px)] w-[248px] overflow-y-auto rounded-xl border border-line bg-card p-1 shadow-[var(--c-shadow)] outline-none"
    >
      {items.map((sub, idx) => (
        <div key={`${sub.label}-${idx}`}>
          {sub.separatorBefore ? (
            <div role="separator" className="my-1 h-px bg-line" />
          ) : null}
          <button
            type="button"
            role="menuitem"
            disabled={sub.disabled}
            title={sub.description}
            onClick={() => {
              if (sub.disabled) return;
              onCloseParent();
              sub.onSelect?.();
            }}
            className={cn(
              "flex w-full items-start gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors",
              "text-muted hover:bg-hover hover:text-ink focus:bg-hover focus:text-ink focus:outline-none",
              "disabled:pointer-events-none disabled:opacity-40",
            )}
          >
            {sub.icon ? (
              <span className="mt-0.5 shrink-0 text-accent">{sub.icon}</span>
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-[11.5px] font-medium text-ink">
                  {sub.label}
                </span>
                {sub.badge ? (
                  <span className="ml-auto shrink-0 rounded bg-surface px-1 py-0.5 text-[9px] text-faint">
                    {sub.badge}
                  </span>
                ) : null}
              </span>
              {sub.description ? (
                <span className="mt-0.5 block truncate text-[9.5px] text-faint">
                  {sub.description}
                </span>
              ) : null}
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}

export function ContextMenuHost() {
  const [state, setState] = useState<ContextMenuState | null>(current);
  const menuRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [openSubIndex, setOpenSubIndex] = useState<number | null>(null);
  const [subAnchorRect, setSubAnchorRect] = useState<DOMRect | null>(null);
  const [position, setPosition] = useState({
    left: 0,
    top: 0,
    ready: false,
  });

  useEffect(() => {
    listeners.add(setState);
    setState(current);
    return () => {
      listeners.delete(setState);
    };
  }, []);

  useLayoutEffect(() => {
    setOpenSubIndex(null);
    setSubAnchorRect(null);
    if (!state) {
      setPosition({ left: 0, top: 0, ready: false });
      return;
    }
    const menu = menuRef.current;
    if (!menu) return;

    const rect = menu.getBoundingClientRect();
    const margin = 8;
    const maxLeft = Math.max(margin, window.innerWidth - rect.width - margin);
    const maxTop = Math.max(margin, window.innerHeight - rect.height - margin);
    setPosition({
      left: Math.min(Math.max(margin, state.x), maxLeft),
      top: Math.min(Math.max(margin, state.y), maxTop),
      ready: true,
    });

    const first = menu.querySelector<HTMLButtonElement>(
      '[role="menuitem"]:not(:disabled)',
    );
    first?.focus();
  }, [state]);

  useEffect(() => {
    if (!state) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!hostRef.current?.contains(event.target as Node)) {
        closeContextMenu();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      // 只关菜单；不要顺带把下层反链抽屉/命令面板一起关掉。
      event.stopImmediatePropagation();
      closeContextMenu();
    };
    const dismiss = () => closeContextMenu();
    const onScroll = (event: Event) => {
      // 子菜单内部滚动不要误关整个菜单
      if (hostRef.current?.contains(event.target as Node)) return;
      closeContextMenu();
    };

    window.addEventListener("pointerdown", onPointerDown, true);
    // capture 阶段先关菜单，Esc 不会继续冒泡到 App 的反链抽屉快捷键。
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("blur", dismiss);
    window.addEventListener("resize", dismiss);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("blur", dismiss);
      window.removeEventListener("resize", dismiss);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [state]);

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Tab") {
      closeContextMenu();
      return;
    }
    if (event.key === "ArrowLeft" && openSubIndex !== null) {
      event.preventDefault();
      setOpenSubIndex(null);
      setSubAnchorRect(null);
      return;
    }
    if (
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }

    const buttons = [
      ...(menuRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)',
      ) ?? []),
    ];
    if (buttons.length === 0) return;

    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let next = index;
    if (event.key === "ArrowDown") {
      next = index < 0 ? 0 : (index + 1) % buttons.length;
    } else if (event.key === "ArrowUp") {
      next = index <= 0 ? buttons.length - 1 : index - 1;
    } else if (event.key === "Home") {
      next = 0;
    } else {
      next = buttons.length - 1;
    }

    event.preventDefault();
    buttons[next]?.focus();
  }

  if (!state) return null;

  const activeSubItem =
    openSubIndex !== null ? state.items[openSubIndex] : undefined;

  return createPortal(
    <div ref={hostRef}>
      <div
        ref={menuRef}
        role="menu"
        tabIndex={-1}
        aria-label="右键菜单"
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={handleMenuKeyDown}
        style={{
          left: position.left,
          top: position.top,
          visibility: position.ready ? "visible" : "hidden",
        }}
        className="fixed z-[80] min-w-[208px] max-w-[280px] overflow-hidden rounded-xl border border-line bg-card p-1 shadow-[var(--c-shadow)] outline-none"
      >
        {state.items.map((item, index) => {
          const hasChildren = Boolean(item.children && item.children.length > 0);
          const subOpen = hasChildren && openSubIndex === index;

          return (
            <div key={`${item.label}-${index}`}>
              {item.separatorBefore ? (
                <div role="separator" className="my-1 h-px bg-line" />
              ) : null}
              <button
                type="button"
                role="menuitem"
                aria-haspopup={hasChildren ? "menu" : undefined}
                aria-expanded={hasChildren ? subOpen : undefined}
                disabled={item.disabled}
                title={item.description}
                onMouseEnter={(event) => {
                  if (hasChildren && !item.disabled) {
                    setOpenSubIndex(index);
                    setSubAnchorRect(
                      event.currentTarget.getBoundingClientRect(),
                    );
                  } else {
                    setOpenSubIndex(null);
                    setSubAnchorRect(null);
                  }
                }}
                onClick={(event) => {
                  if (item.disabled) return;
                  if (hasChildren) {
                    if (subOpen) {
                      setOpenSubIndex(null);
                      setSubAnchorRect(null);
                    } else {
                      setOpenSubIndex(index);
                      setSubAnchorRect(
                        event.currentTarget.getBoundingClientRect(),
                      );
                    }
                    return;
                  }
                  closeContextMenu();
                  item.onSelect?.();
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] transition-colors",
                  subOpen
                    ? "bg-hover text-ink"
                    : "text-muted hover:bg-hover hover:text-ink focus:bg-hover focus:text-ink",
                  "focus:outline-none disabled:pointer-events-none disabled:opacity-40",
                )}
              >
                {item.icon ? (
                  <span
                    className={cn(
                      "shrink-0",
                      subOpen ? "text-accent" : "text-faint",
                    )}
                  >
                    {item.icon}
                  </span>
                ) : null}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.badge ? (
                  <span className="shrink-0 rounded bg-surface px-1 py-0.5 text-[9px] text-faint">
                    {item.badge}
                  </span>
                ) : null}
                {hasChildren ? (
                  <ChevronRight size={12} className="shrink-0 text-faint" />
                ) : null}
              </button>
            </div>
          );
        })}
      </div>

      {activeSubItem?.children && subAnchorRect ? (
        <SubMenuPanel
          items={activeSubItem.children}
          anchorRect={subAnchorRect}
          onCloseParent={closeContextMenu}
        />
      ) : null}
    </div>,
    document.body,
  );
}
