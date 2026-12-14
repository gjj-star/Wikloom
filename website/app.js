(() => {
  const root = document.documentElement;
  const isDark = () => root.classList.contains("dark");

  /* ========================================================================
     1. 浅/深色主题切换（同步更新阅读与图谱截图）
     ======================================================================== */
  const themeToggle = document.getElementById("themeToggle");
  let activeStageKey = "reading";

  function applyTheme(dark, persist = true) {
    root.classList.toggle("dark", dark);
    if (persist) {
      try {
        localStorage.setItem("wikloom-site-theme", dark ? "dark" : "light");
      } catch (_) {}
    }
    renderStage(activeStageKey);
  }

  themeToggle?.addEventListener("click", () => applyTheme(!isDark()));
  document.querySelectorAll("[data-theme-switch]").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(!isDark()));
  });

  /* ========================================================================
     2. 移动端导航抽屉
     ======================================================================== */
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");

  function setMobileDrawer(open) {
    if (!mobileDrawer || !mobileMenuBtn) return;
    mobileDrawer.hidden = !open;
    mobileMenuBtn.setAttribute("aria-expanded", String(open));
  }

  mobileMenuBtn?.addEventListener("click", () => {
    setMobileDrawer(Boolean(mobileDrawer?.hidden));
  });

  mobileDrawer?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMobileDrawer(false));
  });

  /* ========================================================================
     3. 顶部进度条、章节高亮、滚动显现、返回顶部
     ======================================================================== */
  const progressBar = document.getElementById("progressBar");
  const backToTop = document.getElementById("backToTop");
  const navLinks = [...document.querySelectorAll("[data-nav-link]")];
  const railLinks = [...document.querySelectorAll("[data-rail]")];
  const sections = [...document.querySelectorAll("[data-section]")];

  function updateScrollState() {
    const scrollTop = window.scrollY;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    if (progressBar) {
      progressBar.style.width = `${Math.min(100, (scrollTop / maxScroll) * 100)}%`;
    }
    if (backToTop) {
      backToTop.hidden = scrollTop < 480;
    }

    let current = "top";
    for (const section of sections) {
      const top = section.getBoundingClientRect().top;
      if (top <= 160) {
        current = section.getAttribute("data-section") || current;
      }
    }
    navLinks.forEach((el) => {
      el.classList.toggle("is-active", el.getAttribute("data-nav-link") === current);
    });
    railLinks.forEach((el) => {
      el.classList.toggle("is-active", el.getAttribute("data-rail") === current);
    });
  }

  window.addEventListener("scroll", updateScrollState, { passive: true });
  updateScrollState();

  backToTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const revealTargets = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );
    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  }

  /* ========================================================================
     4. Hero 交互式桌面产品画框
     ======================================================================== */
  const STAGE_DATA = {
    reading: {
      title: "Wikloom — 编辑器与阅读态 · 阅读排版与反链抽屉",
      kbd: "<kbd>Ctrl</kbd> <kbd>E</kbd> 切换编辑",
      lightSrc: "./assets/screen-reading-light.webp",
      darkSrc: "./assets/screen-reading-dark.webp",
      alt: "Wikloom 桌面端阅读态与右侧反向链接抽屉界面",
      caption:
        "默认阅读态专注排版与跳转，右侧反链抽屉同时聚合显式「引用」与正文「提及」，三栏宽度均可自由拖宽并自动记忆。",
    },
    link: {
      title: "Wikloom — 创建双链笔记 · AI 预览与原子落盘",
      kbd: "右键选词 → 建链笔记",
      lightSrc: "./assets/screen-link-preview.webp",
      darkSrc: "./assets/screen-link-preview.webp",
      alt: "Wikloom 选词建链对话框预览 Claude Code 生成的调用栈笔记",
      caption:
        "选中正文词句即可调用 24 套学习模式生成笔记，落盘前先预览标题、标签与正文开头，确认后自动替换为 [[双链]]。",
    },
    editing: {
      title: "Wikloom — CodeMirror 6 编辑态 · 实时高亮与自动保存",
      kbd: "<kbd>Ctrl</kbd> <kbd>S</kbd> 原子保存",
      lightSrc: "./assets/screen-editing-light.webp",
      darkSrc: "./assets/screen-editing-light.webp",
      alt: "Wikloom CodeMirror 6 Markdown 编辑态界面",
      caption:
        "基于 CodeMirror 6 的源码编辑态，支持 Markdown 高亮、800ms 自动保存、事务级撤销与窄宽顶栏自适应。",
    },
    graph: {
      title: "Wikloom — 全库关系图 · 邻居高亮与增量摆位",
      kbd: "悬浮高亮 · 点击打开",
      lightSrc: "./assets/screen-graph-light.webp",
      darkSrc: "./assets/screen-graph-dark.webp",
      alt: "Wikloom 全库关系图页面展示笔记节点与双向链接脉络",
      caption:
        "独立全宽路由与按需懒加载，直接从内存索引推导节点与有向边；悬停高亮直接邻居，新增节点按邻居位置增量摆位不漂移。",
    },
    clipper: {
      title: "Wikloom — 应用内网页剪藏 · 正文抽取与编码识别",
      kbd: "Rust 安全抓取",
      lightSrc: "./assets/screen-clipper.webp",
      darkSrc: "./assets/screen-clipper.webp",
      alt: "Wikloom 应用内网页剪藏抽取正文预览界面",
      caption:
        "贴入文章链接即可由 Rust 后端完成安全抓取（防 SSRF / 自动解码 GBK），Defuddle 抽正文并预览后写入本地知识库。",
    },
  };

  const stageImg = document.getElementById("stageImg");
  const stageWindowTitle = document.getElementById("stageWindowTitle");
  const stageWindowKbd = document.getElementById("stageWindowKbd");
  const stageCaption = document.getElementById("stageCaption");
  const stageTabs = [...document.querySelectorAll("[data-stage-tab]")];

  function renderStage(key) {
    const item = STAGE_DATA[key];
    if (!item || !stageImg) return;
    activeStageKey = key;
    const src = isDark() ? item.darkSrc : item.lightSrc;
    stageImg.src = src;
    stageImg.alt = item.alt;
    if (stageWindowTitle) stageWindowTitle.textContent = item.title;
    if (stageWindowKbd) stageWindowKbd.innerHTML = item.kbd;
    if (stageCaption) stageCaption.textContent = item.caption;
    stageTabs.forEach((tab) => {
      const selected = tab.getAttribute("data-stage-tab") === key;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
    });
  }

  stageTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.getAttribute("data-stage-tab");
      if (key) renderStage(key);
    });
  });

  renderStage("reading");

  /* ========================================================================
     5. 交互式「选词 → 建链 → 反链」体验台
     ======================================================================== */
  const TERMS = {
    callstack: {
      title: "调用栈",
      file: "调用栈.md",
      tags: ["AI", "建链", "CS"],
      modes: {
        feynman:
          "想象你面前有一摞便利贴：函数 a 调用 b、b 再调用 c，每进一层就在最上面贴一张纸记下「回来该接着哪一行」。等 c 算完，揭掉最上面那张纸，刚好回到 b。",
        card:
          "核心定义：运行时维护的后进先出（LIFO）栈结构，用来保存活跃函数调用的返回地址、局部变量与参数。\n关键风险：递归层数过深且缺少退出条件时，会耗尽栈空间触发 Stack Overflow。",
        socratic:
          "1. 如果没有调用栈，函数执行完 return 时怎样知道该回到哪一个调用点？\n2. 为什么局部变量的生命周期天然适合「后进先出」而不是队列？",
      },
    },
    basecase: {
      title: "基准情形",
      file: "基准情形.md",
      tags: ["AI", "建链", "算法"],
      modes: {
        feynman:
          "基准情形就是递归的「出口」——问题小到不用再拆，一眼就能直接报答案的情况。没有出口的递归就像两面相对的镜子，永远停不下来。",
        card:
          "核心定义：递归算法中不再继续自我调用、直接返回结果的终止分支。\n检查清单：每次递归调用都必须严格朝着基准情形缩小问题规模。",
        socratic:
          "1. 阶乘 n! 中如果只写 n === 1 作为出口，传入 n = 0 会发生什么？\n2. 一个树形遍历函数可以同时存在多个基准情形吗？",
      },
    },
    tailrec: {
      title: "尾递归优化",
      file: "尾递归优化.md",
      tags: ["AI", "建链", "编译原理"],
      modes: {
        feynman:
          "如果函数在最后一步直接把「下一次调用的结果」原封不动交回去、不再做任何额外运算，编译器就能把旧便利贴直接擦掉重写，空间从 O(n) 降成 O(1)。",
        card:
          "核心定义：当递归调用处于尾位置（Tail Position）时，编译器复用当前栈帧将其改写为等价循环的优化技术。\n前提：返回前不能再做加法、拼接等挂起运算。",
        socratic:
          "1. return n * fact(n - 1) 为什么不算尾递归？\n2. 引入累加器参数 acc 后，原本保存在栈上的信息被挪到了哪里？",
      },
    },
  };

  let selectedTerm = "callstack";
  let selectedMode = "feynman";
  const linkedTerms = new Set();
  let lastLinkedTerm = null;

  const demoFilePath = document.getElementById("demoFilePath");
  const demoFrontmatter = document.getElementById("demoFrontmatter");
  const demoPreviewContent = document.getElementById("demoPreviewContent");
  const demoCommitBtn = document.getElementById("demoCommitBtn");
  const demoResetBtn = document.getElementById("demoResetBtn");
  const demoUndoBtn = document.getElementById("demoUndoBtn");
  const demoStatus = document.getElementById("demoStatus");
  const demoBacklinkCount = document.getElementById("demoBacklinkCount");
  const demoPopover = document.getElementById("demoPopover");
  const demoPopoverTitle = document.getElementById("demoPopoverTitle");
  const demoPopoverTags = document.getElementById("demoPopoverTags");
  const demoPopoverExcerpt = document.getElementById("demoPopoverExcerpt");
  const modeButtons = [...document.querySelectorAll("[data-mode]")];

  function renderDemoDialog() {
    const info = TERMS[selectedTerm];
    if (!info) return;
    const isLinked = linkedTerms.has(selectedTerm);
    if (demoFilePath) demoFilePath.textContent = info.file;
    if (demoFrontmatter) {
      demoFrontmatter.textContent = [
        "---",
        `title: ${info.title}`,
        `tags: [${info.tags.join(", ")}]`,
        "source_note: 理解递归",
        "---",
      ].join("\n");
    }
    if (demoPreviewContent) {
      demoPreviewContent.textContent = info.modes[selectedMode];
    }
    if (demoCommitBtn) {
      demoCommitBtn.textContent = isLinked
        ? `已写入 [[${info.title}]]（换个词继续试）`
        : `创建并插入 [[${info.title}]]`;
      demoCommitBtn.disabled = isLinked;
    }
    if (demoBacklinkCount) {
      demoBacklinkCount.textContent = `反链引用 · ${1 + linkedTerms.size}`;
    }
    if (demoUndoBtn) {
      demoUndoBtn.hidden = !lastLinkedTerm;
    }

    document.querySelectorAll(".demo-term-slot").forEach((slot) => {
      const key = slot.getAttribute("data-term");
      if (!key || !TERMS[key]) return;
      const item = TERMS[key];
      if (linkedTerms.has(key)) {
        slot.innerHTML = `<button type="button" class="demo-linked" data-preview-link="${key}">[[${item.title}]]</button>`;
      } else {
        const activeClass = key === selectedTerm ? " is-selected" : "";
        slot.innerHTML = `<button type="button" class="demo-phrase${activeClass}" data-pick="${key}">${item.title}</button>`;
      }
    });

    bindDemoSlotEvents();
  }

  function showDemoPopover(key) {
    const info = TERMS[key];
    if (!info || !demoPopover) return;
    if (demoPopoverTitle) demoPopoverTitle.textContent = info.title;
    if (demoPopoverTags) {
      demoPopoverTags.textContent = info.tags.map((t) => `#${t}`).join(" ");
    }
    if (demoPopoverExcerpt) {
      demoPopoverExcerpt.textContent = info.modes[selectedMode];
    }
    demoPopover.hidden = false;
  }

  function bindDemoSlotEvents() {
    document.querySelectorAll("[data-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-pick");
        if (!key) return;
        selectedTerm = key;
        if (demoPopover) demoPopover.hidden = true;
        if (demoStatus) {
          demoStatus.textContent = `已选中「${TERMS[key].title}」——确认右侧预览后可一键建链。`;
        }
        renderDemoDialog();
      });
    });

    document.querySelectorAll("[data-preview-link]").forEach((btn) => {
      const key = btn.getAttribute("data-preview-link");
      if (!key) return;
      btn.addEventListener("mouseenter", () => showDemoPopover(key));
      btn.addEventListener("click", () => showDemoPopover(key));
    });
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-mode");
      if (!mode) return;
      selectedMode = mode;
      modeButtons.forEach((el) => {
        const active = el.getAttribute("data-mode") === mode;
        el.classList.toggle("is-active", active);
        el.setAttribute("aria-checked", String(active));
      });
      renderDemoDialog();
    });
  });

  demoCommitBtn?.addEventListener("click", () => {
    const info = TERMS[selectedTerm];
    if (!info || linkedTerms.has(selectedTerm)) return;
    linkedTerms.add(selectedTerm);
    lastLinkedTerm = selectedTerm;
    if (demoStatus) {
      demoStatus.textContent = `已原子写入「${info.file}」并原位插入 [[${info.title}]]——悬停蓝链可看预览卡片。`;
    }
    showDemoPopover(selectedTerm);
    // 自动选中下一个未建链词条方便连续体验
    const nextUnlinked = Object.keys(TERMS).find((k) => !linkedTerms.has(k));
    if (nextUnlinked) selectedTerm = nextUnlinked;
    renderDemoDialog();
  });

  demoUndoBtn?.addEventListener("click", () => {
    if (!lastLinkedTerm) return;
    const undone = lastLinkedTerm;
    linkedTerms.delete(undone);
    selectedTerm = undone;
    lastLinkedTerm = [...linkedTerms].at(-1) || null;
    if (demoPopover) demoPopover.hidden = true;
    if (demoStatus) {
      demoStatus.textContent = `已撤销「[[${TERMS[undone].title}]]」的链接替换；已创建的「${TERMS[undone].file}」文件保留在本地磁盘。`;
    }
    renderDemoDialog();
  });

  demoResetBtn?.addEventListener("click", () => {
    linkedTerms.clear();
    lastLinkedTerm = null;
    selectedTerm = "callstack";
    selectedMode = "feynman";
    modeButtons.forEach((el) => {
      const active = el.getAttribute("data-mode") === "feynman";
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-checked", String(active));
    });
    if (demoPopover) demoPopover.hidden = true;
    if (demoStatus) {
      demoStatus.textContent = "已重置演示——点击正文里任意高亮词条开始体验。";
    }
    renderDemoDialog();
  });

  renderDemoDialog();

  /* ========================================================================
     6. 交互式三栏可调宽迷你沙盒
     ======================================================================== */
  const miniShell = document.getElementById("miniShell");
  const miniSidebar = document.getElementById("miniSidebar");
  const miniList = document.getElementById("miniList");
  const miniDrawer = document.getElementById("miniDrawer");
  const miniSidebarVal = document.getElementById("miniSidebarVal");
  const miniListVal = document.getElementById("miniListVal");
  const miniMainVal = document.getElementById("miniMainVal");
  const miniDrawerVal = document.getElementById("miniDrawerVal");
  const sandboxNote = document.getElementById("sandboxNote");
  const presetBtns = [...document.querySelectorAll("[data-sim-width]")];

  const savedSim = { sidebar: 220, noteList: 320, backlinks: 340 };
  let simViewport = 1440;

  function computeSimLayout() {
    const sidebar = Math.min(320, Math.max(180, savedSim.sidebar));
    let noteList = Math.min(560, Math.max(240, savedSim.noteList));
    let backlinks = savedSim.backlinks;
    let collapsed = false;
    let compressed = false;

    const availWithDrawer = simViewport - 18;
    if (sidebar + noteList + backlinks + 360 > availWithDrawer) {
      backlinks = 0;
      collapsed = true;
    }
    const avail = simViewport - (collapsed ? 12 : 18);
    if (sidebar + noteList + backlinks + 360 > avail) {
      const allowed = avail - sidebar - backlinks - 360;
      noteList = Math.max(180, Math.min(noteList, allowed));
      compressed = true;
    }
    const main = Math.max(360, avail - sidebar - noteList - backlinks);
    return { sidebar, noteList, backlinks, main, collapsed, compressed };
  }

  function renderMiniSandbox() {
    if (!miniSidebar || !miniList || !miniDrawer) return;
    const eff = computeSimLayout();
    const total = eff.sidebar + eff.noteList + eff.main + eff.backlinks;
    miniSidebar.style.width = `${(eff.sidebar / total) * 100}%`;
    miniList.style.width = `${(eff.noteList / total) * 100}%`;
    miniDrawer.style.width = `${(eff.backlinks / total) * 100}%`;
    miniDrawer.classList.toggle("is-collapsed", eff.collapsed);

    if (miniSidebarVal) miniSidebarVal.textContent = `${Math.round(eff.sidebar)}px`;
    if (miniListVal) {
      miniListVal.textContent = eff.compressed
        ? `${Math.round(eff.noteList)}px (保存 ${savedSim.noteList})`
        : `${Math.round(eff.noteList)}px`;
    }
    if (miniMainVal) miniMainVal.textContent = `${Math.round(eff.main)}px`;
    if (miniDrawerVal) {
      miniDrawerVal.textContent = eff.collapsed
        ? "已临时收起"
        : `${Math.round(eff.backlinks)}px`;
    }

    if (sandboxNote) {
      if (eff.compressed) {
        sandboxNote.textContent = `${simViewport}px 窄窗：反链抽屉先临时收起，笔记列表再临时压至 ${Math.round(eff.noteList)}px（不覆盖保存值 ${savedSim.noteList}px），正文区稳守 ${Math.round(eff.main)}px。`;
      } else if (eff.collapsed) {
        sandboxNote.textContent = `${simViewport}px 桌面最小窗宽：反链抽屉自动临时收起（拉宽即按 ${savedSim.backlinks}px 恢复），正文区保留 ${Math.round(eff.main)}px 舒适宽度。`;
      } else {
        sandboxNote.textContent = `${simViewport}px 宽屏：三栏与反链抽屉全部舒展显示；拖动两条分隔线或切换预设宽度试试，双击分隔线复位。`;
      }
    }
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      simViewport = Number(btn.getAttribute("data-sim-width")) || 1440;
      presetBtns.forEach((b) =>
        b.classList.toggle("is-active", b === btn),
      );
      renderMiniSandbox();
    });
  });

  function bindMiniSplitter(el, pane) {
    if (!el || !miniShell) return;
    let dragging = null;

    el.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      el.setPointerCapture(event.pointerId);
      miniShell.classList.add("is-dragging");
      dragging = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startVal: savedSim[pane],
        shellWidth: Math.max(240, miniShell.getBoundingClientRect().width),
      };
    });

    el.addEventListener("pointermove", (event) => {
      if (!dragging || dragging.pointerId !== event.pointerId) return;
      const ratio = simViewport / dragging.shellWidth;
      const delta = (event.clientX - dragging.startX) * ratio;
      const min = pane === "sidebar" ? 180 : 240;
      const max = pane === "sidebar" ? 320 : 520;
      savedSim[pane] = Math.round(Math.min(max, Math.max(min, dragging.startVal + delta)));
      renderMiniSandbox();
    });

    const end = (event) => {
      if (!dragging || dragging.pointerId !== event.pointerId) return;
      dragging = null;
      miniShell.classList.remove("is-dragging");
      if (el.hasPointerCapture(event.pointerId)) {
        el.releasePointerCapture(event.pointerId);
      }
    };

    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("dblclick", () => {
      savedSim[pane] = pane === "sidebar" ? 220 : 320;
      renderMiniSandbox();
    });
  }

  bindMiniSplitter(document.getElementById("miniSplitter1"), "sidebar");
  bindMiniSplitter(document.getElementById("miniSplitter2"), "noteList");
  renderMiniSandbox();

  /* ========================================================================
     7. 交互式全库关系图 SVG
     ======================================================================== */
  const GRAPH_NODES = [
    { id: "welcome", title: "欢迎使用 Wikloom", x: 320, y: 185, r: 12, tags: "#入门 #M1", desc: "知识库入口笔记，链接到双向链接、阅读/编辑双态与结构约定。" },
    { id: "backlinks", title: "双向链接与反链", x: 472, y: 112, r: 10, tags: "#链接 #概念", desc: "解释显式 [[引用]] 与正文自然「提及」的区别，演示反链回溯。" },
    { id: "editor", title: "编辑器与阅读态", x: 182, y: 122, r: 10, tags: "#编辑器 #M1", desc: "默认阅读态排版优先，Ctrl+E 切换 CodeMirror 6 源码编辑态。" },
    { id: "zettel", title: "卡片盒笔记法", x: 478, y: 274, r: 9, tags: "#方法 #写作", desc: "用原子化笔记与双向链接把零散阅读沉淀为可复用的知识网络。" },
    { id: "clipper", title: "网页剪藏设计笔记", x: 136, y: 288, r: 9, tags: "#剪藏 #M4", desc: "记录 M4 应用内 URL 抓取、编码自动识别与安全边界设计。" },
    { id: "theme", title: "主题与排版", x: 112, y: 204, r: 8, tags: "#设计 #排版", desc: "暖纸 + 钴蓝浅色与低对比暖黑深色，正文控制在 60–75 字符行宽。" },
    { id: "markdown", title: "Markdown 速查", x: 264, y: 66, r: 8, tags: "#Markdown #参考", desc: "覆盖 GFM 表格、任务列表、代码块与 KaTeX 行内/块级公式。" },
    { id: "roadmap", title: "路线图 2026", x: 332, y: 318, r: 9, tags: "#计划", desc: "记录 M1 到 M4、全库关系图与三栏可调宽的演进节奏。" },
    { id: "structure", title: "知识库结构约定", x: 544, y: 196, r: 8, tags: "#规范", desc: "约定目录结构、frontmatter 元数据与本地原件保存原则。" },
  ];

  const GRAPH_EDGES = [
    { source: "welcome", target: "backlinks", count: 2 },
    { source: "welcome", target: "editor", count: 2 },
    { source: "welcome", target: "roadmap", count: 1 },
    { source: "welcome", target: "zettel", count: 1 },
    { source: "editor", target: "theme", count: 1 },
    { source: "editor", target: "markdown", count: 2 },
    { source: "markdown", target: "theme", count: 1 },
    { source: "backlinks", target: "zettel", count: 2 },
    { source: "backlinks", target: "structure", count: 1 },
    { source: "zettel", target: "structure", count: 1 },
    { source: "roadmap", target: "clipper", count: 2 },
    { source: "roadmap", target: "editor", count: 1 },
    { source: "clipper", target: "theme", count: 1 },
  ];

  const svg = document.getElementById("miniGraphSvg");
  const graphTooltip = document.getElementById("graphTooltip");
  const inspectorTitle = document.getElementById("inspectorTitle");
  const inspectorMeta = document.getElementById("inspectorMeta");
  const inspectorDesc = document.getElementById("inspectorDesc");

  if (svg) {
    const NS = "http://www.w3.org/2000/svg";
    const byId = new Map(GRAPH_NODES.map((n) => [n.id, n]));
    const neighbors = new Map(GRAPH_NODES.map((n) => [n.id, new Set()]));
    GRAPH_EDGES.forEach((e) => {
      neighbors.get(e.source)?.add(e.target);
      neighbors.get(e.target)?.add(e.source);
    });

    const edgeEls = [];
    const nodeEls = new Map();

    GRAPH_EDGES.forEach((edge) => {
      const s = byId.get(edge.source);
      const t = byId.get(edge.target);
      if (!s || !t) return;
      const line = document.createElementNS(NS, "line");
      line.setAttribute("x1", String(s.x));
      line.setAttribute("y1", String(s.y));
      line.setAttribute("x2", String(t.x));
      line.setAttribute("y2", String(t.y));
      line.classList.add("g-edge");
      line.addEventListener("mouseenter", () => {
        if (graphTooltip) {
          graphTooltip.textContent = `${s.title} → ${t.title} · ${edge.count} 条链接`;
          graphTooltip.hidden = false;
        }
      });
      line.addEventListener("mouseleave", () => {
        if (graphTooltip) graphTooltip.hidden = true;
      });
      svg.appendChild(line);
      edgeEls.push({ edge, el: line });
    });

    let lockedId = "welcome";

    function focusNode(id) {
      const node = byId.get(id);
      if (!node) return;
      const related = neighbors.get(id) || new Set();

      nodeEls.forEach((g, nodeId) => {
        const isTarget = nodeId === id;
        const isNeighbor = related.has(nodeId);
        g.classList.toggle("is-active", isTarget);
        g.classList.toggle("is-dim", !isTarget && !isNeighbor);
      });

      edgeEls.forEach(({ edge, el }) => {
        const hit = edge.source === id || edge.target === id;
        el.classList.toggle("is-highlight", hit);
        el.classList.toggle("is-dim", !hit);
      });

      if (inspectorTitle) inspectorTitle.textContent = node.title;
      if (inspectorMeta) {
        inspectorMeta.textContent = `${related.size} 个直连邻居 · ${node.tags}`;
      }
      if (inspectorDesc) inspectorDesc.textContent = node.desc;
    }

    GRAPH_NODES.forEach((node) => {
      const g = document.createElementNS(NS, "g");
      g.classList.add("g-node");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", `查看节点：${node.title}`);

      const circle = document.createElementNS(NS, "circle");
      circle.setAttribute("cx", String(node.x));
      circle.setAttribute("cy", String(node.y));
      circle.setAttribute("r", String(node.r));

      const label = document.createElementNS(NS, "text");
      label.setAttribute("x", String(node.x));
      label.setAttribute("y", String(node.y + node.r + 16));
      label.textContent = node.title;

      g.appendChild(circle);
      g.appendChild(label);
      g.addEventListener("mouseenter", () => focusNode(node.id));
      g.addEventListener("focus", () => focusNode(node.id));
      g.addEventListener("click", () => {
        lockedId = node.id;
        focusNode(node.id);
      });
      svg.appendChild(g);
      nodeEls.set(node.id, g);
    });

    svg.addEventListener("mouseleave", () => focusNode(lockedId));
    focusNode(lockedId);
  }

  /* ========================================================================
     8. 一键复制终端命令
     ======================================================================== */
  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-copy-target");
      const target = id ? document.getElementById(id) : null;
      const text = target?.textContent?.trim();
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const old = btn.textContent;
        btn.textContent = "已复制 ✓";
        btn.classList.add("is-copied");
        setTimeout(() => {
          btn.textContent = old;
          btn.classList.remove("is-copied");
        }, 1800);
      } catch (_) {}
    });
  });

  /* ========================================================================
     9. 截图高清灯箱
     ======================================================================== */
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");
  const stageZoomBtn = document.getElementById("stageZoomBtn");

  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    if (lightboxCaption) lightboxCaption.textContent = alt || "";
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxClose?.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  stageZoomBtn?.addEventListener("click", () => {
    if (stageImg) openLightbox(stageImg.src, stageImg.alt);
  });

  document.querySelectorAll("[data-zoom-src]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-zoom-src");
      const alt = btn.getAttribute("data-zoom-alt") || "";
      if (src) openLightbox(src, alt);
    });
  });

  lightboxClose?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox && !lightbox.hidden) {
      closeLightbox();
    }
  });
})();
