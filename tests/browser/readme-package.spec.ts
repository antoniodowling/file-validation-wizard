import { fixtureIsPast } from "./nacha-fixture-date";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const packageFile = (name: string): string => resolve(process.cwd(), "readme-package", name);
const demoFile = (name: string): string => resolve(process.cwd(), "demo-files", name);
const v3Sample = (name: string) => ({
  name: "v3-synthetic.xml",
  mimeType: "application/xml",
  buffer: Buffer.from(readFileSync(demoFile(name), "utf8").replaceAll("pain.001.001.09", "pain.001.001.03")),
});


test("self-contained ReadMe package mounts on demand and validates locally", async ({ page }) => {
  await page.setContent("<main><p>Existing ReadMe page content</p></main>");
  await page.addStyleTag({ path: packageFile("custom-css.css") });
  await page.addScriptTag({ path: packageFile("custom-javascript.js") });

  await expect(page.locator("#format-search")).toHaveCount(0);
  await page.evaluate(() => {
    const root = document.createElement("div");
    root.id = "hnb-payment-file-validator";
    document.querySelector("main")?.append(root);
  });

  await expect(page.locator("#format-search")).toBeVisible();
  await expect(page.locator("[data-file-explorer]")).toHaveCount(0);
  await page.locator("#format-search").focus();
  await expect(page.locator('#format-listbox [role="option"]')).toHaveCount(2);
  await page.locator("#format-search").fill("pain.001");
  await page.getByRole("option", { name: /pain\.001\.001\.03/i }).click();
  await page.locator("#version-select").selectOption("pain.001.001.03");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator("#file-input").setInputFiles(v3Sample("pain.001.001.09-pass.xml"));
  await page.getByRole("button", { name: "Validate file" }).click();

  await expect(page.locator("#results-title")).toHaveText("PASS");
  await expect(page.locator("#finding-rows tr")).toHaveCount(11);
  await expect(page.getByText("Existing ReadMe page content")).toBeVisible();
});

test("wizard-only and explorer Custom Page roots mount independently from the shared bundle", async ({ page }) => {
  await installPackage(page, `<main>
    <div id="hnb-payment-file-validator"></div>
    <div id="hnb-payment-file-validator-file-explorer" data-payment-file-validator data-file-explorer="true"></div>
  </main>`);
  const wizard = page.locator("#hnb-payment-file-validator");
  const explorer = page.locator("#hnb-payment-file-validator-file-explorer");
  await expect(wizard.getByRole("combobox", { name: "File format" })).toBeVisible();
  await expect(wizard.locator("[data-file-explorer]")).toHaveCount(0);
  await expect(explorer.getByRole("combobox", { name: "File format" })).toBeVisible();
  await expect(explorer.getByRole("complementary", { name: "File explorer" })).toBeVisible();
});

async function installPackage(page: import("@playwright/test").Page, html: string): Promise<void> {
  await page.goto("/");
  await page.setContent(html);
  await page.addStyleTag({ path: packageFile("custom-css.css") });
  await page.addScriptTag({ path: packageFile("custom-javascript.js") });
}

test("inline instances isolate controls and state, apply safe presets, and unmount on navigation", async ({ page }) => {
  await installPackage(page, `<main><h1>Guide</h1>
    <div data-payment-file-validator data-format="PAIN.001" data-version="pain.001.001.03" data-lock-selection="true"></div>
    <div data-payment-file-validator data-format="unknown" data-version="bad" data-lock-selection="true"></div>
    </main>`);
  const roots = page.locator("[data-payment-file-validator]");
  await expect(roots.nth(0).getByRole("button", { name: "Validate file" })).toBeVisible();
  await roots.nth(0).getByRole("button", { name: "Change format" }).click();
  await expect(roots.nth(0).getByRole("combobox", { name: "File format" })).toBeDisabled();
  await expect(roots.nth(0).getByLabel("Version", { exact: true })).toHaveValue("pain.001.001.03");
  await expect(roots.nth(1).getByRole("combobox", { name: "File format" })).toBeEnabled();
  await expect(roots.nth(1).getByRole("button", { name: "Continue" })).toBeDisabled();
  expect(await page.locator("[id]").evaluateAll((elements) => {
    const ids = elements.map((element) => element.id);
    return new Set(ids).size === ids.length;
  })).toBe(true);
  await expect(page.locator("main")).toHaveCount(1);
  await page.evaluate(() => document.querySelector("[data-payment-file-validator]")?.remove());
  await expect(roots).toHaveCount(1);
  await expect(roots.getByRole("combobox", { name: "File format" })).toBeEnabled();
});

test("modal validates, exports, traps focus, and clears file state on close and navigation", async ({ page }) => {
  await installPackage(page, `<main><h1>Guide</h1><a id="launch" href="/page/payment-file-validator#payment-file-validator?format=PAIN.001&version=pain.001.001.03&lockSelection=true">Validate payment</a></main>`);
  const originalUrl = page.url();
  await page.getByRole("link", { name: "Validate payment" }).click();
  const dialog = page.getByRole("dialog", { name: "Payment File Validation Wizard" });
  await expect(dialog).toBeVisible();
  expect(page.url()).toBe(originalUrl);
  await expect(dialog.getByRole("button", { name: "Close validator" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await dialog.locator('input[type="file"]').setInputFiles(v3Sample("pain.001.001.09-pass.xml"));
  await dialog.getByRole("button", { name: "Validate file" }).click();
  await expect(dialog.locator('[id$="results-title"]')).toHaveText("PASS");
  const download = page.waitForEvent("download");
  await dialog.locator('[id$="export-csv"]').click();
  expect((await download).suggestedFilename()).toMatch(/\.csv$/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("#launch")).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  await page.locator("#launch").click();
  await expect(dialog.getByRole("button", { name: "Validate file" })).toBeDisabled();
  await expect(dialog.locator('input[type="file"]')).toHaveValue("");
  await dialog.locator('input[type="file"]').setInputFiles(v3Sample("pain.001.001.09-pass.xml"));
  await page.evaluate(() => {
    const original = Worker.prototype.terminate;
    Worker.prototype.terminate = function () {
      document.body.dataset.workerTerminated = "true";
      original.call(this);
    };
    // Keep the worker active so closing deterministically exercises termination.
    Worker.prototype.postMessage = function () { document.body.dataset.workerStarted = "true"; };
  });
  await dialog.getByRole("button", { name: "Validate file" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-worker-started", "true");
  await dialog.getByRole("button", { name: "Close validator" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-worker-terminated", "true");
  await expect(dialog).toHaveCount(0);
  await page.locator("#launch").click();
  await page.evaluate(() => {
    history.pushState({}, "", "/docs/another-guide");
    document.querySelector("main")!.innerHTML = "<h1>Another Guide</h1>";
  });
  await expect(dialog).toHaveCount(0);
});

test("modal trigger runs before ReadMe-style client-side routing", async ({ page }) => {
  await page.goto("/");
  await page.setContent(`<main><h1>Guide</h1>
    <a id="launch" href="/page/payment-file-validator#payment-file-validator">Validate your payment file</a>
  </main>`);
  await page.evaluate(() => {
    document.addEventListener("click", (event) => {
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!anchor) return;
      document.body.dataset.readmeRouterRan = "true";
      event.preventDefault();
    }, { capture: true });
  });
  await page.addStyleTag({ path: packageFile("custom-css.css") });
  await page.addScriptTag({ path: packageFile("custom-javascript.js") });

  await page.getByRole("link", { name: "Validate your payment file" }).click();

  await expect(page.getByRole("dialog", { name: "Payment File Validation Wizard" })).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-readme-router-ran", "true");
  await expect(page).toHaveURL(/\/$/);
});

test("dedicated-page fragments apply presets and modal leaves external and new-window links alone", async ({ page }) => {
  await page.goto("/#payment-file-validator?format=PAIN.001&version=pain.001.001.03");
  await page.setContent('<div id="hnb-payment-file-validator"></div>');
  await page.addScriptTag({ path: packageFile("custom-javascript.js") });
  await expect(page.getByRole("button", { name: "Validate file" })).toBeVisible();
  const prevented = await page.evaluate(() => {
    return ["https://example.com/#payment-file-validator", "/page/validator#unrelated", "/page/validator#payment-file-validator"].map((href, index) => {
      const a = document.createElement("a");
      a.href = href;
      if (index === 2) a.target = "_blank";
      document.body.append(a);
      let intercepted = false;
      window.addEventListener("click", (event) => { intercepted = event.defaultPrevented; event.preventDefault(); }, { once: true });
      a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
      return intercepted;
    });
  });
  expect(prevented).toEqual([false, false, false]);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("inline and modal layouts fit narrow containers", async ({ page, browserName }) => {
  await installPackage(page, `<main style="width: 360px"><h1>Guide</h1><div data-payment-file-validator></div></main>
    <a href="/page/payment-file-validator#payment-file-validator">Open validator</a>`);
  const root = page.locator("[data-payment-file-validator]");
  const grid = root.locator(".selection-grid");
  expect(await grid.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(1);
  const inlineFits = await root.evaluate((element) => element.scrollWidth <= element.clientWidth);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("link", { name: "Open validator" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const modalFits = await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth);
  await expect(dialog.getByRole("button", { name: "Close validator" })).toBeInViewport();
  // HANDOFF-UI-002: preserve Linux geometry failures without masking modal behavior.
  expect({ inlineFits, modalFits }).toEqual({ inlineFits: true, modalFits: true });
});

test("closing during a pending file read prevents later worker creation", async ({ page }) => {
  await installPackage(page, '<a href="/page/payment-file-validator#payment-file-validator?format=PAIN.001&version=pain.001.001.03">Open validator</a>');
  await page.getByRole("link", { name: "Open validator" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="file"]').setInputFiles(v3Sample("pain.001.001.09-pass.xml"));
  const workersCreated = await dialog.evaluate(async (element) => {
    const OriginalWorker = window.Worker;
    const originalRead = File.prototype.arrayBuffer;
    const workers: Worker[] = [];
    window.Worker = class extends OriginalWorker {
      constructor(...args: ConstructorParameters<typeof Worker>) { super(...args); workers.push(this); }
    };
    let finishRead!: (value: ArrayBuffer) => void;
    const pending = new Promise<ArrayBuffer>((resolve) => { finishRead = resolve; });
    File.prototype.arrayBuffer = () => pending;
    try {
      element.querySelector<HTMLButtonElement>('[id$="validate-file"]')!.click();
      element.querySelector<HTMLButtonElement>(".hnb-validator-close")!.click();
      finishRead(new ArrayBuffer(0));
      await pending;
      return workers.length;
    } finally {
      workers.forEach((worker) => worker.terminate());
      window.Worker = OriginalWorker;
      File.prototype.arrayBuffer = originalRead;
    }
  });
  expect(workersCreated).toBe(0);
  await expect(dialog).toHaveCount(0);
});


test("ReadMe inline NACHA preset validates the mixed retained R2 fixture", async ({ page }) => {
  await installPackage(page, '<main><h1>NACHA guide</h1><div data-payment-file-validator data-format="NACHA" data-version="origination-expanded-public-2026-r2" data-lock-selection="true"></div></main>');
  const root = page.locator("[data-payment-file-validator]");
  await expect(root.getByRole("heading", { name: "Upload your ACH file" })).toBeVisible();
  await root.locator('input[type="file"]').setInputFiles(demoFile("nacha-expanded/mixed-entry-types-pass.ach"));
  await root.getByRole("button", { name: "Validate file" }).click();
  await expect(root.locator('[id$="results-title"]')).toHaveText(fixtureIsPast("2026-10-15") ? "PASS WITH WARNINGS" : "PASS");
  await expect(root.locator('[id$="result-basis"]')).not.toContainText(/candidate|demo/i);
  await root.getByRole("button", { name: "Back to file" }).click();
  await root.locator('input[type="file"]').setInputFiles(demoFile("nacha-expanded/routing-check-digit-fail.ach"));
  await root.getByRole("button", { name: "Validate file" }).click();
  await expect(root.locator('[id$="results-title"]')).toHaveText("FAIL");
  const routing = root.locator('[id$="finding-rows"] tr').filter({ hasText: "Receiving routing number" });
  await expect(routing.locator(".finding-line")).toHaveText("3");
});

test("ReadMe retired NACHA presets cannot lock or advance selection", async ({ page }) => {
  const retired = ["origination-public-2026", "origination-expanded-public-2026-r1"];
  await installPackage(page, `<main>${retired.map(version =>
    `<div data-payment-file-validator data-format="NACHA" data-version="${version}" data-lock-selection="true"></div>`,
  ).join("")}</main>`);
  const roots = page.locator("main > [data-payment-file-validator]");
  await expect(roots).toHaveCount(retired.length);
  for (const root of await roots.all()) {
    const select = root.locator('[id$="version-select"]');
    const next = root.getByRole("button", { name: "Continue" });
    await expect(select).toBeEnabled();
    await expect(select).toHaveValue("");
    await expect(select.locator("option")).toHaveText(["Select a version", "ACH Origination"]);
    await expect(next).toBeDisabled();
    await select.selectOption("origination-expanded-public-2026-r2");
    await next.click();
    await expect(root.getByRole("heading", { name: "Upload your ACH file" })).toBeVisible();
  }
});

test("wizard-only results show source lines for errors and warnings without an explorer", async ({ page }) => {
  await installPackage(page, `<main><div id="hnb-payment-file-validator" data-payment-file-validator data-format="PAIN.001" data-version="pain.001.001.03"></div></main>`);
  const source = readFileSync(demoFile("pain.001.001.09-multiple-errors.xml"), "utf8")
    .replaceAll("pain.001.001.09", "pain.001.001.03")
    .replaceAll("CstmrCdtTrfInit>", "CstmrCdtTrfInitn>").replaceAll("\n", "\r\n");
  await page.locator('input[type="file"]').setInputFiles({ name: "bad.xml", mimeType: "application/xml", buffer: Buffer.from(source) });
  await page.getByRole("button", { name: "Validate file" }).click();
  await expect(page.locator("[data-file-explorer]")).toHaveCount(0);
  await expect(page.getByRole("columnheader", { name: "Line", exact: true })).toBeVisible();
  const countRow = page.locator("#finding-rows tr").filter({ hasText: "Number of transactions" });
  await expect(countRow.locator(".finding-line")).toHaveText("6");
  const warningRow = page.locator("#finding-rows tr").filter({ hasText: "WARNING" });
  await expect(warningRow.locator(".finding-line")).toHaveText("1");
  await expect(countRow.locator(".line-context-number")).toHaveCount(0);
  const contextNumber = warningRow.locator(".line-context-number");
  const tooltip = page.getByRole("tooltip");
  await expect(contextNumber).toHaveCSS("text-decoration-style", "dotted");
  await expect(contextNumber).toHaveAccessibleDescription("XML declaration missing. Expected at the file’s start.");
  await contextNumber.hover();
  await expect(tooltip).toHaveText("XML declaration missing. Expected at the file’s start.");
  await tooltip.hover();
  await expect(tooltip).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(tooltip).toBeHidden();
  await contextNumber.focus();
  await expect(tooltip).toBeVisible();
  await expect(contextNumber).toHaveAccessibleDescription("XML declaration missing. Expected at the file’s start.");
  await contextNumber.press("Escape");
  await expect(tooltip).toBeHidden();
  await page.getByRole("button", { name: "Back to file" }).click();
  await page.locator('input[type="file"]').setInputFiles(v3Sample("pain.001.001.09-pass.xml"));
  await page.getByRole("button", { name: "Validate file" }).click();
  await expect(page.locator("#results-title")).toHaveText("PASS");
  await expect(page.locator(".finding-line")).toHaveText(Array(11).fill("—"));
});


test("ReadMe expanded NACHA inline and modal presets use the new candidate independently", async ({ page }) => {
  await installPackage(page, `<main><div data-payment-file-validator data-format="NACHA" data-version="origination-expanded-public-2026-r2" data-lock-selection="true"></div>
    <a id="expanded-launch" href="/page/payment-file-validator#payment-file-validator?format=NACHA&amp;version=origination-expanded-public-2026-r2">Validate expanded ACH</a></main>`);
  const root = page.locator("main > [data-payment-file-validator]");
  await root.locator('input[type="file"]').setInputFiles(demoFile("nacha-expanded/mixed-entry-types-pass.ach"));
  await root.getByRole("button", { name: "Validate file" }).click();
  await expect(root.locator('[id$="results-title"]')).toHaveText(fixtureIsPast("2026-10-15") ? "PASS WITH WARNINGS" : "PASS");
  await expect(root.locator('[id$="coverage-snapshot"]')).toContainText("nacha-origination-public-2026-r2.4");
  await expect(root.locator('[id$="coverage-snapshot"]')).not.toContainText(/candidate|demo/i);
  await page.locator("#expanded-launch").click();
  const dialog = page.getByRole("dialog", { name: "Payment File Validation Wizard" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[id$="version-select"]')).toHaveValue("origination-expanded-public-2026-r2");
  await dialog.locator('input[type="file"]').setInputFiles(demoFile("nacha-expanded/prenote-amount-fail.ach"));
  await dialog.getByRole("button", { name: "Validate file" }).click();
  await expect(dialog.locator('[id$="results-title"]')).toHaveText("FAIL");
  await expect(root.locator('[id$="results-title"]')).toHaveText(fixtureIsPast("2026-10-15") ? "PASS WITH WARNINGS" : "PASS");
  await page.keyboard.press("Escape"); await expect(dialog).toHaveCount(0);
});

test("a retired ACK modal deep link opens with no executable preset", async ({ page }) => {
  await installPackage(page, `<main><h1>Guide</h1><a id="retired-launch"
    href="/page/payment-file-validator#payment-file-validator?format=File%20Received%20ACK&amp;version=pipe-1.0-candidate-r1&amp;lockSelection=true">Old ACK link</a></main>`);
  await page.getByRole("link", { name: "Old ACK link" }).click();
  const dialog = page.getByRole("dialog", { name: "Payment File Validation Wizard" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Continue" })).toBeDisabled();
  await expect(dialog.locator('[id$="step-2-panel"]')).toBeHidden();
  await expect(dialog.getByRole("combobox", { name: "File format" })).toBeEnabled();
});

test("CSV Wire remains hidden from ReadMe format search but archived tests remain", async ({ page }) => {
  await installPackage(page, '<main><div data-payment-file-validator></div></main>');
  const search = page.getByRole("combobox", { name: "File format" });
  await search.fill("CSV Wire");
  await expect(page.getByRole("option", { name: /CSV Wire/i })).toHaveCount(0);
});

for (const [format, version] of [
  ["ACH Control Totals", "control-total-public-2026-r1"],
  ["ACH Returns", "returns-network-public-2026-r1"],
  ["CSV Wire", "huntington-csv-wire-public-2026-r1"],
  ["PAIN.001", "pain.001.001.09"],
]) test(`a locked ${version} preset allows an explicit switch to V3`, async ({ page }) => {
  await installPackage(page, `<main><div data-payment-file-validator data-format="${format}" data-version="${version}" data-lock-selection="true"></div></main>`);
  const next = page.getByRole("button", { name: "Continue" });
  await expect(next).toBeDisabled();
  const search = page.getByRole("combobox", { name: "File format" });
  await search.fill("pain.001");
  await page.getByRole("option", { name: /Customer Credit Transfer Initiation/ }).click();
  await page.getByLabel("Version", { exact: true }).selectOption("pain.001.001.03");
  await next.click();
  await expect(page.getByRole("heading", { name: "Upload your pain.001.001.03 file" })).toBeVisible();
});
