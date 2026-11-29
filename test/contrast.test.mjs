import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { openSite } from "./browser.mjs";
import { faintOn } from "./faint.mjs";

// WCAG AA on the pages, as faint.mjs reads it.
const ROUTES = ["/", "/docs/getting-started/", "/docs/program-format/", "/faq/", "/privacy/"];

let site;
before(async () => (site = await openSite()));
after(() => site?.close());

const faint = () => faintOn(site);

for (const theme of ["dark", "light"]) {
  for (const route of ROUTES) {
    test(`${route} reads at AA contrast in the ${theme} theme`, async () => {
      await site.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
      // Less motion, so the home page shows every section's words and stills at once and nothing is mid-fade.
      await site.send("Emulation.setEmulatedMedia", {
        features: [{ name: "prefers-color-scheme", value: theme }, { name: "prefers-reduced-motion", value: "reduce" }],
      });
      await site.visit(route);
      await site.run((theme) => {
        const select = document.querySelector("starlight-theme-select select");
        select.value = theme;
        select.dispatchEvent(new Event("change"));
      }, theme);
      assert.deepEqual(await faint(), []);
      if (route !== "/") return;
      // The home page again with each of its controls pressed.
      await site.run(() => {
        for (const chip of document.querySelectorAll(".rir button")) chip.setAttribute("aria-pressed", "true");
        for (const outcome of document.querySelectorAll(".outcomes button")) outcome.setAttribute("aria-pressed", "true");
      });
      assert.deepEqual(await faint(), []);
    });
  }
}
