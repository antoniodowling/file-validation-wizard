import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const families = [
  { query: "pain.001", name: /pain\.001\.001\.03/i, cells: ["ISO 20022", "pain.001.001.03", "Customer Credit Transfer Initiation"], slug: "iso-pain001", versions: ["pain.001.001.03"] },
  { query: "ACH Payment Instructions", name: /ACH Payment Instructions/i, cells: ["Nacha Operating Rules", "ACH", "ACH Payment Instructions"], slug: "nacha", versions: ["origination-expanded-public-2026-r2"] },
];

for (const mount of ["standalone", "ReadMe package"]) {
  test(`guide links: every profile uses its Huntington family page in the ${mount}`, async ({ page }) => {
    await page.goto("/");
    if (mount === "ReadMe package") {
      await page.setContent('<main><div data-payment-file-validator data-file-explorer="true"></div></main>');
      await page.addStyleTag({ path: resolve(process.cwd(), "readme-package/custom-css.css") });
      await page.addScriptTag({ path: resolve(process.cwd(), "readme-package/custom-javascript.js") });
    }
    for (const family of families) {
      await page.getByRole("combobox", { name: "File format" }).fill(family.query);
      const option = page.getByRole("option", { name: family.name });
      await expect(option.locator("span")).toHaveText(family.cells);
      await option.click();
      for (const version of family.versions) {
        await page.getByLabel("Version", { exact: true }).selectOption(version);
        const helper = page.locator('[id$="format-selection-help"]');
        await expect(helper.getByRole("link", { name: "format family guide", exact: true })).toHaveAttribute(
          "href", `https://developer.huntington.com/enterprisepayments/docs/${family.slug}`,
        );
        await expect(helper).not.toContainText("version applicability unverified");
      }
    }
  });
}
