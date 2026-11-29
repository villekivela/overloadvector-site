import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { after, before, beforeEach, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { openSite } from "./browser.mjs";
import { page, read } from "./dist.mjs";
import { faintOn } from "./faint.mjs";

// The invite pop-up is on the page only in a build that names the app's api (README, The beta
// invite). The site's own build names prod's (.env.production); these build the site again, naming a
// stand-in that records what it is sent, and naming none.
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = fileURLToPath(new URL("../dist-invite/", import.meta.url));
const CLOSED = fileURLToPath(new URL("../dist-closed/", import.meta.url));

/** Builds the site into `out`, naming `api`; an empty name closes the beta to requests. */
const build = (out, api) =>
  promisify(execFile)("npx", ["astro", "build", "--outDir", out], {
    cwd: ROOT,
    env: { ...process.env, PUBLIC_INVITE_API: api },
    maxBuffer: 64 * 1024 * 1024,
  });

// The api of the app's release build, which the prod stage serves. A new one means a new value here.
test("the site's own build sends the invite form to prod's api", () => {
  assert.match(page("/"), /data-to="https:\/\/87dvb80fui\.execute-api\.eu-north-1\.amazonaws\.com\/invite-requests"/);
});

describe("a build that names no api", () => {
  before(() => build(CLOSED, ""));

  test("says Invite only for now, with no pop-up and nothing that would send a request", () => {
    const html = read("index.html", CLOSED).toString("utf8");
    assert.match(html, /<p\b[^>]*>\s*Invite only for now\s*<\/p>/);
    assert.doesNotMatch(html, /<dialog\b/);
    assert.doesNotMatch(html, /invite-requests/);
  });
});

describe("the invite pop-up", () => {
  let api;
  let site;
  /** Every request the stand-in got, and what it answers next. */
  let received;
  let answer;

  before(async () => {
    api = createServer((request, response) => {
      const cors = { "access-control-allow-origin": site.origin, "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type" };
      if (request.method === "OPTIONS") return response.writeHead(204, cors).end();
      let body = "";
      request.on("data", (chunk) => (body += chunk));
      request.on("end", async () => {
        received.push({ method: request.method, url: request.url, type: request.headers["content-type"], body: JSON.parse(body) });
        const { status, wait, problems } = answer;
        await new Promise((done) => setTimeout(done, wait ?? 0));
        response.writeHead(status, { ...cors, "content-type": "application/json" }).end(JSON.stringify(problems ? { error: "invalid_request", problems } : { status: "received" }));
      });
    });
    await new Promise((resolve) => api.listen(0, "127.0.0.1", resolve));
    await build(DIST, `http://127.0.0.1:${api.address().port}`);
    site = await openSite(DIST);
  });
  after(async () => {
    await site?.close();
    api?.close();
  });
  beforeEach(async () => {
    received = [];
    answer = { status: 202 };
    await open();
  });

  /** The home page afresh, at a size and in a theme. */
  async function open({ width = 1280, height = 800, theme = "dark" } = {}) {
    await site.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await site.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-color-scheme", value: theme }, { name: "prefers-reduced-motion", value: "reduce" }],
    });
    await site.leave();
    await site.visit("/");
    await site.run((theme) => {
      const select = document.querySelector("starlight-theme-select select");
      select.value = theme;
      select.dispatchEvent(new Event("change"));
    }, theme);
  }

  const key = async (name, code, keyCode, text) => {
    await site.send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, windowsVirtualKeyCode: keyCode, ...(text ? { text } : {}) });
    await site.send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, windowsVirtualKeyCode: keyCode });
  };
  const tab = () => key("Tab", "Tab", 9);
  const escape = () => key("Escape", "Escape", 27);
  const enter = () => key("Enter", "Enter", 13, "\r");
  const type = (text) => site.send("Input.insertText", { text });

  const state = () =>
    site.run(() => {
      const dialog = document.querySelector("dialog.invite");
      const focused = document.activeElement;
      const shown = (element) => element && element.getClientRects().length > 0;
      return {
        open: dialog.open,
        focused: focused.name || focused.textContent.trim(),
        form: shown(dialog.querySelector(".invite-form")),
        error: dialog.querySelector('[role="alert"]').textContent.trim(),
        sent: dialog.querySelector('[role="status"]').textContent.trim(),
        button: dialog.querySelector('[type="submit"]').textContent.trim(),
        waiting: dialog.querySelector('[type="submit"]').getAttribute("aria-disabled") === "true",
        email: dialog.querySelector('[name="email"]').value,
      };
    });

  /** Waits for `check` to hold of the pop-up. */
  async function until(check, what) {
    for (let tries = 0; tries < 100; tries++) {
      const seen = await state();
      if (check(seen)) return seen;
      await new Promise((done) => setTimeout(done, 50));
    }
    assert.fail(`never ${what}: ${JSON.stringify(await state())}`);
  }

  const press = (selector) =>
    site.run((selector) => {
      const element = document.querySelector(selector);
      element.focus();
      element.click();
    }, selector);
  const BAND = "#start [data-invite]";
  const done = (s) => s.sent.startsWith("Sent.");

  async function send(email, name) {
    await press(BAND);
    await type(email);
    if (name) {
      await tab();
      await type(name);
    }
    await enter();
  }

  for (const [which, selector] of [["the hero's", ".hero [data-invite]"], ["the band's", BAND]]) {
    test(`${which} Get the beta opens it on the address, and Escape closes it back onto the button`, async () => {
      assert.equal(await site.run((selector) => document.querySelector(selector).textContent.trim(), selector), "Get the beta");
      assert.equal((await state()).open, false);
      await press(selector);
      assert.deepEqual([(await state()).open, (await state()).focused], [true, "email"]);
      await escape();
      assert.equal((await state()).open, false);
      assert.equal(await site.run((selector) => document.activeElement === document.querySelector(selector), selector), true);
    });
  }

  test("it is a named dialog that asks for the address, and a name if you like, and says what happens next and what is kept", async () => {
    const seen = await site.run(() => {
      const dialog = document.querySelector("dialog.invite");
      const named = (id) => document.getElementById(dialog.getAttribute(id)).textContent.replace(/\s+/g, " ").trim();
      return {
        title: named("aria-labelledby"),
        about: named("aria-describedby"),
        fields: [...dialog.querySelectorAll("input")].filter((i) => !i.hidden).map((i) => [i.name, i.type, i.required, i.labels[0].textContent.trim()]),
        privacy: dialog.querySelector("a").getAttribute("href"),
      };
    });
    assert.equal(seen.title, "Get the beta");
    // One sentence for what happens next and what is kept.
    assert.equal(seen.about, "The invitation link comes to your address, which is kept with your name until then or for 90 days. Privacy policy");
    assert.deepEqual(seen.fields, [
      ["email", "email", true, "Gmail address you use on Google Play"],
      ["name", "text", false, "Name (optional)"],
    ]);
    assert.equal(seen.privacy, "/privacy/#beta-invite-requests");
  });

  test("the keyboard reaches the address, the name, Send and Close, and never the hidden field", async () => {
    await press(BAND);
    const reached = [(await state()).focused];
    for (let i = 0; i < 4; i++) {
      await tab();
      reached.push((await state()).focused);
    }
    assert.deepEqual(reached.slice(0, 2), ["email", "name"]);
    for (const control of ["Send", "Close"]) assert.ok(reached.includes(control), `${control} in ${reached}`);
    assert.ok(!reached.includes("website"), String(reached));
    assert.deepEqual(
      await site.run(() => {
        const trap = document.querySelector('dialog.invite [name="website"]');
        return [trap.hidden, trap.autocomplete, trap.tabIndex, trap.closest("label")];
      }),
      [true, "off", -1, null],
    );
  });

  test("Enter sends the address, the name and the empty hidden field as JSON, and says it was sent", async () => {
    await send("ada@gmail.com", "Ada");
    const seen = await until(done, "said sent");
    assert.deepEqual(received, [{ method: "POST", url: "/invite-requests", type: "application/json", body: { email: "ada@gmail.com", name: "Ada", website: "" } }]);
    assert.equal(seen.sent, "Sent. The invitation link comes to your address once you're added.");
    assert.equal(seen.form, false);
    // Focus stays in the pop-up, on the way out of it.
    assert.equal(seen.focused, "Close");
  });

  test("while it sends, Send says so, aloud too, and a second press sends nothing", async () => {
    answer = { status: 202, wait: 600 };
    await send("ada@gmail.com");
    const seen = await until((s) => s.waiting, "waiting");
    assert.deepEqual([seen.button, seen.sent], ["Sending…", "Sending…"]);
    await enter();
    await press("dialog.invite [type=submit]");
    await until(done, "said sent");
    assert.equal(received.length, 1);
  });

  // A screen reader hears what is put into a region it already knows: one that isn't drawn is none.
  test("the regions that say what happened stand ready while empty", async () => {
    await press(BAND);
    const drawn = await site.run(() =>
      [...document.querySelectorAll('dialog.invite [role="alert"], dialog.invite [role="status"]')].map((region) => {
        const style = getComputedStyle(region);
        return [region.textContent, style.display !== "none" && style.visibility !== "hidden"];
      }),
    );
    assert.deepEqual(drawn, [["", true], ["", true]]);
  });

  test("what it says is seen, not only written", async () => {
    answer = { status: 500 };
    await send("ada@gmail.com");
    await until((s) => s.error !== "", "said why");
    const height = (role) => site.run((role) => document.querySelector(`dialog.invite [role="${role}"]`).getBoundingClientRect().height, role);
    assert.ok((await height("alert")) > 10);
    answer = { status: 202 };
    await press("dialog.invite [type=submit]");
    await until(done, "said sent");
    assert.ok((await height("status")) > 10);
  });

  test("after a refusal, focus is still on Send", async () => {
    answer = { status: 500 };
    await press(BAND);
    await type("ada@gmail.com");
    await tab();
    await tab();
    assert.equal((await state()).focused, "Send");
    await enter();
    const seen = await until((s) => s.error !== "", "said why");
    assert.equal(seen.focused, "Send");
  });

  test("Close closes it back onto the button", async () => {
    await press(BAND);
    await press("dialog.invite .invite-close");
    assert.equal((await state()).open, false);
    assert.equal(await site.run((selector) => document.activeElement === document.querySelector(selector), BAND), true);
  });

  for (const [status, said] of [[202, (s) => done(s) && !s.form], [500, (s) => s.error === "Couldn't send it. Try again." && s.form]]) {
    test(`closed while it sends, it opens again on what came of it (${status})`, async () => {
      answer = { status, wait: 500 };
      await send("ada@gmail.com");
      await until((s) => s.waiting, "waiting");
      await escape();
      await new Promise((settled) => setTimeout(settled, 900));
      await press(BAND);
      await until(said, "said what came of it");
    });
  }

  test("a name the api refuses isn't blamed on the address", async () => {
    answer = { status: 400, problems: ["name: one line of at most 100 characters"] };
    await send("ada@gmail.com", "Ada");
    await until((s) => s.error === "Check the name, then send it again.", "named the name");
  });

  test("a click that asks for a new tab is the browser's own", async () => {
    const stopped = await site.run(() => {
      const hero = document.querySelector(".hero [data-invite]");
      const click = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
      hero.addEventListener("click", (event) => event.preventDefault(), { once: true });
      hero.dispatchEvent(click);
      return [document.querySelector("dialog.invite").open, hero.getAttribute("aria-haspopup")];
    });
    assert.deepEqual(stopped, [false, "dialog"]);
  });

  test("without its script, both buttons still lead somewhere", async () => {
    await site.send("Emulation.setScriptExecutionDisabled", { value: true });
    try {
      await site.leave();
      await site.visit("/");
    } finally {
      await site.send("Emulation.setScriptExecutionDisabled", { value: false });
    }
    const leads = await site.run(() => [".hero [data-invite]", "#start [data-invite]"].map((selector) => {
      const opener = document.querySelector(selector);
      return [opener.getAttribute("href"), opener.getClientRects().length > 0];
    }));
    assert.deepEqual(leads, [["#start", true], ["/contact/", true]]);
  });

  test("its words keep the site's voice", async () => {
    const words = await site.run(() => document.querySelector("dialog.invite").textContent);
    assert.doesNotMatch(words, /\b(we|us|our|ours|I)\b|\s[—–]\s/);
  });

  for (const email of ["", "ada", "ada@"]) {
    test(`an address like "${email}" isn't sent`, async () => {
      await send(email);
      await new Promise((done) => setTimeout(done, 200));
      assert.deepEqual(received, []);
      assert.deepEqual([(await state()).open, (await state()).sent], [true, ""]);
    });
  }

  for (const [status, words] of [
    [400, "Check the address, then send it again."],
    [429, "Too many requests just now. Try again in a minute."],
    [500, "Couldn't send it. Try again."],
  ]) {
    test(`an answer of ${status} says "${words}" and keeps what was typed`, async () => {
      answer = { status };
      await send("ada@gmail.com");
      const seen = await until((s) => s.error !== "", "said why");
      assert.deepEqual([seen.error, seen.sent, seen.form, seen.waiting, seen.button, seen.email], [words, "", true, false, "Send", "ada@gmail.com"]);
    });
  }

  test("an api that can't be reached says so, and a second send can work", async () => {
    await site.send("Network.setBlockedURLs", { urls: [`*127.0.0.1:${api.address().port}*`] });
    try {
      await send("ada@gmail.com");
      await until((s) => s.error === "Couldn't send it. Try again.", "said it couldn't send");
    } finally {
      await site.send("Network.setBlockedURLs", { urls: [] });
    }
    await press("dialog.invite [type=submit]");
    const seen = await until(done, "said sent");
    assert.equal(seen.error, "");
  });

  test("opened again after a request was sent, it is a fresh form", async () => {
    await send("ada@gmail.com");
    await until(done, "said sent");
    await escape();
    await press(BAND);
    const seen = await state();
    assert.deepEqual([seen.form, seen.sent, seen.email, seen.focused], [true, "", "", "email"]);
  });

  for (const [width, height] of [[1280, 800], [390, 780]]) {
    test(`it stands in the middle of a ${width} by ${height} window`, async () => {
      await open({ width, height });
      await press(BAND);
      const gaps = await site.run(() => {
        const { left, right, top, bottom } = document.querySelector("dialog.invite").getBoundingClientRect();
        const { clientWidth, clientHeight } = document.documentElement;
        return { sides: [left, clientWidth - right], ends: [top, clientHeight - bottom] };
      });
      for (const [one, other] of Object.values(gaps)) {
        assert.ok(one >= 8 && Math.abs(one - other) <= 2, JSON.stringify(gaps));
      }
    });
  }

  test("it works on a phone's width, where the 3D phone is never loaded", async () => {
    await open({ width: 390, height: 760 });
    await send("ada@gmail.com");
    await until(done, "said sent");
    const box = await site.run(() => {
      const { left, right, bottom } = document.querySelector("dialog.invite").getBoundingClientRect();
      return { left, right, bottom };
    });
    assert.ok(box.left >= 0 && box.right <= 390 && box.bottom <= 760, JSON.stringify(box));
  });

  test("it asks nothing of any server but the site's own and the api", async () => {
    const from = site.requests.length;
    await open();
    await send("ada@gmail.com");
    await until(done, "said sent");
    const hosts = new Set(site.requests.slice(from).map((url) => new URL(url).host).filter(Boolean));
    assert.deepEqual([...hosts].sort(), [new URL(site.origin).host, `127.0.0.1:${api.address().port}`].sort());
  });

  for (const theme of ["dark", "light"]) {
    test(`it reads at AA contrast in the ${theme} theme, asking, refused and sent`, async () => {
      await open({ theme });
      await press(BAND);
      assert.deepEqual(await faintOn(site), []);
      answer = { status: 500 };
      await type("ada@gmail.com");
      await enter();
      await until((s) => s.error !== "", "said why");
      assert.deepEqual(await faintOn(site), []);
      answer = { status: 202 };
      await press("dialog.invite [type=submit]");
      await until(done, "said sent");
      assert.deepEqual(await faintOn(site), []);
    });
  }
});
