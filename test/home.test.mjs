import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { openSite } from "./browser.mjs";
import { builtFiles, page, read } from "./dist.mjs";
import { faintOn } from "./faint.mjs";

// The feature sections in page order, by the screen each puts on the live phone. Technique's is
// the mannequin's clip, which shows its muscles too.
const SECTIONS = ["new-program", "logging", "mannequin", "progress", "check-in"];
// The pictures of the phone in the sections, where there is no live phone: Technique's is the
// mannequin with its muscles lit, as the list beside it is.
const PICTURED = ["new-program", "logging", "muscles", "progress", "check-in"];
// The screens the phone plays a clip of, in place of their still.
const CLIPS = ["logging", "mannequin", "check-in"];
const DESK = { width: 1280, height: 800 };
const POCKET = { width: 390, height: 800 };
// A desk's tall window, where a section can be whole in view and still low in it.
const HIGH_DESK = { width: 1440, height: 1100 };
// A window taller than it is wide, where the phone is sized by its side's width.
const NARROW_DESK = { width: 1000, height: 1200 };
// The widest desk the design was drawn at.
const WIDE_DESK = { width: 1600, height: 900 };

test("the hero says to lift heavier every week, a part a line", () => {
  const [, title] = page("/").match(/<h1[^>]*>(.*?)<\/h1>/s);
  assert.match(title, /^\s*<span[^>]*>Lift<\/span>\s+<span[^>]*>heavier<\/span>\s+<span[^>]*>every week<\/span>\s*$/);
});

/** The box of each line of the hero's title as it is drawn, with the text column's. */
const heroLines = () =>
  site.run(async () => {
    await document.fonts.ready;
    const lines = [...document.querySelectorAll(".hero h1 span")].map((span) => {
      const range = document.createRange();
      range.selectNodeContents(span);
      const { left, right, top } = range.getBoundingClientRect();
      const style = getComputedStyle(span);
      return { left, right, top, size: parseFloat(style.fontSize), colour: style.color, rows: range.getClientRects().length };
    });
    const { left, right } = document.querySelector(".home-copy").getBoundingClientRect();
    return { lines, column: { left, right }, window: document.documentElement.clientWidth, scrolls: document.documentElement.scrollWidth };
  });

// A colour as red, green and blue out of 255.
const INK = { dark: "rgb(237, 237, 239)", light: "rgb(25, 25, 27)" };
const SIGNAL = { dark: "rgb(236, 114, 65)", light: "rgb(224, 82, 24)" };
const MUTED = { dark: "rgb(163, 163, 168)", light: "rgb(92, 92, 98)" };

test("the hero's last line is smaller and in orange, and on a narrow screen every line fits the text column", async () => {
  await visit(POCKET);
  for (const theme of ["dark", "light"]) {
    await pickTheme(theme);
    const { lines, column, window, scrolls } = await heroLines();
    assert.deepEqual(lines.map(({ colour }) => colour), [INK[theme], INK[theme], SIGNAL[theme]]);
    assert.deepEqual(lines.map(({ rows }) => rows), [1, 1, 1], "a part of the title broke over two lines");
    assert.ok(lines[2].size < lines[0].size * 0.6, `the last line is ${lines[2].size}px under ${lines[0].size}px`);
    for (const { left, right } of lines) assert.ok(left >= 0 && right <= column.right + 1, `a line runs from ${left} to ${right}, past a column ending at ${column.right}`);
    assert.ok(scrolls <= window, `the page is ${scrolls}px wide in a ${window}px window`);
  }
});

/** A screenshot of the window with \`css\` added to the page, as raw pixels. */
async function lookWith(css) {
  await site.run(async (css) => {
    let added = document.getElementById("look");
    added ??= document.head.appendChild(Object.assign(document.createElement("style"), { id: "look" }));
    added.textContent = css;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, css);
  await pause(150);
  const { data } = await site.send("Page.captureScreenshot", { format: "png" });
  return sharp(Buffer.from(data, "base64")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
}

/** How far apart two such pictures are at a pixel, 0 to 255. */
const apartAt = (one, other, i) => Math.max(...[0, 1, 2].map((c) => Math.abs(one.data[i + c] - other.data[i + c])));

// Whatever moves or lies behind the title, out of the way of a look at it.
const BARE = ".mark-big { visibility: hidden !important } .home-stage img { transition: none !important }";

// Desks from the narrowest, the common shapes up to an ultrawide one, and a window taller than wide.
const DESKS = [[960, 600], [1024, 768], [1280, 720], [1280, 800], [1440, 900], [1600, 900], [1920, 1080], [2560, 1440], [2560, 1080], [1000, 1200]];

for (const [layout, reducedMotion] of [["live", false], ["still", true]]) {
  test(`at every desk size the end of "heavier" runs a little behind the ${layout} phone`, async () => {
    const reaches = [];
    for (const [width, height] of DESKS) {
      await visit({ width, height }, { reducedMotion });
      if (!reducedMotion) await phoneShows("today");
      const size = await site.run(async () => {
        await document.fonts.ready;
        const pictures = [...document.querySelectorAll(".hero img, .home-stage img")].filter((img) => img.getClientRects().length);
        for (const img of pictures) img.loading = "eager";
        await Promise.all(pictures.map((img) => img.decode()));
        return parseFloat(getComputedStyle(document.querySelector(".hero h1")).fontSize);
      });
      await pause(700);
      const noPhone = `${BARE} .home-stage, .hero .phone-still { visibility: hidden !important }`;
      const noWord = ".hero h1 span:nth-child(2) { visibility: hidden !important }";
      // The page without either, with the word alone and with the phone alone: the word runs
      // behind the phone where both would paint.
      const [none, word, phone] = [await lookWith(`${noPhone} ${noWord}`), await lookWith(noPhone), await lookWith(`${BARE} ${noWord}`)];
      let [end, from, covered] = [0, Infinity, 0];
      for (let at = 0, i = 0; at < none.info.width * none.info.height; at++, i += 3) {
        if (apartAt(word, none, i) <= 60) continue;
        const x = at % none.info.width;
        end = Math.max(end, x);
        if (apartAt(phone, none, i) <= 24) continue;
        from = Math.min(from, x);
        covered++;
      }
      // How far from the word's end the phone reaches back over it, in the title's own size.
      const reach = covered ? (end - from) / size : 0;
      const { scrolls, under } = await site.run(() => ({
        scrolls: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        under: document.querySelector("header.header").offsetHeight,
      }));
      // The title's highest ink, with the header out of its way: nothing of it lies under the header.
      const noHeader = `${noPhone} header.header { visibility: hidden !important }`;
      const [bare, title] = [await lookWith(`${noHeader} .hero h1 { visibility: hidden !important }`), await lookWith(noHeader)];
      let top = 0;
      while (top < bare.info.height && !Array.from({ length: bare.info.width }, (_, x) => apartAt(title, bare, (top * bare.info.width + x) * 3)).some((apart) => apart > 60)) top++;
      reaches.push({ window: `${width}x${height}`, reach: Math.round(reach * 100) / 100, covered: covered > size, scrolls, hidden: Math.max(0, under - top) });
    }
    assert.deepEqual(reaches.filter(({ reach, covered, scrolls, hidden }) => !(covered && reach >= 0.05 && reach <= 0.45 && !scrolls && !hidden)), []);
  });
}

// A mask paints nothing outside its box, and slanted lettering runs past its lines.
for (const [width, height] of [[390, 800], [1280, 800], [1440, 900], [1600, 900], [1920, 1080]]) {
  test(`the worn print cuts nothing off the hero's lines at ${width} wide`, async () => {
    await visit({ width, height }, { reducedMotion: true });
    await site.run(async () => void (await document.fonts.ready));
    const alone = `${BARE} .hero .phone-still, .home-stage { visibility: hidden !important }`;
    for (const theme of ["dark", "light"]) {
      await pickTheme(theme);
      await pause(400);
      const blank = await lookWith(`${alone} .hero h1 { visibility: hidden !important }`);
      // The whole lettering to compare with: under a solid mask that reaches past the title's box.
      // With no mask at all, a Chrome set up for subpixel antialiasing draws the letters' edges in
      // colour, which it never does under a mask, and the edges would read as cut.
      const whole = await lookWith(`${alone} .hero h1 { mask: linear-gradient(#000 0 0) center / 400vmax 400vmax no-repeat !important; mask-clip: no-clip !important }`);
      const worn = await lookWith(alone);
      // The grain thins the ink to no less than three quarters; a pixel that loses more than half
      // of it was cut.
      let [inked, cut] = [0, []];
      for (let at = 0, i = 0; at < blank.info.width * blank.info.height; at++, i += 3) {
        const ink = apartAt(whole, blank, i);
        if (ink <= 60) continue;
        inked++;
        if (apartAt(worn, blank, i) < ink / 2) cut.push([at % blank.info.width, Math.floor(at / blank.info.width)]);
      }
      assert.ok(inked > 1000, `no title to look at: ${inked} pixels`);
      assert.deepEqual({ cut: cut.length, first: cut[0], last: cut.at(-1) }, { cut: 0, first: undefined, last: undefined }, theme);
    }
  });
}

test("the home page's address is on overloadvector.com", () => {
  assert.match(page("/"), /<link rel="canonical" href="https:\/\/overloadvector\.com\/"\s*\/?>/);
});

test("the home page's first buttons lead to the band it ends with and to the docs, and both Get the beta buttons ask for an invite", () => {
  const html = page("/");
  const hero = html.slice(html.indexOf("<h1"), html.indexOf('class="facts'));
  assert.match(hero, /href="#start"[^>]*>\s*Get the beta/);
  assert.match(hero, /href="\/docs\/getting-started\/"[^>]*>\s*Read the docs/);
  const band = html.slice(html.indexOf('id="start"'), html.indexOf('<footer class="site-footer'));
  assert.match(band, /<h2[^>]*>\s*Load the bar\s*<\/h2>/);
  // Both open the invite pop-up (invite.test.mjs); the band's leads to the contact page without it.
  assert.match(hero, /<a\b[^>]*\bdata-invite\b[^>]*>\s*Get the beta/);
  assert.match(band, /<a\b[^>]*href="\/contact\/"[^>]*\bdata-invite\b[^>]*>\s*Get the beta/);
  assert.doesNotMatch(band, /Invite only for now/);
  assert.match(band, /href="\/docs\/getting-started\/"[^>]*>\s*Install guide/);
});

// The program setup writes by default (the app's docs/research/program-generator.md §14.9): 12
// weeks in two blocks, week 1 eased and week 7, which opens the second, a deload.
test("the Program section draws its program: two blocks of six weeks, three days a week, four weeks done, the next day marked and week 7 a deload", () => {
  const html = page("/");
  const block = html.slice(html.indexOf('class="block'), html.indexOf("</section>", html.indexOf('class="block')));
  const blocks = [...block.matchAll(/<b\b[^>]*class="phase"[^>]*style="grid-column: span (\d+)"[^>]*>([^<]*)<\/b>/g)].map(([, weeks, name]) => `${name} ${weeks}`);
  assert.deepEqual(blocks, ["Build 6", "Intensify 6"]);
  const days = [...block.matchAll(/<i\b([^>]*)><\/i>/g)].map(([, set]) => set.match(/class="([^"]*)"/)?.[1] ?? "");
  assert.equal(days.length, 36);
  // A row is a training day and a column a week: weeks 1 to 4 are done, week 5 has day A done and
  // day B next, and week 7 is the deload.
  const row = (done, fifth) => [...Array(done).fill("done"), fifth, "", "deload", ...Array(5).fill("")];
  assert.deepEqual(days, [...row(4, "done"), ...row(4, "now"), ...row(4, "")]);
  assert.match(
    block,
    /role="img" aria-label="A 12-week program of three training days a week in two blocks: Build, weeks 1 to 6, and Intensify, weeks 7 to 12\. Week 7 is a deload\. Four weeks are done and week 5's second day is next"/,
  );
  assert.match(text(block), /Full Body, 3 days\. 12 weeks, 60 minutes a day\. Week 1 is eased, and week 7 is a deload at half the sets\./);
  assert.match(text(page("/")), /An eased first week and a planned deload/);
});

test("each block's name lies over its weeks, a day to come is a shade harder in the second block, and a deload's days are half as tall", async () => {
  await visit(POCKET);
  for (const theme of ["dark", "light"]) {
    await pickTheme(theme);
    const seen = await site.run(() => {
      const days = [...document.querySelectorAll(".block i")];
      // Day A is the first twelve cells, a week each.
      const week = (number) => days[number - 1].getBoundingClientRect();
      const spans = [...document.querySelectorAll(".block .phase")].map((name) => name.getBoundingClientRect());
      const fill = (day) => getComputedStyle(day).backgroundColor;
      // How far a fill stands out from the card behind it.
      const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const red = (colour) => {
        pen.fillStyle = colour;
        pen.fillRect(0, 0, 1, 1);
        return pen.getImageData(0, 0, 1, 1).data[0];
      };
      const card = red(fill(document.querySelector("#program .inst")));
      const apart = (day) => Math.abs(red(fill(day)) - card);
      return {
        over: spans.map((span, at) => Math.max(Math.abs(span.left - week(at * 6 + 1).left), Math.abs(span.right - week(at * 6 + 6).right)) < 1),
        harder: apart(days[11]) - apart(days[5]),
        deload: week(7).height / week(8).height,
        done: fill(days[0]),
        next: fill(days[16]),
      };
    });
    assert.deepEqual(seen.over, [true, true]);
    assert.ok(seen.harder >= 8, `the second block's days stand out ${seen.harder} more than the first's`);
    assert.ok(Math.abs(seen.deload - 0.5) < 0.05, `a deload's day is ${seen.deload} of another's height`);
    assert.deepEqual([seen.done, seen.next], [MUTED[theme], SIGNAL[theme]]);
  }
});

// The app runs on Android 8.0 and newer (its minSdk is 26).
test("the facts under the hero are Android 8.0 or newer, free in the beta with everything included, and no ads or trackers", () => {
  const html = page("/");
  const facts = html.slice(html.indexOf('class="facts'), html.indexOf("</ul>", html.indexOf('class="facts')));
  const said = facts
    .split("<li")
    .slice(1)
    .map((item) => item.match(/<b\b[^>]*>([^<]*)<\/b>\s*<span\b[^>]*>([^<]*)<\/span>/)?.slice(1));
  assert.deepEqual(said, [
    ["Android", "8.0 or newer"],
    ["Free", "in the beta, with everything included"],
    ["No ads", "and no trackers"],
  ]);
});

test("each fact's icon is drawn in ink, and its brush word is larger than the rest of it", async () => {
  await visit(POCKET);
  for (const theme of ["dark", "light"]) {
    await pickTheme(theme);
    const seen = await site.run(() =>
      [...document.querySelectorAll(".facts li")].map((fact) => {
        const icon = fact.querySelector("svg");
        const style = getComputedStyle(icon);
        const size = (selector) => parseFloat(getComputedStyle(fact.querySelector(selector)).fontSize);
        return { icon: icon.classList.contains("solid") ? style.fill : style.stroke, larger: size("b") > size("span") * 1.5 };
      }),
    );
    assert.deepEqual(seen, Array(3).fill({ icon: INK[theme], larger: true }));
  }
});

test("the Android fact carries the Android robot's head, filled in, and the footer credits Google for it", () => {
  const html = page("/");
  const first = html.slice(html.indexOf("<li", html.indexOf('class="facts')), html.indexOf("</li>", html.indexOf('class="facts')));
  assert.match(first, /<svg[^>]*class="[^"]*\bsolid\b[^>]*>\s*<path[^>]*d="M17\.6,9\.48l1\.84-3\.18/);
  const footer = text(html.slice(html.indexOf('<footer class="site-footer')));
  assert.match(footer, /The Android robot is reproduced or modified from work created and shared by Google and used according to terms described in the Creative Commons 3\.0 Attribution License\./);
});

test("the facts under the hero each carry an icon, and the closing band doesn't say them again", () => {
  const html = page("/");
  const facts = html.slice(html.indexOf('class="facts'), html.indexOf("</ul>", html.indexOf('class="facts')));
  const items = facts.split("<li").slice(1);
  assert.equal(items.length, 3);
  for (const item of items) assert.match(item, /^[^>]*>\s*<svg[^>]*aria-hidden="true"/, "a fact starts with an icon that a screen reader skips");
  const band = html.slice(html.indexOf('id="start"'), html.indexOf('<footer class="site-footer')).replace(/<[^>]+>/g, " ");
  assert.doesNotMatch(band, /Android|free|account|ads|trackers/i);
});

// The sections' brush words, and what each says the reader gets, which opens its paragraph.
const SHOUTS = ["Plan it", "Log it", "Nail it", "Add it", "Bend it"];
const CLAIMS = [
  "Get a program built for your week and your gym.",
  "Log every set in a few taps.",
  "See every rep from any angle.",
  "Know what to lift next.",
  "Replan when the week changes.",
];

test("each section is headed by its brush word, which is what a screen reader hears", async () => {
  await visit(DESK);
  await site.send("DOM.enable");
  const { root } = await site.send("DOM.getDocument", { depth: -1 });
  const { nodeIds } = await site.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: ".home-feature h2, .home-cta h2" });
  const heard = [];
  for (const nodeId of nodeIds) {
    const { nodes } = await site.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
    heard.push(`${nodes[0].role.value}: ${nodes[0].name.value.toLowerCase()}`);
  }
  assert.deepEqual(heard, [...SHOUTS, "Load the bar"].map((shout) => `heading: ${shout.toLowerCase()}`));
  const labelled = await site.run(() => document.querySelectorAll(".home h1[aria-label], .home h2[aria-label], .home h2[aria-labelledby]").length);
  assert.equal(labelled, 0, "a heading is renamed");
});

test("each section's paragraph opens with its main point in ink, and the rest of it and the points are muted", async () => {
  for (const size of [POCKET, DESK]) {
    await visit(size);
    for (const theme of ["dark", "light"]) {
      await pickTheme(theme);
      const seen = await site.run(() =>
        [...document.querySelectorAll(".home-feature")].map((section) => {
          const colour = (element) => getComputedStyle(element).color;
          const lead = section.querySelector(".lead");
          const claim = lead.firstElementChild;
          return {
            opens: lead.firstChild === claim && claim.textContent,
            claim: colour(claim),
            rest: colour(lead),
            points: [...new Set([...section.querySelectorAll(".points li")].map(colour))].join(),
          };
        }),
      );
      assert.deepEqual(seen, CLAIMS.map((opens) => ({ opens, claim: INK[theme], rest: MUTED[theme], points: MUTED[theme] })));
    }
  }
});

const LAYOUTS = [
  ["a phone", POCKET, false],
  ["a wide desk", WIDE_DESK, false],
  ["a wide desk with less motion", WIDE_DESK, true],
];

for (const [where, size, reducedMotion] of LAYOUTS) {
  test(`on ${where} each section reads straight down: heading, paragraph, points, the example, then the link`, async () => {
    await visit(size, { reducedMotion });
    const crooked = await site.run(() =>
      [...document.querySelectorAll(".home-feature")].flatMap((section) => {
        // A still stands under the text on a narrow screen, and beside the column on a wide one.
        const under = window.innerWidth < 800 ? ".phone-still" : null;
        const parts = ["h2", ".lead", ".points", ".inst", ".more", under].filter(Boolean).map((selector) => section.querySelector(selector));
        // A screen reader and the tab key go through the parts as the page holds them.
        const held = [...section.children].filter((child) => parts.includes(child));
        if (held.some((child, at) => child !== parts[at])) return [`${section.id} holds ${held.map((child) => child.className || child.tagName).join(", ")}`];
        // Where each lies before a title's slant.
        const boxes = parts.map((part) => ({ left: part.offsetLeft - section.offsetLeft, top: part.offsetTop, height: part.offsetHeight }));
        return boxes.flatMap(({ left, top }, at) => {
          const above = boxes[at - 1];
          const beside = above && top < above.top + above.height * 0.8;
          return beside || Math.abs(left) > 24 ? [`${section.id} ${parts[at].className || parts[at].tagName}: ${JSON.stringify(boxes[at])} after ${JSON.stringify(above)}`] : [];
        });
      }),
    );
    assert.deepEqual(crooked, []);
  });

  test(`on ${where} each example is one raised, gently rounded card as wide as the text column, its figures big`, async () => {
    await visit(size, { reducedMotion });
    for (const [theme, raised] of [["dark", "rgb(27, 27, 30)"], ["light", "rgb(236, 236, 239)"]]) {
      await pickTheme(theme);
      const seen = await site.run(
        (raised) =>
          [...document.querySelectorAll(".home-feature")].map((section) => {
            const cards = [...section.querySelectorAll("*")].filter((element) => getComputedStyle(element).backgroundColor === raised);
            const round = cards.map((card) => parseFloat(getComputedStyle(card).borderTopLeftRadius));
            // The text column: the section, or its first column where a still stands beside it.
            const { display, gridTemplateColumns } = getComputedStyle(section);
            const column = display === "grid" ? parseFloat(gridTemplateColumns) : section.clientWidth;
            return {
              section: section.id,
              cards: cards.length,
              short: cards.map((card) => Math.round(column - card.offsetWidth)),
              rounded: round.every((radius) => radius >= 8 && radius <= 16),
              small: [...section.querySelectorAll(".inst .fig")].map((figure) => parseFloat(getComputedStyle(figure).fontSize)).filter((size) => size < 48),
            };
          }),
        raised,
      );
      const card = (section) => ({ section, cards: 1, short: [0], rounded: true, small: [] });
      assert.deepEqual(seen, ["program", "logging", "technique", "progression", "coaching"].map(card), theme);
    }
  });
}

// The app draws no borders: fills and space separate things. The reps-in-reserve chips are the
// exception, outlined in their colours as the app draws them. The one line drawn is the design's
// bar under each block's name, over the weeks it spans.
test("nothing on the home page has a border, but for the reps-in-reserve chips, and the one line drawn lies under each block's name", async () => {
  for (const size of [POCKET, WIDE_DESK]) {
    await visit(size);
    for (const theme of ["dark", "light"]) {
      await pickTheme(theme);
      const seen = await site.run(() => {
        const bordered = [];
        for (const element of document.querySelectorAll(".home, .home *:not(dialog, dialog *, .rir button)")) {
          for (const part of [null, "::before", "::after"]) {
            const style = getComputedStyle(element, part);
            if (part && style.content === "none") continue;
            const sides = ["Top", "Right", "Bottom", "Left"].filter((side) => style[`border${side}Style`] !== "none" && parseFloat(style[`border${side}Width`]) > 0);
            if (sides.length) bordered.push(`${element.closest("section, ul, div")?.className} ${element.tagName.toLowerCase()}${part ?? ""}: ${sides.join(" ")}`);
          }
        }
        // A line can be a shadow too, as the closing band's second button's rim was.
        const lined = [...document.querySelectorAll(".home, .home *:not(dialog, dialog *)")]
          .filter((element) => /inset/.test(getComputedStyle(element).boxShadow))
          .map((element) => element.className);
        const second = getComputedStyle(document.querySelector(".home-cta .ov-alt"));
        return { bordered: [...new Set(bordered)], lined, filled: second.backgroundColor !== "rgba(0, 0, 0, 0)" };
      });
      assert.deepEqual(seen, { bordered: [], lined: ["phase", "phase"], filled: true }, theme);
    }
  }
});

test("the closing band's buttons read at AA contrast in both themes, the second also under the pointer", async () => {
  await visit(DESK, { reducedMotion: true });
  for (const theme of ["dark", "light"]) {
    await pickTheme(theme);
    for (const button of [".home-cta .ov-go", ".home-cta .ov-alt"]) {
      const { x, y } = await site.run((button) => {
        const found = document.querySelector(button);
        found.scrollIntoView({ block: "center", behavior: "instant" });
        const { left, top, width, height } = found.getBoundingClientRect();
        return { x: left + width / 2, y: top + height / 2 };
      }, button);
      // The first only brightens under the pointer, which doesn't change a colour to be read.
      const places = [["at rest", { x: 1, y: 1 }], ["under the pointer", { x, y }]];
      for (const [where, at] of button.endsWith(".ov-alt") ? places : places.slice(0, 1)) {
        await site.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at });
        await pause(300);
        assert.equal(await site.run((button) => document.querySelector(button).matches(":hover"), button), where === "under the pointer", `${button} ${where}`);
        const faint = (await faintOn(site)).filter((found) => /Get the beta|Install guide/.test(found));
        assert.deepEqual(faint, [], `${theme}, ${button} ${where}`);
      }
    }
  }
});

test("the brush titles are in worn print, thinned by the faint grain, with no filter, stroke or shadow on their letters", async () => {
  const requests = await visit(DESK);
  const seen = await site.run(() =>
    [...document.querySelectorAll(".home h1, .home h2:not(dialog h2), .facts b")].map((title) => {
      const style = getComputedStyle(title);
      return { grain: /worn-faint\.svg/.test(style.maskImage), filter: style.filter, stroke: parseFloat(style.webkitTextStrokeWidth), shadow: style.textShadow };
    }),
  );
  // The hero's title, five sections', the closing band's and three facts'.
  assert.deepEqual(seen, Array(10).fill({ grain: true, filter: "none", stroke: 0, shadow: "none" }));
  assert.ok(requests().some((url) => url.endsWith("/worn-faint.svg")), "the grain wasn't asked for");
  assert.ok(builtFiles().includes("worn-faint.svg"), "the grain isn't published");
});

test("the outcome buttons stand apart, and the reps-in-reserve numbers are larger than the text beside them", async () => {
  await visit(DESK);
  const seen = await site.run(() => {
    const [first, second] = [...document.querySelectorAll(".outcomes button")].map((button) => button.getBoundingClientRect());
    const size = (selector) => parseFloat(getComputedStyle(document.querySelector(selector)).fontSize);
    return { gap: second.left - first.right, chip: size(".rir button"), note: size(".rir .note") };
  });
  assert.ok(seen.gap >= 8, `the outcomes are ${seen.gap}px apart`);
  assert.ok(seen.chip >= seen.note * 1.2, `a chip's number is ${seen.chip}px beside ${seen.note}px text`);
});

test("the Logging section's example set is the one its clip logs: 50 kg for 8 reps", () => {
  const html = page("/");
  const set = html.slice(html.indexOf(">", html.indexOf('class="set"')) + 1, html.indexOf('<div class="rir'));
  assert.equal(set.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), "50 kg × 8 reps");
});

const text = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

test("the home page goes from its last section to the beta's band, with no privacy section: the policy is in the footer", () => {
  const html = page("/");
  const [main, footer] = [html.slice(html.indexOf("<h1"), html.indexOf('<footer class="site-footer')), html.slice(html.indexOf('<footer class="site-footer'))];
  assert.equal([...main.matchAll(/<h2\b[^>]*>/g)].filter(([tag]) => !tag.includes("invite-title")).length, 6, "five sections and the band");
  assert.doesNotMatch(main, /Your training stays on your phone|href="\/privacy\/"/);
  assert.match(footer, /<a\b[^>]*href="\/privacy\/"[^>]*>\s*Privacy policy/);
});

test("the home page leaves the processor to the install guide", () => {
  assert.doesNotMatch(text(page("/")), /64-bit|ARM/);
});

// Short on time ends in a Change for today that drops the day's last exercise (the app's SPEC,
// Check-in).
test("the home page's example Change cuts today's session short, leaving one exercise out", () => {
  const html = page("/");
  const change = html.slice(html.indexOf(">", html.indexOf('class="change"')) + 1, html.lastIndexOf("<p", html.indexOf('class="verdict"')));
  assert.equal(
    text(change.replace(/></g, "> <")).trim(),
    "Short on time. 50 minutes today. Today only: the day ends one exercise early. Left out Cable lateral raise, 3 sets The day About 60 minutes About 50 minutes",
  );
  assert.match(change, /<s\b[^>]*>About 60 minutes<\/s>/);
});

// The connector needs a Claude account, and a check-in in the app an Anthropic API key (the
// coaching docs).
test("the Coaching section says what each way to Claude needs, the Claude account first", () => {
  const html = page("/");
  const section = text(html.slice(html.indexOf('id="coaching"'), html.indexOf("</section>", html.indexOf('id="coaching"'))));
  assert.match(section, /Replan when the week changes\. Sore wrist, short evening, hotel gym\? Tell Claude, and it drafts the change: an exercise swapped, a day cut short, a lighter week\./);
  assert.match(section, /Ask in the Claude app with your Claude account, or in Overload Vector with an Anthropic API key/);
});

test("no words on the home page, nor of its pictures and labels, say 3D or mannequin", () => {
  const html = page("/").replace(/<(script|style)\b.*?<\/\1>/gs, "");
  const attributes = [...html.matchAll(/\s(?:alt|aria-label|title|content|data-load-words|data-say|data-why)="([^"]*)"/g)].map(([, words]) => words);
  // What the live phone's screen is called, whichever it shows.
  const screens = JSON.parse(html.match(/data-screens="([^"]*)"/)[1].replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&"));
  const said = [html.replace(/<[^>]+>/g, " "), ...attributes, ...Object.values(screens).map(({ alt }) => alt)];
  assert.deepEqual(said.join("\n").match(/.{0,40}(\b3-?D\b|mannequin).{0,40}/gi), null);
});

test("no style on the site is cyan, which a lit muscle was", () => {
  for (const path of builtFiles().filter((file) => /\.(css|html)$/.test(file))) {
    assert.doesNotMatch(read(path).toString("utf8"), /#1fd6f0|#0aa9c4|\bcyan\b/i, path);
  }
});

test("every --ov- token the site declares is used somewhere", () => {
  const built = builtFiles()
    .filter((file) => /\.(css|html)$/.test(file))
    .map((file) => read(file).toString("utf8"))
    .join("\n");
  const declared = [...new Set([...built.matchAll(/(--ov-[a-z0-9-]+)\s*:/g)].map(([, token]) => token))];
  assert.ok(declared.length > 20, `only ${declared.length} tokens`);
  assert.deepEqual(declared.filter((token) => !new RegExp(`var\\(\\s*${token}\\s*[,)]`).test(built)), []);
});

test("the search is on every page but the home page", () => {
  const header = (html) => html.slice(html.indexOf("<header"), html.indexOf("</header>"));
  assert.doesNotMatch(header(page("/")), /site-search/);
  assert.match(header(page("/faq/")), /site-search/);
  assert.match(header(page("/docs/logging/")), /site-search/);
});

test("each still phone is there in both themes, and described", () => {
  const stills = [...page("/").matchAll(/<img\b[^>]*\ssrc="\/_astro\/phone-([a-z-]+)-(light|dark)\.[^>]*>/g)].map(
    ([img, screen, theme]) => ({ screen, theme, alt: img.match(/\salt="([^"]*)"/)?.[1] ?? "" }),
  );
  // After the screens, Today again: it holds the live phone's place, where the canvas speaks for it.
  assert.deepEqual(stills.filter(({ theme }) => theme === "light").map(({ screen }) => screen), ["today", ...PICTURED, "today"]);
  for (let i = 0; i < stills.length; i += 2) assert.deepEqual(stills[i + 1], { ...stills[i], theme: "dark" });
  for (const { screen, alt } of stills.slice(0, -2)) assert.ok(alt.length >= 12, `${screen} isn't described`);
  assert.deepEqual(stills.slice(-2).map(({ alt }) => alt), ["", ""]);
});

test("each clip comes as a VP9 WebM of about 1 MB or less, and as an H.264 MP4 for a browser without VP9", () => {
  const screens = JSON.parse(page("/").match(/data-screens="([^"]*)"/)[1].replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&"));
  const played = Object.entries(screens).filter(([, { clip }]) => clip);
  assert.deepEqual(played.map(([screen]) => screen), CLIPS);
  for (const [screen, { clip }] of played) {
    for (const theme of ["light", "dark"]) {
      const webm = read(clip[theme].webm.slice(1));
      const mp4 = read(clip[theme].mp4.slice(1));
      assert.ok(webm.includes("V_VP9"), `${screen} ${theme}: the WebM isn't VP9`);
      assert.ok(webm.length <= 1.1e6, `${screen} ${theme}: the WebM is ${webm.length} bytes`);
      assert.ok(mp4.includes("avc1"), `${screen} ${theme}: the MP4 isn't H.264`);
    }
  }
});

test("the page for a wrong address has no phone", () => {
  const html = read("404.html").toString("utf8");
  assert.doesNotMatch(html, /home-stage|phone-still/);
  assert.match(html, /<h1[^>]*>\s*404\s*<\/h1>/);
});

let site;
before(async () => (site = await openSite()));
after(() => site?.close());

/** Opens the home page as a visitor with that window would, and returns what it asked for. */
async function visit({ width, height }, { route = "/", reducedMotion = false } = {}) {
  // Leave the page before changing the window, so the old one doesn't answer to the new window.
  await site.leave();
  await site.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await site.send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-color-scheme", value: "dark" },
      { name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" },
    ],
  });
  const asked = site.requests.length;
  await site.visit(route);
  return () => site.requests.slice(asked);
}

/** Whether any script the page asked for holds three.js. */
function askedForThree(requests) {
  return requests
    .map((url) => new URL(url).pathname.slice(1))
    .filter((path) => path.endsWith(".js"))
    .some((path) => read(path).toString("utf8").includes("THREE."));
}

/** The clips the page asked for. */
const clipsAskedFor = (requests) => requests.filter((url) => /\.(webm|mp4)$/.test(new URL(url).pathname));

const until = (what, test, ...args) =>
  site.run(
    async (what, test, args) => {
      const check = new Function(`return (${test})`)();
      for (let waited = 0; waited < 5000; waited += 50) {
        if (check(...args)) return true;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      throw new Error(`never: ${what}, at ${JSON.stringify({ ...document.querySelector(".home-stage")?.dataset, screens: undefined })}`);
    },
    what,
    String(test),
    args,
  );

const phoneShows = (screen) =>
  until(
    `the phone showing ${screen}`,
    (screen) => {
      const { dataset } = document.querySelector(".home-stage");
      return "ready" in dataset && dataset.screen === screen;
    },
    screen,
  );

const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const scrollTo = (selector) =>
  site.run((selector) => {
    if (selector) document.querySelector(selector).scrollIntoView({ block: "center", behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, selector);

const pickTheme = (value) =>
  site.run((value) => {
    const select = document.querySelector("starlight-theme-select select");
    select.value = value;
    select.dispatchEvent(new Event("change"));
  }, value);

/** The still phones in view, by file name, after giving a late script its chance to run. */
const stillsSeen = () =>
  site.run(async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const canvas = document.querySelector(".home-stage canvas");
    if (canvas?.getClientRects().length) throw new Error("the canvas is showing");
    return [...document.querySelectorAll(".phone-still img")]
      .filter((img) => img.getClientRects().length > 0)
      .map((img) => img.getAttribute("src").match(/phone-[a-z-]+/)[0]);
  });

/**
 * Scrolls a section to the view's foot ("end"), where it is whole in view as it comes up, or to
 * just under the header ("top").
 */
const bring = (screen, to) =>
  site.run(
    (screen, to) => {
      const section = document.querySelector(`.home [data-screen~="${screen}"]`);
      if (to === "end") return section.scrollIntoView({ block: "end", behavior: "instant" });
      const header = document.querySelector("header.header").offsetHeight;
      window.scrollBy({ top: section.getBoundingClientRect().top - header, behavior: "instant" });
    },
    screen,
    to,
  );

test("on a desk the phone shows each section's screen as the reader scrolls, and back again", async () => {
  const requests = await visit(DESK);
  await phoneShows("today");
  assert.ok(askedForThree(requests()), "three.js wasn't asked for");
  assert.deepEqual(clipsAskedFor(requests()), [], "a clip was asked for before its section");
  assert.deepEqual(await stillsSeen().catch(() => "the canvas"), "the canvas");

  for (const screen of SECTIONS) {
    // A section's first screen shows as it comes whole into view, its second by the time it has
    // reached the top.
    const second = await site.run((screen) => {
      const section = document.querySelector(`.home [data-screen~="${screen}"]`);
      return section.dataset.screen.split(" ").indexOf(screen) > 0;
    }, screen);
    await bring(screen, second ? "top" : "end");
    await phoneShows(screen);
  }
  // The phone is still pinned in view beside the last section. It takes the middle 0.74 of its
  // canvas (phone.js, FILL), which is itself taller than the view.
  const pinned = await site.run(() => {
    const { top, height } = document.querySelector(".home-stage").getBoundingClientRect();
    const header = document.querySelector("header.header").offsetHeight;
    return top + 0.13 * height >= header && top + 0.87 * height <= window.innerHeight;
  });
  assert.ok(pinned, "the phone has scrolled away");

  await scrollTo(`.home [data-screen~="${SECTIONS[0]}"]`);
  await phoneShows(SECTIONS[0]);
  await scrollTo(null);
  await phoneShows("today");
});

test("a section whole in view reads beside its own screen, also while it is low in the view", async () => {
  await visit(HIGH_DESK);
  await phoneShows("today");
  await bring(SECTIONS[0], "end");
  const whole = await site.run((screen) => {
    const { top, bottom } = document.querySelector(`.home [data-screen~="${screen}"]`).getBoundingClientRect();
    return { underHeader: top - document.querySelector("header.header").offsetHeight, overFoot: window.innerHeight - bottom };
  }, SECTIONS[0]);
  assert.ok(whole.underHeader >= 0 && whole.overFoot >= -1, `not whole in view: ${JSON.stringify(whole)}`);
  await phoneShows(SECTIONS[0]);
});

for (const [where, size] of [["a desk", DESK], ["a tall desk", HIGH_DESK]]) {
  test(`on ${where} a link to a section lands on its screen`, async () => {
    await visit(size);
    await phoneShows("today");
    await site.run(() => (location.hash = "#technique"));
    await pause(1500);
    assert.equal(await site.run(() => document.querySelector(".home-stage").dataset.screen), "mannequin");
  });
}

test("no section's words are dimmed, wherever the page is scrolled", async () => {
  await visit(DESK);
  await phoneShows("today");
  for (const selector of [null, ...SECTIONS.map((screen) => `.home [data-screen~="${screen}"]`)]) {
    await scrollTo(selector);
    await pause(500);
    const dimmed = await site.run(() =>
      [...document.querySelectorAll(".home .home-feature *")]
        .filter((element) => {
          for (let at = element; at; at = at.parentElement) if (getComputedStyle(at).opacity !== "1") return true;
          return false;
        })
        .map((element) => `${element.closest("section").id} ${element.tagName.toLowerCase()}`),
    );
    assert.deepEqual(dimmed, [], `at ${selector ?? "the top"}`);
  }
});

/** How bright the middle of the phone's screen is, 0 to 255. */
async function screenBrightness() {
  const { pixels, width, height } = await seeStage();
  const middle = { left: Math.round(width / 2) - 40, top: Math.round(height / 2) - 40, width: 80, height: 80 };
  const { channels } = await sharp(await sharp(pixels, { raw: { width, height, channels: 3 } }).extract(middle).png().toBuffer()).stats();
  return (channels[0].mean + channels[1].mean + channels[2].mean) / 3;
}

/** Runs `body` on a page whose screens are first rewritten by `rewrite`, a function in the page. */
async function withScreens(rewrite, body) {
  const { identifier } = await site.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `new MutationObserver((_, observer) => {
      const stage = document.querySelector(".home-stage[data-screens]");
      if (!stage) return;
      observer.disconnect();
      const screens = JSON.parse(stage.dataset.screens);
      (${rewrite})(screens);
      stage.dataset.screens = JSON.stringify(screens);
    }).observe(document, { childList: true, subtree: true });`,
  });
  try {
    await visit(DESK);
  } finally {
    await site.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  }
  await body();
}

/** The live phone's side of the page as a visitor sees it now, under the header, as raw pixels. */
async function seeStage() {
  const box = await site.run(() => {
    const { left, width } = document.querySelector(".home-stage").getBoundingClientRect();
    const top = document.querySelector("header.header").offsetHeight;
    return { left: Math.round(left), top, width: Math.floor(width), height: window.innerHeight - top };
  });
  const { data } = await site.send("Page.captureScreenshot", { format: "png" });
  const pixels = await sharp(Buffer.from(data, "base64")).extract(box).removeAlpha().raw().toBuffer();
  return { pixels, width: box.width, height: box.height };
}

/** The share of two pictures' values that differ by more than a rounding's worth. */
function differing({ pixels: one }, { pixels: other }) {
  assert.equal(one.length, other.length, "the phone's side changed its size");
  let count = 0;
  for (let i = 0; i < one.length; i++) if (Math.abs(one[i] - other[i]) > 8) count++;
  return count / one.length;
}

test("the glass leaves a black screen black, but for the window it mirrors in a corner", async () => {
  // Every screen is a black picture, so whatever light the phone's screen shows is the glass's.
  const black = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==";
  await withScreens(`(screens) => { for (const screen of Object.values(screens)) { screen.light = screen.dark = "${black}"; delete screen.clip; } }`, async () => {
    await phoneShows("today");
    await pickTheme("dark");
    await bring("progress", "end");
    await phoneShows("progress");
    await pause(600);
    assert.ok((await screenBrightness()) < 4, `the middle of a black screen is ${await screenBrightness()} bright`);
    // Over the screen's middle half, nearly every point is black, and the mirrored window is
    // a patch of clearly lighter ones with the rest left alone.
    const { pixels, width, height } = await seeStage();
    let [points, lifted, lit] = [0, 0, 0];
    for (let y = Math.round(height * 0.12); y < height * 0.8; y++) {
      for (let x = Math.round(width * 0.3); x < width * 0.78; x++) {
        const value = pixels[(y * width + x) * 3];
        points++;
        if (value > 8) lifted++;
        if (value > 30) lit++;
      }
    }
    assert.ok(lifted / points < 0.12, `the glass lightens ${Math.round((lifted / points) * 100)}% of a black screen's middle`);
    assert.ok(lit / points > 0.005, `the glass mirrors nothing: ${lit} lit points`);
  });
});

test("the phone turns into place as the scroll begins, then stands still through every change of screen", async () => {
  // Every screen is given Today's picture, so whatever changes on the phone's side is the phone
  // moving, not its screen.
  await withScreens(
    (screens) => {
      for (const name in screens) screens[name] = screens.today;
    },
    async () => {
      // Without the big mark and the end of the name behind the phone, which scroll away with
      // the top of the page.
      await site.run(() => (document.head.appendChild(document.createElement("style")).textContent = ".mark-big, .hero h1 { visibility: hidden }"));
      await phoneShows("today");
      await pause(700);
      const opening = await seeStage();
      await site.run(() => window.scrollTo({ top: window.innerHeight / 4, behavior: "instant" }));
      await pause(700);
      const placed = await seeStage();
      assert.ok(differing(opening, placed) > 0.005, "the phone didn't turn");

      const seen = new Set();
      // The last section at its foot only: beyond that the phone rides up with the end of the page.
      for (const screen of SECTIONS) {
        for (const to of screen === SECTIONS.at(-1) ? ["end"] : ["end", "top"]) {
          await bring(screen, to);
          // Through the change of screen, and after it.
          for (const wait of [60, 100, 100, 100, 100, 500]) {
            await pause(wait);
            const moved = differing(placed, await seeStage());
            assert.ok(moved < 0.001, `the phone moved at ${screen}, ${to}: ${moved}`);
          }
          seen.add(await site.run(() => document.querySelector(".home-stage").dataset.screen));
        }
      }
      assert.deepEqual([...seen].filter((screen) => screen !== "today"), SECTIONS, "the screens didn't all come");
    },
  );
});

test("a new screen fades in over the old one", async () => {
  // The page's frames are told an eighth of the time, so the fade lasts long enough to be seen.
  const { identifier } = await site.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `{
      const frame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (draw) => frame((now) => draw(now / 8));
    }`,
  });
  try {
    // Today black and the first section's screen white, so a frame between them is neither.
    await withScreens(
      (screens) => {
        for (const [name, colour] of [["today", "black"], ["new-program", "white"]]) {
          const canvas = Object.assign(document.createElement("canvas"), { width: 64, height: 142 });
          const pen = canvas.getContext("2d");
          pen.fillStyle = colour;
          pen.fillRect(0, 0, 64, 142);
          screens[name].dark = screens[name].light = canvas.toDataURL();
        }
      },
      async () => {
        await pickTheme("dark");
        await site.run(() => window.scrollTo({ top: window.innerHeight / 4, behavior: "instant" }));
        await phoneShows("today");
        await pause(700);
        await bring("new-program", "end");
        const levels = [];
        for (const started = Date.now(); Date.now() - started < 3500; ) levels.push(Math.round(await screenBrightness()));
        assert.ok(levels.at(-1) > 215, `the new screen never arrived: ${levels.join(" ")}`);
        assert.ok(levels.some((level) => level > 70 && level < 200), `no frame between the two: ${levels.join(" ")}`);
      },
    );
  } finally {
    await site.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  }
});

/** How much of the phone's side changes over `milliseconds`. */
async function changeOver(milliseconds) {
  const before = await seeStage();
  await pause(milliseconds);
  return differing(before, await seeStage());
}

const playing = (screen) =>
  until(
    `the phone playing ${screen ?? "nothing"}`,
    (screen) => (document.querySelector(".home-stage").dataset.playing ?? null) === screen,
    screen,
  );

test("a section with a clip plays it on the phone while it is current, and stops it when another takes over", async () => {
  await visit(DESK);
  await phoneShows("today");
  for (const theme of ["dark", "light"]) {
    await pickTheme(theme);
    for (const screen of CLIPS) {
      await bring(screen, "end");
      await phoneShows(screen);
      await playing(screen);
      assert.ok((await changeOver(1500)) > 0.002, `${screen} in ${theme} stood still`);
      // Progression has no clip: the phone shows its still, and nothing plays.
      await bring("progress", "end");
      await phoneShows("progress");
      await playing(null);
      await pause(500);
      assert.ok((await changeOver(1500)) < 0.0005, `the phone kept moving after ${screen} in ${theme}`);
    }
  }
});

test("each clip lasts 4 to 8 s, or up to 12 with screens to read, and its last frame leads into its first as one frame leads into the next", async () => {
  await visit(DESK);
  const clips = await site.run(async () => {
    const screens = JSON.parse(document.querySelector(".home-stage").dataset.screens);
    const seen = {};
    for (const [screen, { clip }] of Object.entries(screens)) {
      for (const [theme, { webm }] of Object.entries(clip ?? {})) {
        const video = Object.assign(document.createElement("video"), { muted: true, preload: "auto", src: webm });
        await new Promise((resolve, reject) => {
          video.addEventListener("canplaythrough", resolve, { once: true });
          video.addEventListener("error", () => reject(new Error(`${webm} didn't load`)), { once: true });
        });
        const pen = Object.assign(document.createElement("canvas"), { width: 160, height: 357 }).getContext("2d", { willReadFrequently: true });
        const frameAt = async (time) => {
          video.currentTime = time;
          await new Promise((resolve) => video.addEventListener("seeked", resolve, { once: true }));
          pen.drawImage(video, 0, 0, 160, 357);
          return pen.getImageData(0, 0, 160, 357).data;
        };
        // The share of values that differ by more than a rounding's worth.
        const apart = (one, other) => {
          let count = 0;
          for (let i = 0; i < one.length; i += 4) for (let c = 0; c < 3; c++) if (Math.abs(one[i + c] - other[i + c]) > 12) count++;
          return count / ((one.length / 4) * 3);
        };
        const first = await frameAt(0);
        const second = await frameAt(1 / 30);
        const last = await frameAt(video.duration - 1 / 60);
        // How long each stretch lasts in which nothing on the screen changes, looked at every tenth of a second.
        const stills = [];
        if (screen === "check-in") {
          let [before, since] = [first, 0];
          for (let time = 0.1; time < video.duration; time += 0.1) {
            const now = await frameAt(time);
            if (apart(before, now) > 0.0005) {
              stills.push(time - 0.1 - since);
              since = time;
            }
            before = now;
          }
          stills.push(video.duration - since);
        }
        seen[`${screen} ${theme}`] = { duration: video.duration, seam: apart(last, first), step: apart(first, second), stills };
      }
    }
    return seen;
  });
  assert.deepEqual(Object.keys(clips).sort(), CLIPS.flatMap((screen) => [`${screen} dark`, `${screen} light`]).sort());
  for (const [name, { duration, seam, step, stills }] of Object.entries(clips)) {
    // Coaching's has a question and a proposed Change to read, and Coach to come back to: each
    // stands still long enough to, which takes the clip past 8 s.
    const reading = name.startsWith("check-in");
    assert.ok(duration >= 4 && duration <= (reading ? 12 : 8), `${name} lasts ${duration} s`);
    if (reading) {
      const longest = stills.sort((a, b) => b - a).slice(0, 3).map((still) => Math.round(still * 10) / 10);
      assert.ok(longest[0] >= 2.6 && longest[1] >= 2.1 && longest[2] >= 0.7, `${name} holds its screens for ${longest} s`);
    }
    assert.ok(seam <= step + 0.002, `${name} jumps at its loop: ${seam} of the values change, against ${step} from one frame to the next`);
  }
});

test("the picture holding the phone's place stays until the model has a screen to show", async () => {
  await site.send("Network.setBlockedURLs", { urls: ["*shot-*"] });
  try {
    await visit(DESK);
    await pause(2500);
    const seen = await site.run(() => ({
      model: getComputedStyle(document.querySelector(".home-stage canvas")).opacity,
      picture: [...document.querySelectorAll(".home-stage img")]
        .filter((img) => img.getClientRects().length)
        .map((img) => getComputedStyle(img).opacity),
    }));
    assert.deepEqual(seen, { model: "0", picture: ["1"] });
  } finally {
    await site.send("Network.setBlockedURLs", { urls: [] });
  }
});

test("a clip on the phone has the colours of its first frame's still, in both themes", async () => {
  const brightness = async (theme, clips) => {
    if (!clips) await site.send("Network.setBlockedURLs", { urls: ["*.webm", "*.mp4"] });
    try {
      await visit(DESK);
      await pickTheme(theme);
      await phoneShows("today");
      // Logging, whose opening changes no more than a few digits.
      await bring("logging", "end");
      await phoneShows("logging");
      if (clips) await playing("logging");
      await pause(700);
      return screenBrightness();
    } finally {
      await site.send("Network.setBlockedURLs", { urls: [] });
    }
  };
  for (const theme of ["dark", "light"]) {
    const still = await brightness(theme, false);
    const played = await brightness(theme, true);
    assert.ok(Math.abs(played - still) < 12, `${theme}: the still ${still}, the clip ${played}`);
  }
});

for (const [where, size] of [["a desk", DESK], ["a window taller than wide", NARROW_DESK]]) {
  test(`on ${where} the picture holding the phone's place is the phone as the page first shows it`, async () => {
    await visit(size);
    for (const theme of ["dark", "light"]) {
      await pickTheme(theme);
      await phoneShows("today");
      await pause(700);
      // Shrunk, so that only where the phone stands and which way it faces count.
      const shrunk = async () => {
        const { pixels, width, height } = await seeStage();
        return { pixels: await sharp(pixels, { raw: { width, height, channels: 3 } }).resize(60).raw().toBuffer() };
      };
      const model = await shrunk();
      // The picture alone, as before the model had loaded.
      const hidden = await site.run(async () => {
        const style = document.head.appendChild(document.createElement("style"));
        style.id = "picture-alone";
        // At once: the picture's own fade would still be under way when it is looked at.
        style.textContent = ".home-stage canvas { visibility: hidden } .home-stage img { opacity: 1 !important; transition: none !important }";
        await Promise.all([...document.querySelectorAll(".home-stage img")].filter((img) => img.getClientRects().length).map((img) => img.decode()));
        return true;
      });
      assert.ok(hidden);
      await pause(300);
      const picture = await shrunk();
      await site.run(() => document.getElementById("picture-alone").remove());
      const apart = differing(model, picture);
      assert.ok(apart < 0.08, `${theme}: the picture and the model differ in ${apart} of the values`);
    }
  });
}

test("the phone stays where it is when the scroll begins", async () => {
  await visit(DESK);
  await phoneShows("today");
  const tops = [];
  for (const top of [0, 10, 60, 300]) {
    tops.push(
      await site.run((top) => {
        window.scrollTo({ top, behavior: "instant" });
        return Math.round(document.querySelector(".home-stage").getBoundingClientRect().top);
      }, top),
    );
  }
  assert.deepEqual(tops, tops.map(() => tops[0]));
});

test("the theme menu changes the phone's screen, both ways", async () => {
  await visit(DESK);
  await pickTheme("dark");
  await scrollTo('.home [data-screen="logging"]');
  await phoneShows("logging");
  const settle = () => pause(700);
  await settle();
  const dark = await screenBrightness();
  await pickTheme("light");
  await settle();
  const light = await screenBrightness();
  await pickTheme("dark");
  await settle();
  const darkAgain = await screenBrightness();
  assert.ok(dark < 90 && light > 170 && darkAgain < 90, `dark ${dark}, light ${light}, dark again ${darkAgain}`);
});

// The stills a visitor sees.
const STILLS = ["today", ...PICTURED];

test("a window made narrow while the phone is live goes to the stills, and back when widened", async () => {
  await visit(DESK);
  await phoneShows("today");
  await pickTheme("dark");
  await site.send("Emulation.setDeviceMetricsOverride", { ...POCKET, deviceScaleFactor: 1, mobile: false });
  assert.deepEqual(await stillsSeen(), STILLS.map((screen) => `phone-${screen}-dark`));
  await site.send("Emulation.setDeviceMetricsOverride", { ...DESK, deviceScaleFactor: 1, mobile: false });
  await until("the canvas back in view", () => document.querySelector(".home-stage canvas").getClientRects().length > 0);
});

for (const [who, open] of [
  ["a narrow window", () => visit(POCKET)],
  ["a visitor who asked for less motion", () => visit(DESK, { reducedMotion: true })],
  [
    "a browser without WebGL",
    async () => {
      const { identifier } = await site.send("Page.addScriptToEvaluateOnNewDocument", {
        source: `{
          const real = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
            return /webgl/.test(kind) ? null : real.call(this, kind, ...rest);
          };
        }`,
      });
      try {
        return await visit(DESK);
      } finally {
        await site.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
      }
    },
  ],
]) {
  test(`${who} gets the still phones in the picked theme, and no three.js or clip`, async () => {
    const requests = await open();
    await pickTheme("dark");
    assert.deepEqual(await stillsSeen(), STILLS.map((screen) => `phone-${screen}-dark`));
    await pickTheme("light");
    assert.deepEqual(await stillsSeen(), STILLS.map((screen) => `phone-${screen}-light`));
    assert.equal(askedForThree(requests()), false, "three.js was asked for");
    assert.deepEqual(clipsAskedFor(requests()), [], "a clip was asked for");
  });
}

test("pressing a reps-in-reserve chip marks it and says what it means", async () => {
  await visit(POCKET);
  const seen = await site.run(() => {
    const chips = [...document.querySelectorAll(".rir button")];
    const state = () => ({ pressed: chips.filter((chip) => chip.getAttribute("aria-pressed") === "true").map((chip) => chip.textContent), says: document.querySelector("#rir-say").textContent });
    const before = state();
    chips[0].click();
    return { before, after: state() };
  });
  assert.deepEqual(seen.before, { pressed: ["2"], says: "2 in reserve. Two more reps were possible." });
  assert.deepEqual(seen.after, { pressed: ["0"], says: "0 in reserve. That was the last rep possible." });
});

// The last session was done at 60 kg on a 20 kg bar, with plates of 20, 10, 5, 2.5 and 1.25 kg.
// Each load is worked out by hand: half of what is over the bar goes on each side. An asterisk
// marks a plate that wasn't on the bar last time. The app judges reps and reps in reserve together
// (SPEC, Progression), so each answer names both: at 2 in reserve, 8 reps tops the range, 6 or 7
// keeps the weight, and 4 or fewer is two short of 6.
const LOADS = [
  { said: "Every set: 8, with 2 in reserve", kg: "62.5", why: "Up one step.", side: ["20", "1.25*"], sum: "20 + 1.25" },
  { said: "6 or 7, with 2 in reserve", kg: "60", why: "The same weight, and one more rep.", side: ["20"], sum: "20" },
  { said: "4 or fewer, with 2 in reserve", kg: "57.5", why: "One step down, about 5% lighter.", side: ["10*", "5*", "2.5*", "1.25*"], sum: "10 + 5 + 2.5 + 1.25" },
];
// A plate's iron, per theme.
const IRON = { dark: "rgb(85, 85, 92)", light: "rgb(25, 25, 27)" };

/** The Progression card as it reads now: the next weight, why, and each end of the bar. */
const loadedBar = () =>
  site.run(() => {
    const end = (side) =>
      [...document.querySelectorAll(`.bar .plates.${side} i`)].map((plate) => `${plate.dataset.kg}${plate.classList.contains("fresh") ? "*" : ""}`);
    const box = (selector) => {
      const { left, right, top, bottom } = document.querySelector(selector).getBoundingClientRect();
      return [left, right, top, bottom].map(Math.round);
    };
    const [left, right] = ["left", "right"].map((side) => [...document.querySelectorAll(`.bar .plates.${side} i`)].map((plate) => plate.getBoundingClientRect()));
    const [leftEnd, rightEnd] = [box(".bar .plates.left"), box(".bar .plates.right")];
    return {
      pressed: [...document.querySelectorAll('.outcomes button[aria-pressed="true"]')].map((button) => button.textContent.trim()),
      kg: document.querySelector("#next-kg").textContent,
      why: document.querySelector(".why").textContent.trim().replace(/\s+/g, " "),
      left: end("left"),
      right: end("right"),
      // An end is as tall as its tallest plate, so it is placed by its sides and its middle.
      stand: { bar: box(".bar"), ends: [leftEnd, rightEnd].map(([from, to, top, bottom]) => [from, to, Math.round((top + bottom) / 4)]) },
      // How far the plates nearest the middle stand from their end's inner side, where its collar is,
      // and whether every plate keeps to its end.
      seated: [Math.round(leftEnd[1] - left.at(-1).right), Math.round(right[0].left - rightEnd[0])],
      within: left.every((plate) => plate.left >= leftEnd[0] - 1) && right.every((plate) => plate.right <= rightEnd[1] + 1),
      fills: [...document.querySelectorAll(".bar .plates.right i")].map((plate) => getComputedStyle(plate).backgroundColor),
    };
  });

for (const [where, size] of [["a phone", POCKET], ["a wide desk", WIDE_DESK]]) {
  test(`on ${where} saying how the last session went loads the bar for the next one, the bar itself standing still`, async () => {
    // Less motion, so no plate is on its way on when it is looked at.
    await visit(size, { reducedMotion: true });
    assert.deepEqual(
      await site.run(() => [...document.querySelectorAll(".outcomes button")].map((button) => button.textContent.trim())),
      LOADS.map(({ said }) => said),
    );
    for (const theme of ["dark", "light"]) {
      await pickTheme(theme);
      let first;
      // The first answer is picked as the page opens; the last time round comes back to it.
      for (const at of [0, 1, 2, 0]) {
        const { said, kg, why, side, sum } = LOADS[at];
        await site.run((at) => document.querySelectorAll(".outcomes button")[at].click(), at);
        const { stand, seated, within, fills, ...seen } = await loadedBar();
        assert.deepEqual(seen, {
          pressed: [said],
          kg,
          why: `${why} A 20 kg bar with ${sum} kg on each side, from your gym's plates.`,
          left: [...side].reverse(),
          right: side,
        });
        // Only a plate that adds weight is the signal.
        assert.deepEqual(fills, side.map((plate) => (plate.endsWith("*") && Number(kg) > 60 ? SIGNAL[theme] : IRON[theme])));
        first ??= { stand, seated };
        assert.deepEqual({ stand, seated }, first, `the bar moved at ${said}`);
        assert.ok(within, `a plate runs off its end at ${said}`);
      }
    }
  });
}

test("Technique lists the muscles of a barbell bench press as the app names them: the main ones, then the rest", () => {
  const html = page("/");
  const list = html.slice(html.indexOf('class="muscles'), html.indexOf("</ul>", html.indexOf('class="muscles')));
  assert.match(list, /aria-label="The muscles a barbell bench press works"/);
  const muscles = [...list.matchAll(/<li([^>]*)>([^<]*)<\/li>/g)].map(([, set, name]) => (/class="main"/.test(set) ? `${name}*` : name));
  assert.deepEqual(muscles, ["Chest*", "Front delts*", "Triceps*", "Forearms", "Side delts"]);
});

// The main muscle's dot as red, green and blue out of 255, however the browser writes it.
const dot = () =>
  site.run(() => {
    const colour = getComputedStyle(document.querySelector(".muscles li.main"), "::before").backgroundColor;
    const parts = colour.match(/[\d.]+/g).slice(0, 3).map(Number);
    return (colour.startsWith("color(") ? parts.map((part) => Math.round(part * 255)) : parts).join(" ");
  });
const ORANGE = { dark: "236 114 65", light: "224 82 24" };
// A lit muscle is the orange of the app's lit muscles in the clip beside it, not the signal.
const MUSCLE = { dark: "240 124 29", light: "232 119 25" };

test("without the live phone Technique's muscles are lit in the app's muscle orange, with no switch, beside the still of them", async () => {
  assert.doesNotMatch(page("/"), /id="layer"|class="switch/);
  await visit(POCKET);
  for (const theme of ["dark", "light"]) {
    await pickTheme(theme);
    assert.deepEqual((await stillsSeen()).filter((still) => /mannequin|muscles/.test(still)), [`phone-muscles-${theme}`]);
    assert.equal(await dot(), MUSCLE[theme]);
  }
});

test("a helping muscle's dot is the main one's orange made paler, as the app fades a lower share, never greyer", async () => {
  await visit(POCKET);
  // The app's fade: a helping muscle runs 45% of 0.45 of the way from the orange to white.
  for (const [theme, paler] of [["dark", [243, 151, 75]], ["light", [237, 147, 72]]]) {
    await pickTheme(theme);
    // The dot eases to the theme's colour.
    await pause(500);
    const helping = await site.run(() => {
      const colour = getComputedStyle(document.querySelector(".muscles li:not(.main)"), "::before").backgroundColor;
      const parts = colour.match(/[\d.]+/g).slice(0, 3).map(Number);
      return colour.startsWith("color(") ? parts.map((part) => Math.round(part * 255)) : parts;
    });
    for (const [at, value] of helping.entries()) assert.ok(Math.abs(value - paler[at]) <= 1, `${theme}: ${helping} is not within one of ${paler}`);
  }
});

test("on the live phone Technique's muscles light while the clip shows them lit, and dim while it doesn't", async () => {
  await visit(DESK);
  await phoneShows("today");
  // The list changes at once, so each look finds it wholly lit or wholly dim.
  await site.run(() => {
    document.head.append(Object.assign(document.createElement("style"), { textContent: ".muscles li::before { transition: none !important }" }));
  });
  for (const theme of ["dark", "light"]) {
    await pickTheme(theme);
    await bring("mannequin", "end");
    await phoneShows("mannequin");
    await playing("mannequin");
    // Two loops, looked at as often as a look takes: how orange the phone's side is, and
    // whether the list is lit.
    const looks = [];
    for (const end = Date.now() + 17000; Date.now() < end; await pause(60)) {
      const [{ pixels }, colour] = await Promise.all([seeStage(), dot()]);
      let orange = 0;
      for (let i = 0; i < pixels.length; i += 3) if (pixels[i] > 180 && pixels[i + 1] > 60 && pixels[i + 1] < 200 && pixels[i + 2] < 110 && pixels[i] - pixels[i + 2] > 100) orange++;
      // With the layer off the phone's side has no orange at all; lit, a pressing arm hides some of it.
      looks.push({ onPhone: orange > 20, onList: colour === MUSCLE[theme] });
    }
    // A look takes a moment, so the two may differ in a look beside a change, and never between.
    const steady = looks.filter((look, at) => at > 0 && looks[at - 1].onPhone === look.onPhone && looks[at + 1]?.onPhone === look.onPhone);
    const [lit, dim] = [steady.filter(({ onPhone }) => onPhone), steady.filter(({ onPhone }) => !onPhone)];
    assert.ok(lit.length >= 3 && dim.length >= 3, `${theme}: of ${looks.length} looks, the clip was steadily lit in ${lit.length} and dim in ${dim.length}`);
    const apart = steady.filter(({ onPhone, onList }) => onPhone !== onList).length;
    assert.equal(apart, 0, `${theme}: the list and the clip differed in ${apart} of ${steady.length} steady looks`);
    // Away from Technique the list is lit again.
    await bring("progress", "end");
    await playing(null);
    assert.equal(await dot(), MUSCLE[theme]);
  }
});

test("what you press is drawn as the app draws its buttons: 8 px of rounding, no stepped corner, the signal for the primary action", async () => {
  await visit(DESK);
  for (const [theme, tonal] of [["dark", "68 68 74"], ["light", "226 226 230"]]) {
    await pickTheme(theme);
    const seen = await site.run(() => {
      const rgb = (colour) => {
        const parts = colour.match(/[\d.]+/g).slice(0, 3).map(Number);
        return (colour.startsWith("color(") ? parts.map((part) => Math.round(part * 255)) : parts).join(" ");
      };
      const look = (selector) => {
        const style = getComputedStyle(document.querySelector(selector));
        return { fill: rgb(style.backgroundColor), ink: rgb(style.color), round: style.borderTopLeftRadius, cut: style.clipPath, weight: style.fontWeight };
      };
      return { go: look(".hero .ov-go"), alt: look(".hero .ov-alt"), picked: look('.outcomes button[aria-pressed="true"]'), chip: look(".rir button").round };
    });
    assert.deepEqual(seen.go, { fill: ORANGE[theme], ink: "17 17 17", round: "8px", cut: "none", weight: "500" });
    assert.deepEqual(seen.alt, { fill: tonal, ink: theme === "dark" ? "242 242 244" : "25 25 27", round: "8px", cut: "none", weight: "500" });
    assert.deepEqual([seen.picked.round, seen.picked.cut, seen.chip], ["8px", "none", "8px"]);
  }
});

test("the Coaching card's Accept is drawn as the app draws it: the theme's orange, near-black words, modest rounding", async () => {
  await visit(POCKET);
  for (const theme of ["dark", "light"]) {
    await pickTheme(theme);
    const seen = await site.run(() => {
      const accept = document.querySelector(".change .verdict span:last-child");
      const style = getComputedStyle(accept);
      const rgb = (colour) => {
        const parts = colour.match(/[\d.]+/g).slice(0, 3).map(Number);
        return (colour.startsWith("color(") ? parts.map((part) => Math.round(part * 255)) : parts).join(" ");
      };
      return { words: accept.textContent, fill: rgb(style.backgroundColor), ink: rgb(style.color), round: parseFloat(style.borderTopLeftRadius) / accept.offsetHeight };
    });
    assert.deepEqual({ ...seen, round: undefined }, { words: "Accept", fill: ORANGE[theme], ink: "17 17 17", round: undefined });
    assert.ok(seen.round > 0.1 && seen.round < 0.3, `its corners are ${seen.round} of its height`);
  }
});

test("the reps-in-reserve row is drawn in the app's colours: each choice outlined in its colour, the picked one filled", async () => {
  await visit(DESK);
  // The app's rirOutlineColor, rirNumberColor, rirFillColor and rirFilledInk, for 0, 1, the picked 2 (its rim is its fill) and 3.
  const APP = {
    dark: { rims: ["217 100 91", "224 168 78", "224 168 78", "107 175 169"], open: "244 225 194", fill: "224 168 78", on: "17 17 17" },
    light: { rims: ["213 84 74", "170 116 30", "125 85 22", "74 137 131"], open: "125 85 22", fill: "125 85 22", on: "255 255 255" },
  };
  for (const theme of ["dark", "light"]) {
    await pickTheme(theme);
    const seen = await site.run(() => {
      const rgb = (colour) => {
        const parts = colour.match(/[\d.]+/g).slice(0, 3).map(Number);
        return (colour.startsWith("color(") ? parts.map((part) => Math.round(part * 255)) : parts).join(" ");
      };
      const chips = [...document.querySelectorAll(".rir button")].slice(0, 4).map((chip) => getComputedStyle(chip));
      return { rims: chips.map((style) => rgb(style.borderTopColor)), open: rgb(chips[1].color), fill: rgb(chips[2].backgroundColor), on: rgb(chips[2].color) };
    });
    assert.deepEqual(seen, APP[theme]);
  }
});

test("the closing band and the big mark's lit face are the theme's one signal orange: lighter on the dark theme, deeper on the light one", async () => {
  await visit(DESK);
  for (const [theme, signal] of Object.entries(ORANGE)) {
    await pickTheme(theme);
    const seen = await site.run(() => {
      const rgb = (colour) => {
        const parts = colour.match(/[\d.]+/g).slice(0, 3).map(Number);
        return (colour.startsWith("color(") ? parts.map((part) => Math.round(part * 255)) : parts).join(" ");
      };
      const band = getComputedStyle(document.querySelector(".home-cta"));
      return { band: rgb(band.backgroundColor), words: rgb(band.color), mark: rgb(getComputedStyle(document.querySelector(".mark-big .right")).fill) };
    });
    assert.deepEqual(seen, { band: signal, words: "17 17 17", mark: signal });
  }
});

test("a window made narrow while the clip shows the muscles dim has them lit beside the still", async () => {
  await visit(DESK);
  await phoneShows("today");
  await bring("mannequin", "end");
  await until("the clip showing its muscles dim", () => document.querySelector(".home-stage").hasAttribute("data-unlit"));
  await site.send("Emulation.setDeviceMetricsOverride", { ...POCKET, deviceScaleFactor: 1, mobile: false });
  await until("the stills", () => document.querySelector(".home-stage canvas").getClientRects().length === 0);
  await pause(500);
  assert.equal(await dot(), MUSCLE[await site.run(() => document.documentElement.dataset.theme)]);
});

for (const [where, size, behind] of [["a desk", DESK, ".home-stage"], ["a phone", POCKET, ".hero .phone-still img"]]) {
  test(`on ${where} the big mark stands behind the phone the page opens with`, async () => {
    await visit(size);
    const seen = await site.run((behind) => {
      const box = (element) => element.getBoundingClientRect();
      const mark = [...document.querySelectorAll(".mark-big")].filter((mark) => mark.getClientRects().length);
      const phone = [...document.querySelectorAll(behind)].find((phone) => phone.getClientRects().length);
      const [m, p] = [box(mark[0]), box(phone)];
      // The phone's middle lies on the mark.
      const [x, y] = [p.left + p.width / 2, p.top + p.height / 2];
      return { marks: mark.length, behind: m.left < x && x < m.right && m.top < y && y < m.bottom };
    }, behind);
    assert.deepEqual(seen, { marks: 1, behind: true });
  });
}
