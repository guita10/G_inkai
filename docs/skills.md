# The skills in `.claude/skills/`

Moved here word for word from `CLAUDE.md` §7 on 26 Dec 2026, because every
session loads `CLAUDE.md` whole and this was a seventh of it. **Read the entry
of a skill before using it.** All of them rank BELOW `CLAUDE.md` and
`DESIGN.md`; "§" numbers are `CLAUDE.md` sections.

**Checked against their sources and updated on 30 Dec 2026** (Frede asked).
Updated: ui-ux-pro-max, the emil skills, impeccable, Superpowers. Already
current: grill-me. Left as it was on purpose: design-taste-frontend (its
entry says why).

```
.claude/skills/ skills for Claude sessions; not served
  consultor/      written here for Frede (26 Dec 2026), not copied: the
                  business and career adviser he calls with /consultor. Reads
                  the facts (Notion, Shopify, Gmail, Drive, CONFIG), gives one
                  verdict, executes nothing. Its memory is the Notion page
                  "Decisões do negócio (consultor)", because this repo is
                  public: never write amounts, clients or decisions here
  grill-me/       "grill me": one multiple-choice question at a time about a
                  plan, until every decision is made. From
                  github.com/RobMitt/grill-me-skill, copied unchanged
  ui-ux-pro-max/  a searchable UI/UX guidance database (Python, standard
                  library only, no network). From github.com/nextlevelbuilder/
                  ui-ux-pro-max-skill at c5bf3c9 (28 Dec 2026), copied
                  unchanged plus its MIT LICENSE. Its SKILL.md calls the
                  script from its own folder; here run
                  `python3 -B .claude/skills/ui-ux-pro-max/scripts/search.py`
                  from the repo root. Its answers are generic advice and rank
                  BELOW this file and DESIGN.md: asked about this site it
                  proposed a blue accent, white text on the CTA, Swiss
                  minimalism and a spacing scale, all wrong here. Never take
                  from it an icon library, GSAP, Tailwind, a stack, a palette
                  or fonts, and never run it with
                  --persist, --preview or --tokens: DESIGN.md is the
                  design system, and a design-system/MASTER.md would be a
                  second one
  design-taste-frontend/  "taste-skill" v2: art direction for web pages,
                  a source linter and a real-browser inspector (Node 22, no
                  install). From github.com/Leonxlnx/taste-skill at 12af471
                  (2.1.5): its skills/taste-skill folder copied unchanged plus
                  its MIT LICENSE (the scroll-scene files its SKILL.md names
                  are missing upstream). From the repo root:
                  `node .claude/skills/design-taste-frontend/scripts/lint.mjs
                  index.html loja.html` and `.../scripts/inspect.mjs
                  index.html`. The inspector needs CHROME_PATH, and a cloud
                  session runs as root, where Chromium only starts with
                  --no-sandbox: point CHROME_PATH at a two-line wrapper that
                  adds it. Working files land in .taste-skill/, which git
                  ignores. It ranks BELOW this file and DESIGN.md. Its review
                  shaped the ink redesign of 31 Oct 2026 (art first, readable
                  sizes, two typefaces, few lines), but some of its house
                  rules still contradict decisions made here: the kickers
                  above project titles, the few uppercase labels, the lines
                  that remain (§6) and the 001 numbers in the lightbox. So:
                  never let it deal a direction, palette or type (Frede
                  chooses those; if ever, only with --keep palette,type);
                  never use assets.mjs to bring in found
                  pictures (every picture here is Frede's, §9.5); never fill
                  copy with its "sample details" (§9.5 again); and do not
                  silence its findings with taste-skill-ignore comments. Use
                  it for what it measures (type sizes, margins, empty
                  screens, text at the screen edge) and for its critique
                  rubric, then weigh each finding against §1 to §10.
                  NOT updated on 30 Dec 2026, though 2.6.0 is out: it is
                  another tool by now (122 MB, 66 MB of it photos, for a
                  public repo), it installs a hook that runs at the end of
                  every turn, and it dropped the lint.mjs used here. Stay on
                  2.1.5 unless Frede asks
  emil skills/    seventeen folders, one per skill, from
                  github.com/emilkowalski/skill at 3ee2f06 (27 Dec 2026),
                  updated 30 Dec 2026; first installed 1 Nov 2026 with `npx skills add emilkowalski/skill
                  --skill '*' --agent claude-code --copy -y`: copied
                  unchanged (checked byte for byte against upstream) plus its
                  MIT LICENSE in each folder. Markdown only, no scripts. The
                  installer also writes skills-lock.json at the root, which
                  git ignores. Each folder has its own exception in
                  .gitignore. They rank BELOW this file and DESIGN.md.
                  Useful here:
                    emil-design-eng (now also builds animations, the old
                    animate), improve-animations (now also reviews, finds,
                    removes and measures them: the old review-animations,
                    find-animation-opportunities, remove-animations and
                    animation-performance), choreograph, animation-
                    vocabulary: motion, within §6 (only transform and
                    opacity, the house curves, every effect off under
                    reduced motion, no scroll listeners)
                    fix-layout-shift: the CLS work of §4. It asks for
                    `npm i -D playwright-core`: never (§3), Playwright is
                    already on the machine and verify.mjs measures CLS
                    gestures: drag and swipe by hand; its default, Base UI,
                    is a library (§3)
                    ui-research: how others solve a UI question; their
                    pictures and text never come in (§9.5)
                    learn-taste: turns corrections into rules. It can write
                    in DESIGN.md: only when Frede asks for it
                    ask-emil: which of these skills to use
                    emil-design-eng: the same philosophy as the user-level
                    anthropic-skills:emil-design-eng; reviews in its
                    Before / After / Why table
                    apple-design, mobile-native: touch, springs, the phone
                    (mobile-native's sticky-hover and 100vh notes match §6)
                    break-ui: worst-case data for a component. Never leave
                    its "Demo data / Worst case" toggle in a page, and never
                    put its fake data in CONFIG (§9.5)
                    prototype: variants behind a picker, to choose from; the
                    picker never ships, the chosen one is rebuilt in the
                    house style
                  Not for this site (kept because the package installs
                  whole): animate-expo (React Native), write-swift (Swift),
                  ask-sonner (a React toast library), pick-ui-library (it
                  picks libraries, and §3 forbids adding any).
                  Some only run when typed as /commands
                  (disable-model-invocation upstream)
  impeccable/     Impeccable (impeccable.style, Paul Bakaus, Apache 2.0, its
                  LICENSE and NOTICE beside it): one skill, /impeccable, with
                  sub-commands (critique, audit, polish, typeset, layout,
                  quieter, bolder, animate…) and a design detector. This
                  version may ask about sharing usage data: that answer is
                  Frede's, never given for him. Its `context`
                  command also tries to reach impeccable.style; the cloud
                  session's network refuses it and it works all the same. Installed
                  1 Nov 2026, updated 30 Dec 2026, by copying the Claude Code build from
                  github.com/pbakaus/impeccable at 0e1a11e3f (v4.13.22) unchanged,
                  plus its five agents in .claude/agents/impeccable-*.md: the
                  official `npx impeccable install` downloads its bundle from
                  impeccable.style, which the cloud session's network does not
                  reach (Nothing was installed). The engine is a binary that
                  scripts/impeccable downloads once from the project's GitHub
                  releases into ~/.impeccable/bin, checked against
                  engine-checksums.txt. It ranks BELOW this file and DESIGN.md
                  (it reads DESIGN.md as the incumbent system, and its own
                  rules say a refinement preserves it). Never run
                  `/impeccable document` (it regenerates DESIGN.md from the
                  code, replacing the hand-kept reasoning) or `extract` (it
                  pulls tokens and components into a design system, §1 and §2).
                  `/impeccable init` writes a PRODUCT.md after asking Frede
                  questions; §9 outranks anything in it. The automatic design
                  hook (a check after every edit and a 30s pass at the end of
                  each turn) is NOT installed: it would live in
                  .claude/settings.json and run in every session; turn it on
                  only if Frede asks. The detector by hand, from the repo root:
                  `.claude/skills/impeccable/scripts/impeccable detect
                  http://127.0.0.1:<port>/index.html` on a served page (needs
                  CHROME_PATH, with --no-sandbox as for the taste-skill). On
                  install day it found 0 problems on the rendered home and
                  shop, and three notes that are decisions, not bugs: the
                  bounce curve is the seal's stamp (§6); on the source file
                  (not the rendered page) `#heroImg` "has no src" because the
                  intro's inline script fills it (§2), and the stripes are the
                  placeholder plate for a missing artwork (§9.5).
                  Its critiques are archived in .impeccable/critique/
                  (committed: `/impeccable polish` reads the last one). The
                  first, 1 Nov 2026, scored the home page 26/36 and led to
                  the fixes for the clipped titles, the English screen-reader
                  labels on the PT page, the commission ask, the phone
                  lightbox and the wall's titles on touch screens
  Superpowers     fifteen folders, one per skill (brainstorming, writing-
                  plans, executing-plans, subagent-driven-development,
                  dispatching-parallel-agents, test-driven-development,
                  systematic-debugging, verification-before-completion,
                  requesting-code-review, receiving-code-review,
                  using-git-worktrees, finishing-a-development-branch,
                  writing-skills, diagnosing-superpowers, using-superpowers),
                  from github.com/obra/superpowers at 522986d (v7.1.0, Jesse
                  Vincent, MIT), installed 3 Nov 2026, updated 30 Dec 2026: its skills/ folder
                  copied unchanged (checked with diff -r) plus its LICENSE in
                  each folder. The official install is `/plugin install
                  superpowers@claude-plugins-official`, a plugin kept in the
                  user's own Claude settings, which a cloud container loses
                  when it ends; copied here, every session has them. Each
                  folder has its own exception in .gitignore. A workflow
                  more than a toolbox: ask what is wanted (brainstorming),
                  write a plan, build it test first, review, finish the
                  branch. Their text names each other `superpowers:<name>`;
                  here they are plain `<name>`. **Its SessionStart hook is
                  NOT installed** (as with Impeccable's): it pastes
                  using-superpowers ("if there is even a 1% chance a skill
                  applies, you MUST invoke it") into the start of every
                  session; without it the skills load by their
                  descriptions. Turn it on only if Frede asks. They rank
                  BELOW this file and DESIGN.md (using-superpowers says so
                  itself: CLAUDE.md takes precedence over skills), and a few
                  of their defaults do not fit this repo:
                    test-driven-development: the tests are tools/verify.mjs,
                    and §10 already works this way (write the check, watch
                    it fail on a bug planted on purpose, then fix). Never
                    add a test framework or a package.json for it (§3), and
                    its "delete code written before the test" applies to
                    new code in the task, never to what is already here
                    systematic-debugging, verification-before-completion:
                    fit as they are (§10: "suspect the harness before the
                    site", evidence before saying done)
                    brainstorming, writing-plans: their documents go in
                    docs/superpowers/specs/ and docs/superpowers/plans/,
                    committed; nothing there is served (the deploy zip
                    holds only the four pages, robots, the sitemap, images/
                    and fonts/). Brainstorming's visual companion is a
                    local server with a localhost link, which Frede cannot
                    open from a cloud session (show him screenshots or an
                    artifact instead), and its page loads a logo from
                    primeradiant.com to count users: set
                    SUPERPOWERS_DISABLE_TELEMETRY=1 if it is ever used
                    using-git-worktrees: not in a cloud session. The work
                    stays on the session's own branch; no worktree, no new
                    branch
                    finishing-a-development-branch: never merge into main
                    locally and never "discard" work without asking. The
                    branch goes to GitHub as a pull request, and Frede
                    merges it
                    subagent-driven-development, dispatching-parallel-
                    agents: each task goes to a fresh agent, which costs
                    more; only when Frede asks for that way of working
                    diagnosing-superpowers: it reads the session's
                    transcript, which holds Frede's email and the shop's
                    details. Never file an issue on obra/superpowers or
                    hand out its bundle unless he asks for it
                  Their working folder, .superpowers/ (plan workspaces,
                  brainstorm sessions), is ignored by git
```
