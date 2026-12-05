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
npm run preview   # serves dist/, search included
npm run stills    # redraws the home page's still phones (The home page)
npm run clips     # makes one of the phone's clips from a screen recording (Clips)
npm run smudges   # bakes the fingerprints on the phone's screen from their texture (Fingerprints)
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

The look follows the product's design system, which the app shares:
`docs/design/design-system.md` in `villekivela/overloadvector` (owner, 2026-12-02, #682). The site
is dark only: `src/components/ThemeProvider.astro` gives every page the dark theme, and there is no
theme menu.

`src/styles/graphite.css` holds the tokens, as `--ov-` variables that Starlight's own are set from:

- **Greys** with a trace of the lime's green: the page `#121311`, a band or card `#212221`, a
  hairline `#313331`, a control's rim `#727570`, secondary text `#878a85`, text `#e9eae7`.
- **One signal colour**, a lime, `#c5f36b`, with `#121311` on it. It fills the primary action
  (**Get the beta**), marks the one value being read on a figure (the next training day in
  Program's grid, the latest point on Measure's chart) and underlines a link. It is never a band
  or a surface, and never text.
- **Data colours** keep the app's meanings and appear only on a drawing of the thing itself:
  reps in reserve (`--ov-rir-0`, `-1`, `-3`), a weight that went up (`--ov-trend-up`), and a lit
  muscle (`--ov-muscle`, the lime; a helping muscle is that lime dimmed towards the unlit grey).
- **Spacing** steps by 4 (`--ov-s1` to `--ov-s9`), and rounding is 8 px for a control and 12 px
  for a surface.
- **Labels**: `.ov-label` is a measurement's label, in IBM Plex Mono capitals: a unit, an axis, a
  column head, what a figure shows. Never a sentence or a button. No section numbers, no eyebrow
  over a headline.

What you press is drawn as the app draws its buttons: 8 px of rounding, the label in Inter Medium,
the primary action in the signal under near-black words and the one beside it in a tonal grey.
Hairline rules divide sections; a card is for a figure only. The big mark keeps
the logo's stepped corner.

Contrast, measured: text on the page 15.4 : 1, the words on the signal 14.6 : 1, secondary text
5.3 : 1 on the page and 4.5 : 1 on a band, a control's rim 4.0 : 1.

Every page has the site's own header (`src/components/Header.astro`): the mark and the name,
Product, Docs and FAQ, Starlight's search on every page but the home page, and **Get the beta**.
The docs, the FAQ and the other reading pages are Starlight's, with its sidebar and its list of
the page's headings, restyled in `graphite.css`.

The site has no tests (owner, 2026-12-02): it is judged by eye, in a browser.

## The pages

| Page | File |
| --- | --- |
| Home | `src/components/Home.astro`, then `src/content/docs/index.mdx` |
| User docs, `/docs/…` | `src/content/docs/docs/` |
| FAQ, contact, privacy policy | `src/content/docs/faq.md`, `contact.md`, `privacy.md` |

Write for users, in plain English, from the app as it is. The site speaks as Overload Vector and to
"you". Only the privacy policy says "we", and only the FAQ's questions say "I", and no page joins
a sentence with a dash. A new page goes in the sidebar (`astro.config.mjs`).

`/privacy/` is the app's privacy policy: its address must not change. Keep its date current.

### The home page

`src/components/Home.astro` is the whole home page, on one 12-column grid (4 columns on a phone):
the hero ("Strength, engineered."), the loop in four steps (Program, Train, Measure, Progress),
a section for each of Program, Train, Measure and Adapt, and the closing band. That band offers
the beta, or says it is invite only in a build that takes no requests (The beta invite). The
privacy policy is linked from the footer. `index.mdx` only gives the page its title and
description.

Each section opens with its headline and a paragraph whose first sentence, in ink, is the main
point, then its own figure, drawn by the page: Program's rows and its 12 weeks in two blocks,
Train's next weight worked out from how the last session went, Measure's trend of one lift, and
Adapt's steps. The figures show made-up training, say so where the data is an example, and read
whole without JavaScript. No section holds a placeholder: each shows a screen taken from the app.

Their claims and numbers are the app's, from its `SPEC.md`: what a program holds, the progression
rule and its steps, sets per muscle against targets, Android 8.0 or newer, and that Claude is
optional and changes the plan only through a Change you accept. Check them there when you change
one. No photos of people or gyms, and nothing drawn to look like a screen the app doesn't have.

Nothing is shown twice (owner, 2026-12-02): beside the live phone a section has its words and its
own figure, never a screenshot or a crop of a screen. Where there is no live phone, a section
shows its screen bare (`src/components/Shot.astro`): whole, or a crop of one part, with a hairline
rim.

On a wide screen the phone is a 3D model drawn with three.js (`src/phone/`): it opens turned a
little further away, turns into place, slightly side on, over the first quarter of a view of
scroll, and from there on stands still, pinned in the last four columns, while each section's
screen crossfades onto it as the section reaches the middle of the view. Train, its lift, Measure and Adapt
play a clip of the app there instead (Clips). The phone leaves with the last section and never
covers the closing band.
`phone.js` is the model, a Pixel 10 Pro's shape built from plain geometry, with no maker's logo and
nothing downloaded, and holds its two poses. `story.js` says what the phone shows at a scroll
position, how long its turn takes and where a section takes the screen, and `stage.js` drives the
model from it.

A narrow screen, a visitor who asked for less motion and a browser without WebGL get a still of the
same phone in the hero and each section's bare screenshot instead, and never load three.js. The
stills are in `src/assets/phone/`, drawn from the model by `npm run stills` (it needs Chrome). Run
it after changing the model, a pose or a screenshot the home page shows, and commit what it draws.
Today's still stands as the page opens, and holds the live phone's place until the model has
loaded.

### Fingerprints

The phone's screen carries fingerprints, as a real one does. They come from ambientCG's
[Fingerprints003](https://ambientcg.com/view?id=Fingerprints003) (CC0 1.0, credited in the footer),
baked into `src/assets/phone/smudges.webp`: a grey mask the screen's size, 640 by 1428, one tile of
the texture covering about 80 mm, heavier on the lower two thirds where a thumb works. Nothing is
generated in the browser. To bake it again, download the texture's 2K JPG and give the script its
roughness map:

```sh
npm run smudges -- Fingerprints003_2K-JPG_Roughness.jpg
```

The live phone draws the mask on a clear sheet 0.1 mm over the screen (`phone.js`), lit only where
light reflects off it: in the window's pane, round the key lamp's reflection and at a slant. Over
the rest of the screen it is almost nothing, so the text stays clear. Today's still, in the hero
and holding the live phone's place, gets the same mask laid over it, faintly, and most in the pane
(`src/components/TodayStill.astro`): `npm run stills` writes where the still's screen lies and
where its pane falls into `src/assets/phone/screen-open.json`.

### The beta invite

`src/components/Invite.astro` is the pop-up that asks for a beta invite: the Google account address
a visitor uses on Play and, if they like, a name, sent to `POST /invite-requests` on the app's api
(the app repository's `SPEC.md`, Distribution). It is on the home page only in a build that names
that api in `PUBLIC_INVITE_API`, and then both **Get the beta** buttons open it; without its script
the opening one leads to the closing band and the band's to the contact page. A build that names none
says **Invite only for now** on its closing band and sends nothing.

`.env.production` names the prod stage's api, so `npm run build` builds the live form; removing that
file closes the beta to requests again.
`npm run dev` names none. To try the form against the dev stage, which lets a browser send it from
`http://localhost:4321` alone:

```sh
PUBLIC_INVITE_API=<the dev stage's ApiUrl> npm run dev
```

### Clips

`src/assets/clips/clip-<screen>-dark.webm`, `.mp4` and `.png`: what the live phone plays for a
screen, in place of its still. Muted and looping, a clip plays from its start whenever its section
becomes the current one, and pauses when another takes over. The `.png` is its first frame, which
the phone shows until the clip plays. The stills never load a clip.

Each is 4 to 8 s, and the WebM about 1 MB or less, and its loop doesn't jump. Coaching's is up to 12 s: the scripted coach answers at once, so its question and
its proposed Change are each stopped a second or two longer with `+<t>:<d>` (below), or the
clip looks sped up: they stand still long enough to read.

The recordings are never made by hand. The app repo's `tools/app-pictures/app_pictures.py` records
them with the screenshots (its `docs/development.md`, The app's pictures, has the command and the
rules: made-up training, the scripted coach, a held clock, demo mode at 12:00, `-gpu host`), and
prints the command that cuts each one. Cut it here, with ffmpeg on your path:

```sh
npm run clips -- rec.mp4 <screen> <dark> <from s> <to s> [<x:y:w:h[:a:b]>]
```

A loop closes on itself: the recording comes back to where it began, and the cut ends a frame
before it gets there, so the clip's last frame is next to its first. Logging types a set's reps,
logs it, takes it back and clears the reps; Technique turns the muscles layer on and off over two
reps of 4 s, starting where the rep holds; and Coaching closes the check-in's proposal back to
Coach. An argument `+<t>:<d>` stops the clip at its second t for d seconds more; put t where the
screen stands still (Coaching's: `1.5 12.3 +9.3:1.2`). Each clip's seconds are its `cut` in the app repo's `tools/app-pictures/shots.json`, which the script prints as this command. Something that repeats, such as the mannequin's rep, is best cut
a whole number of repeats long, starting where it holds. The last argument keeps a part of the
screen (x, y, width and height in the clip's pixels) as it is in the first frame, for the session
clock, which only counts on; `:a:b` lets it go between the clip's seconds a and b, while the rest
timer takes its place. The script prints the seam beside a step from one frame to the next: a seam
well below the step will show.

Measure's clip (`trend`, `1.5 8.9`) goes from Progress into a lift, reads three sessions on its
chart and comes back. Its history is made up and imported from a Strong file, so the dates need
no clock change, and its `shot-trend-dark.png` is the lift's page with the latest session read.

A section with a clip puts only that on the live phone: Technique's clip shows its muscles, so the
live phone doesn't change to `muscles`, which the stills show.

The list of muscles beside Technique's clip lights and dims with the clip. `LIT` in
`src/components/Home.astro` holds the seconds between which that clip's muscles
are lit; `src/phone/stage.js` marks the stage `data-unlit` outside them, and the list is lit
whenever the clip isn't playing. After cutting the clip again, measure the two times again: write
the clip out frame by frame with `ffmpeg` (30 a second), find the first frame with the muscles
lit and the first without, and divide each frame's number by 30.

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

`src/assets/shots/shot-<screen>-dark.png`, 640 px wide, of made-up training. They are never taken
by hand: the app repo's `tools/app-pictures/app_pictures.py` takes them all, the same pixels every
run, and its `docs/development.md` (The app's pictures) has the command, the rules (no real
person's data, nothing that shows a debug build) and when to run it. Copy its
`build/app-pictures/site/shots/*-dark.png` here.
`shot-muscles-*` is on no page: it is the screen of Technique's still phone, which
`npm run stills` draws from it.

A docs page places one inside `<div class="shots">`:

```md
![What the screen shows](../../../assets/shots/shot-today-dark.png)
```

## Fonts

Mona Sans, condensed to 75% at weight 800 and set in capitals, for the name, every title and
headline, and large figures; IBM Plex Mono, in capitals, for a measurement's label (`.ov-label`)
and for nothing else; Inter for everything else, smaller headings included
(`src/styles/fonts.css`). They are served from this site, never from a font service, and their
licences are published beside them (`public/fonts/`) and linked in the footer.

`src/assets/fonts/` holds them as woff2. Mona Sans is the app's one cut, whole, packed with
`woff2_compress`. IBM Plex Mono's two weights, 400 and 500, are IBM's files, whole, packed the same
way. Inter's three weights are the app's files, which keep the hyphen proportional
under tabular figures, cut down to the letters the site can need:

```sh
pyftsubset inter-400.woff2 --flavor=woff2 --layout-features='*' --output-file=inter-400.woff2 \
  --unicodes="U+0020-007E,U+00A0-017F,U+2010-2027,U+2030-203A,U+20AC,U+2122,U+2190-2199,U+2212,U+2248,U+2260-2265,U+22EE,U+2713"
```

That is Basic Latin, Latin-1 and Latin Extended-A, the dashes, quotes and arrows, and a few signs.
A letter outside these is drawn in a font of the visitor's own. The app's ⋮ is the exception: Inter
doesn't have it.

## Publishing

Push to `main`. The [Publish](.github/workflows/publish.yml) workflow builds the site and
deploys it to GitHub Pages. A pull request is built, not deployed.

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
