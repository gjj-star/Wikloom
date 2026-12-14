import {
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import ReactMarkdown, {
  defaultUrlTransform,
  type Components,
} from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Flame,
  HelpCircle,
  Info,
  Lightbulb,
  Sparkles,
  XCircle,
} from "lucide-react";
import { copyText, openNoteByTitle } from "../../app/actions";
import { useNotesStore } from "../notes/store";
import { useLinkPreview } from "../links/linkPreviewContext";
import { preprocessWikiLinks } from "../../core/links/wikiLinks";
import { rehypeStyleToObject } from "../../core/markdown/rehypeStyleToObject";
import { cn } from "../../ui/cn";
import { openContextMenu } from "../../ui/ContextMenu";

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

function extractLanguage(node: ReactNode): string | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const language = extractLanguage(child);
      if (language) return language;
    }
    return null;
  }
  if (isValidElement<{ className?: string; children?: ReactNode }>(node)) {
    const match = /language-([\w-]+)/.exec(node.props.className ?? "");
    if (match) return match[1];
    return extractLanguage(node.props.children);
  }
  return null;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (timer.current !== undefined) window.clearTimeout(timer.current);
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      timer.current = window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // 剪贴板不可用时忽略
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="复制代码"
      aria-label="复制代码"
      className="code-copy inline-flex h-7 w-7 items-center justify-center rounded-md border border-line bg-card/90 text-muted opacity-0 transition-opacity hover:text-ink group-hover:opacity-100"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

function CodeBlock({
  code,
  language,
  children,
}: {
  code: string;
  language: string | null;
  children: ReactNode;
}) {
  return (
    <div className="code-block group">
      {language ? <span className="code-lang">{language}</span> : null}
      <pre>{children}</pre>
      <CopyButton text={code} />
    </div>
  );
}

interface CalloutStyle {
  label: string;
  tone: string;
  icon: ReactNode;
}

function calloutMeta(rawType: string): CalloutStyle {
  const key = rawType.toLowerCase();
  switch (key) {
    case "tip":
    case "hint":
      return {
        label: key === "hint" ? "提示与参考答案" : "提示",
        tone: "border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300",
        icon: <Lightbulb size={14} />,
      };
    case "warning":
    case "caution":
      return {
        label: "注意",
        tone: "border-amber-500/40 bg-amber-500/8 text-amber-700 dark:text-amber-300",
        icon: <AlertTriangle size={14} />,
      };
    case "danger":
    case "error":
      return {
        label: "警示",
        tone: "border-red-500/35 bg-red-500/8 text-red-700 dark:text-red-300",
        icon: <Flame size={14} />,
      };
    case "question":
    case "faq":
      return {
        label: "思考追问",
        tone: "border-indigo-500/35 bg-indigo-500/8 text-indigo-700 dark:text-indigo-300",
        icon: <HelpCircle size={14} />,
      };
    case "success":
    case "check":
      return {
        label: "结论",
        tone: "border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300",
        icon: <CheckCircle2 size={14} />,
      };
    case "failure":
    case "fail":
      return {
        label: "反例",
        tone: "border-red-500/35 bg-red-500/8 text-red-700 dark:text-red-300",
        icon: <XCircle size={14} />,
      };
    case "example":
      return {
        label: "示例",
        tone: "border-sky-500/35 bg-sky-500/8 text-sky-700 dark:text-sky-300",
        icon: <Sparkles size={14} />,
      };
    case "abstract":
    case "summary":
    case "tldr":
      return {
        label: "核心抽象",
        tone: "border-violet-500/35 bg-violet-500/8 text-violet-700 dark:text-violet-300",
        icon: <BookOpen size={14} />,
      };
    default:
      return {
        label: "要点",
        tone: "border-accent/35 bg-accent-soft/75 text-accent",
        icon: <Info size={14} />,
      };
  }
}

const CALLOUT_HEADER = /^\[!([a-zA-Z0-9_-]+)\]([+-])?(?:[ \t]+([^\n]*))?(?:\n([\s\S]*))?$/;

/** 识别 Obsidian Callout（> [!info] / > [!hint]- 折叠答案），还原成原生卡片或折叠块。 */
function renderCalloutBlockquote(children: ReactNode): ReactNode | null {
  const nodes = (Array.isArray(children) ? children : [children]).filter(
    (item) => !(typeof item === "string" && item.trim() === ""),
  );
  if (nodes.length === 0) return null;
  const first = nodes[0];
  if (!isValidElement<{ children?: ReactNode }>(first) || first.type !== "p") {
    return null;
  }

  const pChildren = Array.isArray(first.props.children)
    ? [...first.props.children]
    : [first.props.children];
  if (typeof pChildren[0] !== "string") return null;

  const match = CALLOUT_HEADER.exec(pChildren[0].trimStart());
  if (!match) return null;

  const [, rawType, foldSign, rawTitle, restInFirstText] = match;
  const meta = calloutMeta(rawType);

  // 如果标题后同一段里还有行内节点（如 `**粗体**` 或 `[[双链]]`），按首个换行拆分标题与正文。
  let titleText = (rawTitle ?? "").trim();
  const bodyInline: ReactNode[] = [];

  if (restInFirstText !== undefined) {
    if (restInFirstText) bodyInline.push(restInFirstText);
    bodyInline.push(...pChildren.slice(1));
  } else if (pChildren.length > 1) {
    // 像 `> [!info] 标题` 后紧接 `<br>` 或换行文本时的剩余行内内容
    const rest = pChildren.slice(1);
    const firstRest = rest[0];
    if (typeof firstRest === "string" && firstRest.includes("\n")) {
      const nl = firstRest.indexOf("\n");
      titleText = `${titleText}${firstRest.slice(0, nl)}`.trim();
      const after = firstRest.slice(nl + 1);
      if (after) bodyInline.push(after);
      bodyInline.push(...rest.slice(1));
    } else {
      bodyInline.push(...rest);
    }
  }

  const displayTitle = titleText || meta.label;
  const bodyNodes: ReactNode[] = [];
  if (bodyInline.length > 0) {
    bodyNodes.push(<p key="callout-first-body">{bodyInline}</p>);
  }
  bodyNodes.push(...nodes.slice(1));

  if (foldSign === "-" || foldSign === "+") {
    return (
      <details
        open={foldSign === "+"}
        className={cn(
          "callout-box group/callout my-4 rounded-xl border px-4 py-3 text-ink",
          meta.tone,
        )}
      >
        <summary className="flex cursor-pointer list-none items-center gap-2 text-[13px] font-semibold select-none">
          <ChevronRight
            size={14}
            className="shrink-0 transition-transform group-open/callout:rotate-90"
          />
          <span className="shrink-0">{meta.icon}</span>
          <span>{displayTitle}</span>
        </summary>
        {bodyNodes.length > 0 ? (
          <div className="mt-2.5 border-t border-current/15 pt-2.5 text-ink [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
            {bodyNodes}
          </div>
        ) : null}
      </details>
    );
  }

  return (
    <div
      className={cn(
        "callout-box my-4 rounded-xl border border-l-[3px] px-4 py-3",
        meta.tone,
      )}
    >
      <div className="flex items-center gap-2 text-[13px] font-semibold">
        <span className="shrink-0">{meta.icon}</span>
        <span>{displayTitle}</span>
      </div>
      {bodyNodes.length > 0 ? (
        <div className="mt-1.5 text-ink [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
          {bodyNodes}
        </div>
      ) : null}
    </div>
  );
}

interface MarkdownViewProps {
  content: string;
  className?: string;
}

export function MarkdownView({ content, className }: MarkdownViewProps) {
  const notes = useNotesStore((state) => state.notes);
  const linkPreview = useLinkPreview();
  const titles = useMemo(
    () => new Set(notes.map((note) => note.title)),
    [notes],
  );
  const prepared = useMemo(() => preprocessWikiLinks(content), [content]);

  const components = useMemo<Components>(
    () => ({
      a({ href, children }) {
        if (href?.startsWith("wikilink:")) {
          const target = decodeURIComponent(href.slice("wikilink:".length));
          const exists = titles.has(target);
          return (
            <button
              type="button"
              className={cn("wiki-link", !exists && "is-missing")}
              title={
                exists
                  ? `打开「${target}」`
                  : `未找到「${target}」，可能还没建这条笔记`
              }
              onClick={() => {
                linkPreview?.closePreview();
                if (exists) openNoteByTitle(target);
              }}
              onMouseEnter={
                linkPreview
                  ? (event) => linkPreview.showPreview(target, event.currentTarget)
                  : undefined
              }
              onMouseLeave={linkPreview?.hidePreview}
              onContextMenu={(event) => {
                openContextMenu(event, [
                  {
                    label: "打开链接",
                    icon: <FileText size={13} />,
                    disabled: !exists,
                    onSelect: () => {
                      if (exists) openNoteByTitle(target);
                    },
                  },
                  {
                    label: "复制链接",
                    icon: <Copy size={13} />,
                    onSelect: () => void copyText(`[[${target}]]`, "已复制链接"),
                  },
                ]);
              }}
            >
              {children}
            </button>
          );
        }

        const link = href ?? "";
        return (
          <a
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            onContextMenu={(event) => {
              openContextMenu(event, [
                {
                  label: "打开链接",
                  icon: <ExternalLink size={13} />,
                  disabled: !link,
                  onSelect: () => {
                    if (link) {
                      window.open(link, "_blank", "noopener,noreferrer");
                    }
                  },
                },
                {
                  label: "复制链接",
                  icon: <Copy size={13} />,
                  disabled: !link,
                  onSelect: () => void copyText(link, "已复制链接"),
                },
              ]);
            }}
          >
            {children}
          </a>
        );
      },
      pre({ children }) {
        return (
          <CodeBlock
            code={extractText(children)}
            language={extractLanguage(children)}
          >
            {children}
          </CodeBlock>
        );
      },
      blockquote({ children }) {
        return renderCalloutBlockquote(children) ?? <blockquote>{children}</blockquote>;
      },
      table({ children }) {
        return (
          <div className="table-wrap">
            <table>{children}</table>
          </div>
        );
      },
    }),
    [titles, linkPreview],
  );

  return (
    <div className={cn("prose-wikloom", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeStyleToObject]}
        urlTransform={(url) =>
          url.startsWith("wikilink:") ? url : defaultUrlTransform(url)
        }
        components={components}
      >
        {prepared}
      </ReactMarkdown>
    </div>
  );
}
