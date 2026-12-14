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
     4. Hero 交互式桌面产品画框（真实《RPA 基础》知识库截图）
     ======================================================================== */
  const STAGE_DATA = {
    reading: {
      title: "Wikloom — RPA 基础 · 暖纸阅读与 3 条实时反向链接",
      kbd: "<kbd>Ctrl</kbd> <kbd>E</kbd> 切换编辑",
      lightSrc: "./assets/screen-reading-light.webp",
      darkSrc: "./assets/screen-reading-dark.webp",
      alt: "Wikloom 桌面端界面：RPA 基础三栏暖纸阅读态与右侧 3 条双向反向链接抽屉",
      caption:
        "从一篇真实的《RPA 基础》笔记出发：选中「非侵入式」并补全两条断链后，右侧反链抽屉实时聚合全部引用上下文，浅/深色主题一键同步。",
    },
    modepicker: {
      title: "Wikloom — 创建双链笔记 · 分类图标、搜索与多模式融合",
      kbd: "费曼教学 + 对比分析",
      lightSrc: "./assets/screen-modepicker.webp",
      darkSrc: "./assets/screen-modepicker.webp",
      alt: "Wikloom 创建双链笔记对话框：22 种带分类图标和说明的学习模式，支持多模式融合与补充要求",
      caption:
        "告别孤零零的英文下拉框：22 种模式按理解入门、深度思辨、复习巩固、实战结构配图标说明，可一键开启多模式融合并自动携带原文上下文。",
    },
    submenu: {
      title: "Wikloom — 阅读态右键子菜单 · 9 种 AI 快捷动作直达",
      kbd: "右键选词 → AI 快捷动作 ▸",
      lightSrc: "./assets/screen-submenu.webp",
      darkSrc: "./assets/screen-submenu.webp",
      alt: "Wikloom 阅读态选中「非侵入式」后的右键菜单与 9 项中文图标 AI 快捷动作子菜单",
      caption:
        "阅读态与编辑态选中词句后右键即可直接建链，或悬停展开 9 种带图标、「替换/下方」标识与功能说明的 AI 快捷动作，一键定位直达。",
    },
    inline: {
      title: "Wikloom — AI 快捷改写与增强 · 9 宫格卡片与预览确认",
      kbd: "预览确认 · Ctrl+Z 可撤销",
      lightSrc: "./assets/screen-inline-cards.webp",
      darkSrc: "./assets/screen-inline-cards.webp",
      alt: "Wikloom AI 快捷改写与增强对话框：3×3 中文图标卡片、智能推荐写入方式与补充要求",
      caption:
        "改写类（展开、精简、润色、白话）自动默认「替换选区」，补充类（实例、流程图、摘要、追问、代码）默认「插至下方」，全部先预览再写入。",
    },
    graph: {
      title: "Wikloom — RPA 知识库全库关系图 · 12 条双向关联",
      kbd: "悬浮高亮 · 点击打开",
      lightSrc: "./assets/screen-graph-light.webp",
      darkSrc: "./assets/screen-graph-dark.webp",
      alt: "Wikloom 全库关系图展示《RPA 基础》与 AI 生成的 3 篇衍生笔记构成的知识网络",
      caption:
        "独立全宽图谱自动规避中文长标题重叠，从一篇笔记生长出的《非侵入式》《Agentic RPA 智能体流程自动化》《工作流对接机制》清晰成网。",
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
     5. 交互式「选词 → 建链 → 反链」体验台（真实《RPA 基础》笔记案例）
     ======================================================================== */
  const TERMS = {
    nonintrusive: {
      title: "非侵入式",
      file: "非侵入式.md",
      tags: ["rpa", "ui-automation", "api-integration"],
      modes: {
        blend:
          "【费曼类比】想象隔壁部门的老财务系统既没 API 也不准改代码，你只能搬把椅子坐到屏幕前，用键盘鼠标一笔一笔替他录发票——非侵入式就是雇一个「不进后台的软件数字员工」。\n【与 API 对比】非侵入式上线快、零侵入改造，适合封闭/遗留系统；代价是强依赖页面元素选择器，UI 一改版就容易崩；而 API 集成稳定性高、吞吐大，但需接口授权与研发排期。",
        feynman:
          "一句话定义：不改目标系统源码、不直连数据库、也不要求对方开放接口，只在界面表层模拟人工点击、输入与复制粘贴。\n因为只看得到「界面外壳」，它像戴着白手套操作仪表的助手，能迅速打通没有 API 的老旧系统，但也因此受限于界面布局的稳定性。",
        howto:
          "落地选型三步检查：\n1. 确认目标系统是否提供官方 REST/SOAP 接口或数据库只读视图（有接口优先走 API）；\n2. 若属无源码老旧系统，用影刀 / UiPath 捕获稳定属性（ID/ARIA）替代绝对坐标；\n3. 为关键界面改版预留异常截图告警与人工兜底通道。",
      },
    },
    agentic: {
      title: "Agentic RPA 智能体流程自动化",
      file: "Agentic RPA 智能体流程自动化.md",
      tags: ["ai", "rpa", "agentic-ai", "llm"],
      modes: {
        blend:
          "【核心公式】Agentic RPA = LLM 推理大脑 + 多模态视觉感知 + RPA 执行双手 + 治理护栏。\n【对比传统 RPA】传统规则型 RPA 像按铁轨跑的火车（if-then 固定路径，遇到非结构化合同或弹窗变动就停摆）；Agentic RPA 则像能看懂路标的司机，能理解异构发票语义、自主规划步骤并在界面微调时自我修复。",
        feynman:
          "如果把传统 RPA 比作「蒙眼背口诀抄账单的实习生」（按钮往左移 20 像素就会点空），那 Agentic RPA 就是「睁开眼睛且懂财务规则的助理」：既能直接读懂不同版式的 PDF 发票，又能在遇到意外弹窗时判断该关闭还是转人工审批。",
        howto:
          "混合编排实战步骤：\n1. 把确定性高的系统录入保留给传统 RPA（低延迟、可审计、零幻觉）；\n2. 在非结构化单据解析与异常分类节点接入 LLM / 视觉模型；\n3. 设定置信度阈值与人工复核护栏（Human-in-the-Loop），高风险财务出款一律二次确认。",
      },
    },
    workflow: {
      title: "工作流对接机制",
      file: "工作流对接机制.md",
      tags: ["rpa", "workflow", "webhook", "api"],
      modes: {
        blend:
          "【架构定位】在企业编排体系里，RPA 不应是孤立的桌面脚本，而是通过标准化事件与队列接入的「最后一公里执行节点」。\n【三种对接对比】Webhook 适合审批通过后秒级触发；消息队列（MQ/死信队列）擅长削峰填谷与失败重试；REST API 回调则便于把执行结果与回执单号写回上游 ERP/OA。",
        feynman:
          "把企业工作流想象成医院分诊台：OA 审批系统开好电子单后，不会亲自跑到老系统窗口排队，而是把任务单塞进传送带（消息队列），RPA 机器人取单去窗口办完，再把回执单拍照贴回病历（Webhook 回调），全过程不丢单、不重复扣款。",
        howto:
          "企业级接入 4 步清单：\n1. 契约设计：定义 JSON 任务载荷与唯一幂等键（idempotency_key），防止重试重复入账；\n2. 异步解耦：上游事件投递至 MQ，RPA 调度器按并发槽位消费；\n3. 超时与死信：连续失败 3 次转入死信队列并附截图告警；\n4. 每日对账：按批次比对上游单据与下游落地状态。",
      },
    },
  };

  let selectedTerm = "nonintrusive";
  let selectedMode = "blend";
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
        "source_note: RPA 基础",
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
      demoBacklinkCount.textContent = `反链引用 · ${linkedTerms.size}`;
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
    selectedTerm = "nonintrusive";
    selectedMode = "blend";
    modeButtons.forEach((el) => {
      const active = el.getAttribute("data-mode") === "blend";
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-checked", String(active));
    });
    if (demoPopover) demoPopover.hidden = true;
    if (demoStatus) {
      demoStatus.textContent = "已重置演示——点击《RPA 基础》正文里任意高亮术语开始体验。";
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
     7. 交互式全库关系图 SVG（基于真实《RPA 基础》笔记生长的知识网）
     ======================================================================== */
  const GRAPH_NODES = [
    { id: "rpa", title: "RPA 基础", x: 320, y: 192, r: 12, tags: "#自动化与集成 #种子笔记", desc: "核心入口笔记：定义、核心特征、与 API/脚本/AI 的区别、代表工具与局限；由它衍生出整个 RPA 知识图谱。" },
    { id: "nonintrusive", title: "非侵入式", x: 162, y: 120, r: 10, tags: "#rpa #ui-automation #费曼+对比", desc: "右键选词以「费曼教学 + 对比分析」融合生成：拆解 UI 模拟 vs API 集成的稳定性与改造成本权衡。" },
    { id: "agentic", title: "Agentic RPA", x: 486, y: 112, r: 10, tags: "#ai #agentic-ai #llm", desc: "悬停断链一键 AI 补全：LLM 推理大脑 + 多模态视觉感知 + RPA 执行双手，破解传统 UI 脆弱性。" },
    { id: "workflow", title: "工作流对接机制", x: 488, y: 274, r: 10, tags: "#webhook #api #队列", desc: "以「操作指南」模式生成：说明 RPA 通过 Webhook、消息队列、幂等键与死信队列接入企业编排体系。" },
    { id: "fragility", title: "UI 脆弱性与异常处理", x: 148, y: 282, r: 9, tags: "#生成流程图 #异常兜底", desc: "在《RPA 基础》局限段选中触发「生成流程图」：画出界面改版后的告警、人工兜底与选择器回归闭环。" },
    { id: "api", title: "传统 API 集成", x: 86, y: 198, r: 8, tags: "#接口集成 #对比分析", desc: "与非侵入式 RPA 形成对照：需系统开放接口与排期，但在高并发、数据一致性与长期维护成本上占优。" },
    { id: "tools", title: "影刀与 UiPath 选型", x: 256, y: 66, r: 8, tags: "#代表工具 #企业治理", desc: "横向对比海外（UiPath / AA / Blue Prism）与国内（影刀 / 来也 / 弘玑）的治理、权限与生态能力。" },
    { id: "finance", title: "财务发票自动报销", x: 328, y: 326, r: 9, tags: "#典型场景 #案例研究", desc: "落地案例复盘：无 API 老旧报销系统 + 固定格式发票录入，结合异常人工兜底实现 7×24 批处理。" },
    { id: "review", title: "RPA 复盘与复习题", x: 554, y: 194, r: 8, tags: "#AI复盘 #主动回忆", desc: "顶栏「AI 复盘」自动通读整篇笔记，在末尾生成概念辨析、场景选型与异常排查题并附可折叠参考答案。" },
  ];

  const GRAPH_EDGES = [
    { source: "rpa", target: "nonintrusive", count: 3 },
    { source: "rpa", target: "agentic", count: 3 },
    { source: "rpa", target: "workflow", count: 2 },
    { source: "rpa", target: "fragility", count: 2 },
    { source: "rpa", target: "tools", count: 1 },
    { source: "rpa", target: "finance", count: 1 },
    { source: "nonintrusive", target: "api", count: 2 },
    { source: "nonintrusive", target: "fragility", count: 2 },
    { source: "nonintrusive", target: "agentic", count: 1 },
    { source: "agentic", target: "workflow", count: 2 },
    { source: "agentic", target: "review", count: 1 },
    { source: "workflow", target: "finance", count: 2 },
    { source: "workflow", target: "review", count: 1 },
    { source: "fragility", target: "finance", count: 1 },
    { source: "tools", target: "nonintrusive", count: 1 },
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

    let lockedId = "rpa";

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
