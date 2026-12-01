# overloadvector.com

The website of Overload Vector, a strength-training app for Android: its home page, user docs, FAQ,
privacy policy and contact page. It is built with [Astro Starlight](https://starlight.astro.build/)
and published on GitHub Pages.

## Working on it

Needs Node 22.23.4 or newer.

```sh
npm ci
npm run dev       # http://localhost:4321, without search
npm run build     # into dist/, with the search index
npm test          # checks the built site, in a headless Chrome too (set CHROME to choose one)
npm run preview   # serves dist/, search included
npm run stills    # redraws the home page's still phones (The home page)
npm run clips     # makes one of the phone's clips from a screen recording (Clips)
```

## The logo

The favicon and the social preview are generated in the app's repository
(`villekivela/overloadvector`, `brand/README.md`) and copied here. Never edit them here: regenerate
them there with `python3 -I tools/brand/brand.py`, then copy its `brand/site/` files over:

| From `brand/site/` | To |
| --- | --- |
| `favicon.svg`, `favicon.ico` | `public/` |
| `social-1200x630.png` | `public/social.png` |

The header and the footer draw the mark themselves (`src/components/Mark.astro`), in the text's
colour, beside the name in Mona Sans capitals. Running text says Overload Vector.

## The look

`src/styles/graphite.css` holds the look, as `--ov-` variables that Starlight's own are set from:
the app's Graphite greys, dark and light, and one signal colour, an orange with `#111` on it:
`#ec7241` on the dark theme and the deeper `#e05218` on the light one (owner, 2026-11-28). The
signal is for the primary action and "you are here", and on the home page for three more things:
the hero's "every week" (owner, 2026-12-01, the one orange words), the pictured **Accept** on
Coaching's card, which is the app's own primary button, and the plate Progression's bar gains. A lit
muscle (`--ov-muscle`) is the app's own muscle orange, as in the clip beside it, and a helping
muscle is that orange made paler, as the app fades a lower share. Reps-in-reserve chips keep the
app's colours: a choice outlined in its colour, the picked one filled. The bar's plates are iron
(`--ov-plate`) on a steel bar (`--ov-steel`).

Nothing on the home page between its header and footer has a border, as nothing in the app has:
fills and space separate things (owner, 2026-12-01). The invite pop-up keeps its rims. The reps-in-reserve chips' coloured outlines are the app's own, and the one line drawn
is the bar under each block's name in Program's grid, over the weeks it spans. A section's link to
the docs keeps its underline in the signal.

What you press is drawn as the app draws its buttons (owner, 2026-11-28): 8 px of rounding, the
label in Inter Medium, the primary action in the signal under near-black words (the app's deeper
orange `#e05218` on the light theme) and the one beside it in the app's tonal grey. A picked answer
in Progression is filled in the app's ink, as the app fills a picked choice. On the orange closing
band the primary action is the ink button and the other is tonal, a shade darker than the band on
the dark theme and a shade lighter on the light one, where darker would fail AA; while the beta takes
no requests it has no primary one. The closing band itself and the big mark behind the phone keep the
mark's stepped corner.

Both themes meet WCAG AA, which `test/contrast.test.mjs` checks on the home page, two docs pages,
the FAQ and the privacy policy: text at 4.5:1, large text and whatever tells a control's state (a
rim, a line or a picked answer's fill) at 3:1. `test/home.test.mjs` checks the closing band's
buttons too, and its second one under the pointer.
Orange text smaller than large would fail on the light theme: darken `--ov-signal-ink` there if a
page ever needs it.

Every page has the site's own header (`src/components/Header.astro`): the mark and the name, Docs
and FAQ, Starlight's search on every page but the home page, and Starlight's theme menu. The docs,
the FAQ and the other reading pages are Starlight's, with its sidebar and its list of the page's
headings, restyled in `graphite.css`.

## The pages

| Page | File |
| --- | --- |
| Home | `src/components/Home.astro`, then `src/content/docs/index.mdx` |
| User docs, `/docs/…` | `src/content/docs/docs/` |
| FAQ, contact, privacy policy | `src/content/docs/faq.md`, `contact.md`, `privacy.md` |

Write for users, in plain English, from the app as it is. The site speaks as Overload Vector and to
"you". Only the privacy policy says "we", and only the FAQ's questions say "I"; `test/wording.test.mjs`
checks that, and that no page joins a sentence with a dash. A new page goes in the sidebar
(`astro.config.mjs`) and in `test/pages.mjs`.

`/privacy/` is the app's privacy policy: its address must not change. Keep its date current.

### The home page

`src/components/Home.astro` is the whole home page: the hero ("Lift heavier every week", then the
pitch), three facts, what the app does, section by section, beside one phone, and the closing band.
That band offers the beta, or says it is invite only in a build that takes no requests (The beta
invite). The privacy policy is linked from the footer. `index.mdx` only gives the page its title and
description. On a narrow screen the hero's title fits its column.

At every desktop size the end of "heavier" runs a little behind the phone (owner, 2026-12-01).
`Home.astro` sets the second line's indent from where the phone's side stands (`--phone`, one sum
for the live phone and one for the still), and on a very wide window moves the whole title along.
Those sums follow the grid, the phone's size (`phone.js`, `FILL`) and its opening pose, so change
them with it. `test/home.test.mjs` looks at which letters the phone covers, from 960 by 600 to an
ultrawide window.

Each section reads straight down, in every layout: its title (Plan it, Log it, Nail it, Add it,
Bend it), a paragraph that opens with the main point in ink, three points, an example in a card as
wide as the text, and a link to the docs. The examples are small working models drawn by the page:
Program's 12 weeks in two blocks, Logging's set and its reps-in-reserve chips, Technique's muscles,
Progression's bar loaded for next time, and Coaching's proposed Change. They show made-up training,
and read whole without JavaScript.

Their claims and numbers are the app's, from its `SPEC.md` and
`docs/research/program-generator.md`: the program setup writes (§14.9), the progression rule, a
load worked out on a 20 kg bar, Android 8.0 or newer, and what each way to Claude needs. Check them
there when you change one. The page's words and pictures don't say "3D" or "mannequin" (owner,
2026-12-01); `test/home.test.mjs` checks that.

On a wide screen the phone is a 3D model drawn with three.js (`src/phone/`): it opens turned a
little further away, turns into place, slightly side on, over the first quarter of a view of
scroll, and from there on stands still, pinned, while each section's screen crossfades onto it as
the section reaches the middle of the view. Logging, Technique and Coaching play a clip of the app
there instead (Clips). Every section's words read at full strength. Behind the phone, at the top of
the page, stands the mark, as big as the window allows.
`phone.js` is the model, a Pixel 10 Pro's shape built from plain geometry, with no maker's logo and
nothing downloaded, and holds its two poses. `story.js` says what the phone shows at a scroll
position, how long its turn takes and where a section takes the screen, and `stage.js` drives the
model from it.

A narrow screen, a visitor who asked for less motion and a browser without WebGL get a still of the
same phone with each section instead, under it on a narrow screen and beside it on a wide one, and
never load three.js. Technique's still is the mannequin with its muscles lit, as the list beside it is. The stills are in `src/assets/phone/`,
drawn from the model by `npm run stills` (it needs Chrome, as the tests do). Run it after changing
the model, a pose or a screenshot the home page shows, and commit what it draws. Today's still stands
as the page opens, and holds the live phone's place until the model has loaded; the others stand as
it rests.

### The beta invite

`src/components/Invite.astro` is the pop-up that asks for a beta invite: the Google account address
a visitor uses on Play and, if they like, a name, sent to `POST /invite-requests` on the app's api
(the app repository's `SPEC.md`, Distribution). It is on the home page only in a build that names
that api in `PUBLIC_INVITE_API`, and then both **Get the beta** buttons open it; without its script
the opening one leads to the closing band and the band's to the contact page. A build that names none
says **Invite only for now** on its closing band and sends nothing.

`.env.production` names the prod stage's api, so `npm run build` builds the live form; removing that
file closes the beta to requests again, and then the tests that expect the form move back.
`npm run dev` names none. To try the form against the dev stage, which lets a browser send it from
`http://localhost:4321` alone:

```sh
PUBLIC_INVITE_API=<the dev stage's ApiUrl> npm run dev
```

`test/invite.test.mjs` builds the site twice more: into `dist-invite/`, naming a stand-in api, and
into `dist-closed/`, naming none.

### Clips

`src/assets/clips/clip-<screen>-<theme>.webm`, `.mp4` and `.png`: what the live phone plays for a
screen, in place of its still. Muted and looping, a clip plays from its start whenever its section
becomes the current one, and pauses when another takes over. The `.png` is its first frame, which
the phone shows until the clip plays. The stills never load a clip.

Each is 4 to 8 s, and the WebM about 1 MB or less; `npm test` checks both, and that each loop
doesn't jump. Coaching's is up to 12 s: the scripted coach answers at once, so its question and
its proposed Change are each stopped a second or two longer with `+<t>:<d>` (below), or the
clip looks sped up. The test checks they stand still long enough to read. Record a clip on an Android emulator with made-up training (as Screenshots), at a
font scale of 1, in demo mode with the clock at 12:00. Start the emulator with `-gpu host`: drawn in
software the mannequin gets a few frames a second, and its turn to the muscles, which eases frame by
frame, takes a quarter of a minute.

```sh
adb shell screenrecord --size 640x1428 --bit-rate 40000000 /sdcard/rec.mp4
```

Then cut it, with ffmpeg on your path:

```sh
npm run clips -- rec.mp4 <screen> <light|dark> <from s> <to s> [<x:y:w:h[:a:b]>]
```

A loop closes on itself: the recording comes back to where it began, and the cut ends a frame
before it gets there, so the clip's last frame is next to its first. Logging types a set's reps,
logs it, takes it back and clears the reps; Technique turns the muscles layer on and off over two
reps of 4 s, starting where the rep holds; and Coaching closes the check-in's proposal back to
Coach. An argument `+<t>:<d>` stops the clip at its second t for d seconds more; put t where the
screen stands still (Coaching's: `1.3 10.14 +3.55:0.8 +8.1:1.5` dark, `1.3 9.69 +3.4:1.2 +7.2:1.6`
light, from recordings that tap a second and a half after they start). Something that repeats, such as the mannequin's rep, is best cut
a whole number of repeats long, starting where it holds. The last argument keeps a part of the
screen (x, y, width and height in the clip's pixels) as it is in the first frame, for the session
clock, which only counts on; `:a:b` lets it go between the clip's seconds a and b, while the rest
timer takes its place. The script prints the seam beside a step from one frame to the next: a seam
well below the step will show. Retake both themes together, so that the section looks the same in
either.

A section with a clip puts only that on the live phone: Technique's clip shows its muscles, so the
live phone doesn't change to `muscles`, which the stills show.

The list of muscles beside Technique's clip lights and dims with the clip. `LIT` in
`src/components/Home.astro` holds, for each theme, the seconds between which that clip's muscles
are lit; `src/phone/stage.js` marks the stage `data-unlit` outside them, and the list is lit
whenever the clip isn't playing. After cutting the clip again, measure the two times again: write
the clip out frame by frame with `ffmpeg` (30 a second), find the first frame with the muscles
orange and the first without, and divide each frame's number by 30.

The coach's clip uses the scripted coach (Settings → Scripted coach, debug builds), never a real
key or account. No clip shows a technique video or any of its frames.

### The file format pages

`program-format.md` and `gym-format.md` are copies of the app's own notes, so don't edit them here.
When a note changes:

```sh
npm run formats -- <path to the app repo>
```

It stops if a note holds something only the app repo's readers can follow, or if words it rewrites
have changed: update `scripts/sync-formats.mjs` then.

### Screenshots

`src/assets/shots/shot-<screen>-light.png` and `-dark.png`, 640 px wide, from the app on an Android
emulator with made-up training. No real person's data, and nothing that shows a debug build.
`shot-muscles-*` is on no page: it is the screen of Technique's still phone, which
`npm run stills` draws from it.

A docs page places both, the light one first, inside `<div class="shots">`; the theme picked in the menu
shows its own:

```md
![What the screen shows](../../../assets/shots/shot-today-light.png)
![What the screen shows](../../../assets/shots/shot-today-dark.png)
```

## Fonts

Mona Sans, condensed to 75% at weight 800 and set in capitals, for the name, a reading page's title
and its sections' headings, and large figures; Knewave, a brush lettering set in capitals, for the
home page's titles and the facts' words, and for nothing else (owner, 2026-12-01); Inter for
everything else, smaller headings included (`src/styles/fonts.css`). They are served from this site,
never from a font service, and their licences are published beside them (`public/fonts/`) and
linked in the footer.

The brush titles are printed worn: `public/worn-faint.svg`, a grain used as a CSS mask, thins their
ink in specks and leaves the letters' edges clean. The bar's plates take it too. A mask paints
nothing outside its element's box, and this lettering runs past its lines, so each title's box has a
padding that its margin takes back. `test/home.test.mjs` fails if the hero's loses a pixel.

`src/assets/fonts/` holds them as woff2. Mona Sans is the app's one cut, whole, packed with
`woff2_compress`. Knewave is [Google Fonts' file](https://github.com/google/fonts/tree/main/ofl/knewave),
whole, packed the same way: don't subset it. Its licence reserves the name, and the OFL counts a
subset as a modified font, which may not use it
([FAQ 2.6](https://openfontlicense.org/ofl-faq/)). Inter's three weights are the app's files, which keep the hyphen proportional
under tabular figures, cut down to the letters the site can need:

```sh
pyftsubset inter-400.woff2 --flavor=woff2 --layout-features='*' --output-file=inter-400.woff2 \
  --unicodes="U+0020-007E,U+00A0-017F,U+2010-2027,U+2030-203A,U+20AC,U+2122,U+2190-2199,U+2212,U+2248,U+2260-2265,U+22EE,U+2713"
```

That is Basic Latin, Latin-1 and Latin Extended-A, the dashes, quotes and arrows, and a few signs.
`npm test` fails if a page draws any text in a font of the visitor's own, so a letter outside these
shows there. The app's ⋮ is the exception: Inter doesn't have it.

## Publishing

Push to `main`. The [Publish](.github/workflows/publish.yml) workflow builds the site, tests it and
deploys it to GitHub Pages. A pull request is built and tested, not deployed.

The repository's Pages settings hold the source (GitHub Actions) and the custom domain
(`overloadvector.com`), so no `CNAME` file is needed.

## DNS

The domain is registered at Porkbun, which hosts its DNS (Domain Management →
overloadvector.com → DNS). Porkbun adds the domain to the host field itself, so leave the host empty
for the apex.

### Records GitHub Pages needs

| Type | Host | Value |
| --- | --- | --- |
| A | *(empty)* | `185.199.108.153` |
| A | *(empty)* | `185.199.109.153` |
| A | *(empty)* | `185.199.110.153` |
| A | *(empty)* | `185.199.111.153` |
| AAAA | *(empty)* | `2606:50c0:8000::153` |
| AAAA | *(empty)* | `2606:50c0:8001::153` |
| AAAA | *(empty)* | `2606:50c0:8002::153` |
| AAAA | *(empty)* | `2606:50c0:8003::153` |
| CNAME | `www` | `villekivela.github.io` |

GitHub redirects `www.overloadvector.com` to `overloadvector.com`. The values are from GitHub's
[Managing a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

### Records to delete first

Porkbun's parking records:

| Type | Host | Value |
| --- | --- | --- |
| ALIAS | *(empty)* | `uixie.porkbun.com` |
| CNAME | `*` | `uixie.porkbun.com` |

The ALIAS would clash with the A and AAAA records. GitHub warns against a wildcard record, which
would let someone else publish a Pages site on a subdomain.

### Records to keep

- `CNAME mcp` and the `CNAME _….mcp` that points at `acm-validations.aws`: the app's Claude
  connector and its certificate.
- The `MX` records (`fwd1.porkbun.com`, `fwd2.porkbun.com`) and the `TXT` record starting
  `v=spf1`: they forward `support@overloadvector.com`.

### Afterwards

1. In the repository's **Settings → Pages**, wait for the DNS check to pass, then turn on
   **Enforce HTTPS**. GitHub can take up to a day to issue the certificate.
2. Optional, and recommended: verify the domain for the account (your GitHub **Settings → Pages →
   Add a domain**), which adds a `TXT` record at the host `_github-pages-challenge-villekivela` with
   the value GitHub shows.
