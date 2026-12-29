# AGENTS.md — burr-tools.github.io

Static site, plain GitHub Pages (no Jekyll, no CI). `index.html` is the
homepage (dark theme, inline CSS, three.js 3D viewer under `assets/`).
`guide/` is the user guide, `download/` the download page, `new-interface/`
the tour of the 1.0 interface with the guide for users of the old one.
`images/v1/` holds the pictures of BurrTools 1.0 that both pages show.

## Title bar

Every page has the same one: same links, same order, only
`aria-current="page"` moves. Its look is `assets/css/nav.css`; its HTML is
repeated in `index.html`, `new-interface/index.html`, `download/index.html`
and the template in `guide/build.py` (rebuild the guide after a change).
On the homepage a script moves the mark to the section being read.

## Performance figures

The times under "Performance" on the homepage are measured, with
`burrTxt -d -q` of each release on one machine, three runs each; the text
below them names the machine. Measure all versions again before changing one.
The JiminyJack times are from the 0.8.0 release notes.
Opening a file is `burrTxt -a c`, which reads the file and stops; 0.7 and 0.8
take the same time within what the runs differ by, so both show one number.

## Icon

`images/icon/` comes from `design/app-icon/` in the burr-tools repository,
where a script draws it. Change it there and copy the files.

## User guide workflow

- Source of truth: `guide/*.md` (one chapter per file, `title`/`nav_order`
  front matter). Images live in `guide/img/`, referenced as `img/...`.
- Rebuild after any `.md` edit with `uv run guide/build.py` (PEP 723
  deps in the script header, no manual installs) → `guide/index.html`
  (all-in-one, keeps the `guide/` URL) + `guide/<chapter>/` (multi-page,
  contents nav, prev/next, cross-page `#Label` links). Theme and token
  colours live in `guide/style.css`, linked from every page. The script
  ends with a self-check (no stray `**` outside `<pre>/<code>`; every
  `#anchor`, `<page>/#anchor` and `<img src>` resolves) that fails the
  build on errors.
- Commit the `.md` sources **and** the generated HTML together.
- Markdown limits, handled by convention: definition lists need the
  `def_list` extension (already on); GUI-element emphasis is `**_x_**`;
  code blocks use fenced ``` with a language tag (```python) for
  Pygments highlighting via `codehilite`.

## Download page

`download/index.html` reads the releases of burr-tools/burr-tools from the
GitHub API in the visitor's browser, so a new release shows up by itself.
The homepage's download button does the same; `assets/js/releases.js` has
what both use.
Two things are written by hand and need a look at each release: what a
system needs (class `needs`) and the install steps. `classify()` tells the
release files apart by name: change it when a file name changes
(`scripts/package-release.sh` in burr-tools/burr-tools).

## Interface page

`new-interface/index.html` marks areas in its pictures with `class="spot"`.
Their `--x --y --w --h` are pixels of the picture's window, which is
`--W` by `--H` large (1400x850 for 1.0, 738x578 for the old program), so a
new picture of the same size only needs changed numbers. The script turns the
pictures and texts of the tour (`#player`) into an animated one; without it
they are shown as they stand. The names of
controls are those the program shows: when one changes in burr-tools
(`src/qtgui/qml/`, `src/uicore/commands.cpp`), change it here too.

## The puzzles on the homepage

Derek's Dozen is a glTF file; Pirouette (`assets/models/pirouette.js`) is
the moves `burrTxt -d -R balanced -m 0.02,0.05 -w FILE` found and its
pieces as BurrTools exports them to STL (unit 1, bevel 0.03, offset 0.001,
the same as Derek's Dozen), drawn by `assets/js/moving-puzzle.js`. Scrolling takes the first apart
in the first half of the page and the second in the second half
(`FIRST_ENDS`, `SECOND_STARTS`); on phones both run in a loop.
`index.html?t=0` to `?t=30` shows one stage of the two.

## Conventions

- Pictures of the program: WebP in `images/v1/`. Windows are taken at
  1400x850 and scaled by 1.5 (2100x1275); pictures of a puzzle alone are
  800x600 in the dark theme.
- Verify visual changes with headless Chromium screenshots before
  committing (`chromium --headless=new --screenshot=...`; use
  `.../index.html` file URLs directly — directory URLs render a listing).
- Local preview over HTTP, not `file://`:
  `python3 -m http.server` from the repo root.
