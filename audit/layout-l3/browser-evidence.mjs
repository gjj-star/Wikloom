// 三栏可调宽 L3 浏览器证据：窄窗让位顺序、保存值不变、全宽路由只留侧栏分隔条。
// 覆盖：
// - 1440 宽打开反链：抽屉 340、S3 出现；
// - 缩到 1100：抽屉临时收起（宽度 0、S3 不渲染、有提示），列表仍 320，保存值不变；
// - 缩到 960（2026-11-06 复测窄窗用例）：阅读态正文区 ≥360，编辑态顶栏不溢出、「保存」完整可见，无横向滚动；
// - 缩到 820：列表临时压窄、正文正好 360，编辑态「保存」完整可见；窄窗下误点/右移 S2 不改脏保存值；
// - 拉回 1440：抽屉与列表按保存值原样回来；
// - 图谱页只有侧栏分隔条；900 宽时侧栏 End 可到 320（不被列表宽度卡住），回笔记页列表/抽屉宽度不变；
// - pointercancel 后 body 的 cursor/user-select 已清理；
// - 附带浏览器实测 P1：阅读态含 [[recursion|alias]] 时选中第 2 处可见 recursion，切回编辑态精准命中 second。
// 用法：先 `pnpm build && pnpm exec vite preview --port 4173 --strictPort`（或 dev server），
// 再 `node audit/layout-l3/browser-evidence.mjs`；BASE_URL 可改地址，CHROMIUM_PATH 可指向本机 Chrome。
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const OUT = "screenshots/layout-l3";
const LOG_DIR = "audit/layout-l3";
const EXEC = process.env.CHROMIUM_PATH;
const STORAGE_KEY = "wikloom:layout.v1";
const HEIGHT = 820;

mkdirSync(OUT, { recursive: true });
mkdirSync(LOG_DIR, { recursive: true });

const steps = [];
const checks = [];
const consoleErrors = [];

function check(name, ok, detail) {
  checks.push({ name, ok, detail });
  if (!ok) throw new Error(`${name}: ${detail}`);
}

const browser = await chromium.launch({ executablePath: EXEC, headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: HEIGHT },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));

const splitter = (pane) => page.locator(`[data-splitter="${pane}"]`);
const sidebar = page.locator("aside").first();
const noteList = page.locator("main > section").first();
const notePane = page.locator("main > div:not([role=separator])").first();
const drawer = page.locator('aside[aria-label="反向链接"]');
const widthOf = async (locator) => (await locator.boundingBox())?.width ?? 0;
const stored = async () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), STORAGE_KEY);
const near = (value, expected, tolerance = 2) =>
  Math.abs(value - expected) <= tolerance;
const noHorizontalScroll = async () =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

async function resize(width) {
  await page.setViewportSize({ width, height: HEIGHT });
  // resize 经 rAF 合并，抽屉宽度有 200ms 过渡。
  await page.waitForTimeout(400);
}

async function step(n, name) {
  const file = path.join(OUT, `${n}-${name}.png`);
  await page.screenshot({ path: file });
  steps.push({ step: n, name, file, viewport: page.viewportSize() });
  console.log(`[ok] ${n} ${name} -> ${file}`);
}

let failure = null;

try {
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY);
  await page.reload({ waitUntil: "networkidle" });
  const demo = page.getByRole("button", { name: /演示知识库/ });
  if (await demo.count()) await demo.click();
  await page.getByRole("heading", { name: "全部笔记" }).waitFor();
  // 选一篇有反链的笔记：列表第一项即可，反链为空也不影响宽度检查。
  await noteList.locator("button").filter({ hasText: /\S/ }).nth(1).click().catch(() => {});
  await page.waitForTimeout(200);

  // ---- 1440：抽屉正常打开 ----
  await page.getByRole("button", { name: "反向链接" }).click();
  await page.waitForTimeout(400);
  check("1440 抽屉打开宽 340", near(await widthOf(drawer), 340, 1), String(await widthOf(drawer)));
  check("1440 S3 出现", (await splitter("backlinks").count()) === 1);
  await step("01", "1440-drawer-open");

  // ---- 1100：抽屉临时收起 ----
  await resize(1100);
  check("1100 抽屉临时收起为 0", near(await widthOf(drawer), 0, 1), String(await widthOf(drawer)));
  check("1100 S3 不渲染", (await splitter("backlinks").count()) === 0);
  check(
    "1100 抽屉标记 data-temporarily-collapsed",
    (await drawer.getAttribute("data-temporarily-collapsed")) === "true",
  );
  check("1100 列表仍是 320", near(await widthOf(noteList), 320, 1), String(await widthOf(noteList)));
  check("1100 正文 ≥360", (await widthOf(notePane)) >= 360, String(await widthOf(notePane)));
  check(
    "1100 出现临时收起提示",
    (await page.getByText("反链面板已临时收起").count()) > 0,
  );
  const storedNarrow = await stored();
  check(
    "1100 保存值未被窄窗改写",
    storedNarrow === null || (storedNarrow.backlinks === 340 && storedNarrow.noteList === 320),
    JSON.stringify(storedNarrow),
  );
  await step("02", "1100-drawer-collapsed");

  // ---- 960：复测用例 ----
  await resize(960);
  const pane960 = await widthOf(notePane);
  check("960 正文 ≥360（复测时只有 62px）", pane960 >= 360, String(pane960));
  check("960 列表仍是 320", near(await widthOf(noteList), 320, 1), String(await widthOf(noteList)));
  check("960 无横向滚动", await noHorizontalScroll());
  await step("03", "960-audit-case");

  // ---- 820：列表临时压窄 ----
  await resize(820);
  const list820 = await widthOf(noteList);
  const pane820 = await widthOf(notePane);
  check("820 列表压到 820-12-220-360=228", near(list820, 228, 1), String(list820));
  check("820 正文保持 360", near(pane820, 360, 1), String(pane820));
  // 820 下聚焦 S2 并尝试往右调宽，不应把保存值改写成 240。
  await splitter("noteList").click();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(100);
  const stored820 = await stored();
  check(
    "820 点击/右移 S2 后 localStorage 列表仍是 320（未被压成 240）",
    stored820 === null || stored820.noteList === 320,
    JSON.stringify(stored820),
  );
  check("820 无横向滚动", await noHorizontalScroll());
  await step("04", "820-list-compressed");

  // ---- 820 & 960 编辑态顶栏不溢出、「保存」完整可见 ----
  await page.getByRole("radio", { name: "编辑" }).click();
  await page.waitForTimeout(250);
  const save820 = await page.locator("main header").getByRole("button", { name: "保存", exact: true }).boundingBox();
  const hdr820 = await page.evaluate(() => {
    const h = document.querySelector("main header");
    return h ? { sw: h.scrollWidth, cw: h.clientWidth } : null;
  });
  check("820 编辑态顶栏无溢出", hdr820 !== null && hdr820.sw <= hdr820.cw, JSON.stringify(hdr820));
  check("820 编辑态保存按钮完整在视口内", save820 !== null && save820.x + save820.width <= 820, JSON.stringify(save820));
  await step("04b", "820-edit-mode");

  await resize(960);
  const save960 = await page.locator("main header").getByRole("button", { name: "保存", exact: true }).boundingBox();
  const hdr960 = await page.evaluate(() => {
    const h = document.querySelector("main header");
    return h ? { sw: h.scrollWidth, cw: h.clientWidth } : null;
  });
  check("960 编辑态顶栏无溢出", hdr960 !== null && hdr960.sw <= hdr960.cw, JSON.stringify(hdr960));
  check("960 编辑态保存按钮完整在视口内", save960 !== null && save960.x + save960.width <= 960, JSON.stringify(save960));
  await page.getByRole("radio", { name: "阅读" }).click();
  await page.waitForTimeout(250);

  // ---- 拉回 1440：按保存值还原 ----
  await resize(1440);
  check("1440 抽屉回到 340", near(await widthOf(drawer), 340, 1), String(await widthOf(drawer)));
  check("1440 列表回到 320", near(await widthOf(noteList), 320, 1), String(await widthOf(noteList)));
  check("1440 S3 重新出现", (await splitter("backlinks").count()) === 1);
  await step("05", "1440-restored");

  // ---- 全宽路由：图谱页只留侧栏分隔条 ----
  await resize(900);
  await page.getByRole("button", { name: "图谱" }).first().click();
  await page.waitForTimeout(500);
  check("图谱页只有 S1", (await page.locator("[data-splitter]").count()) === 1 &&
    (await splitter("sidebar").count()) === 1);
  await splitter("sidebar").focus();
  await page.keyboard.press("End");
  await page.waitForTimeout(150);
  check("900 宽图谱页侧栏 End 可到 320", near(await widthOf(sidebar), 320, 1), String(await widthOf(sidebar)));
  await step("06", "graph-only-sidebar-splitter");
  await splitter("sidebar").dblclick();
  await page.waitForTimeout(150);
  check("双击侧栏回 220", near(await widthOf(sidebar), 220, 1), String(await widthOf(sidebar)));

  await resize(1440);
  await page.getByRole("button", { name: "全部笔记" }).first().click();
  await page.waitForTimeout(400);
  check("回笔记页列表仍 320", near(await widthOf(noteList), 320, 1), String(await widthOf(noteList)));
  const storedBack = await stored();
  check(
    "回笔记页保存的列表/抽屉宽度不变",
    storedBack?.noteList === 320 && storedBack?.backlinks === 340,
    JSON.stringify(storedBack),
  );

  // ---- pointercancel 清理 ----
  const box = await splitter("noteList").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 10, box.y + box.height / 2, { steps: 2 });
  const during = await page.evaluate(() => document.body.style.userSelect);
  await splitter("noteList").evaluate((element) => {
    element.dispatchEvent(
      new PointerEvent("pointercancel", { pointerId: 1, bubbles: true, isPrimary: true }),
    );
  });
  await page.mouse.up();
  await page.waitForTimeout(150);
  const after = await page.evaluate(() => ({
    cursor: document.body.style.cursor,
    userSelect: document.body.style.userSelect,
    dragging: document.body.dataset.dragging ?? null,
  }));
  check("拖动中 body user-select 为 none", during === "none", during);
  check(
    "pointercancel 后 body 样式已清理",
    after.cursor === "" && after.userSelect === "" && after.dragging === null,
    JSON.stringify(after),
  );
  await splitter("noteList").dblclick();
  await page.waitForTimeout(150);

  // ---- 浏览器实测 P1：阅读态 Wiki 别名选区精准定位 ----
  await page.getByRole("button", { name: "新建笔记" }).first().click();
  await page.waitForTimeout(250);
  const editorContent = page.locator(".cm-content").first();
  await editorContent.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.insertText(
    "# Alias Test\n\n[[recursion|alias]]\n\nrecursion first\nrecursion second\nrecursion third",
  );
  await page.waitForTimeout(150);
  await page.getByRole("radio", { name: "阅读" }).click();
  await page.waitForTimeout(300);
  const aliasBox = await page.evaluate(() => {
    const walker = document.createTreeWalker(
      document.querySelector("article") ?? document.body,
      NodeFilter.SHOW_TEXT,
    );
    let node;
    while ((node = walker.nextNode())) {
      const idx = node.textContent?.indexOf("recursion second") ?? -1;
      if (idx >= 0) {
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + "recursion".length);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        const rect = range.getBoundingClientRect();
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      }
    }
    return null;
  });
  check("阅读态成功选中 recursion second 中的 recursion", aliasBox !== null, JSON.stringify(aliasBox));
  await page.mouse.click(aliasBox.x, aliasBox.y, { button: "right" });
  await page.getByRole("menuitem", { name: /创建双链笔记/ }).click();
  await page.waitForTimeout(350);
  const selectedContext = await page.evaluate(() => {
    const sel = window.getSelection();
    const dialogVisible = Boolean(
      document.querySelector('[aria-labelledby="link-note-title"]'),
    );
    const anchorEl =
      sel?.anchorNode instanceof Element
        ? sel.anchorNode
        : sel?.anchorNode?.parentElement;
    const selectedLine = anchorEl?.closest(".cm-line")?.textContent ?? "";
    return { dialogVisible, selectedLine, domSel: sel?.toString() ?? "" };
  });
  check(
    "阅读态别名文档切编辑态精准定位到 recursion second",
    selectedContext.dialogVisible &&
      selectedContext.selectedLine.includes("recursion second") &&
      selectedContext.domSel === "recursion",
    JSON.stringify(selectedContext),
  );
  await page.getByRole("button", { name: "关闭", exact: true }).click();
  await page.waitForTimeout(150);
  await step("07", "final");
} catch (error) {
  failure = String(error);
  console.error(`[FAIL] ${failure}`);
  try {
    await page.screenshot({ path: path.join(OUT, "FAILED.png") });
  } catch {
    // 页面打不开时不再重试截图
  }
}

const evidence = {
  ok: failure === null,
  failure,
  generatedAt: new Date().toISOString(),
  base: BASE,
  storageKey: STORAGE_KEY,
  checks,
  steps,
  consoleErrors,
  finalStorage: await stored().catch(() => null),
};
writeFileSync(
  path.join(LOG_DIR, "browser-evidence.json"),
  `${JSON.stringify(evidence, null, 2)}\n`,
);

await browser.close();
if (failure) process.exit(1);
