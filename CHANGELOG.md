# Changelog

## v0.2.0 (2026-12-14)

Bruce's review of v0.1.0's mockups: "no fingernails", "too Claude-y", and
"clean, stark, like shadcn". What changed, and why:

- **No single-side accent borders.** The question card (4px), the task
  list's Needs-input rows (3px), the agent's-words quote (3px) and the base
  blockquote (2px) lost their side bars. Things are now told apart by the
  whole surface: a uniform 1px border, the background, a badge, weight. A
  Go test (`TestNoSingleSideAccentBorders`) fails on any one-side border
  wider than 1px, or an inset side shadow, in the built CSS; AGENTS.md says
  so as a rule.
- **Stark shadcn neutral.** The neutrals were already shadcn/ui's default
  "neutral" theme (zero chroma); the warm cast came from the warning token
  at hue 49 (terracotta) washed over the question card, the approval card,
  alerts, the banner, badges and the composer's note. Warning is now amber
  (hue 85) and appears only as a small dot or an alert's icon. The state
  colours' foregrounds are neutral. NOTICE records the token values' source.
- **No tinted surfaces.** Alerts keep the card surface (the icon takes the
  colour; destructive also colours its text, as shadcn's). The banner is
  muted grey with a coloured icon. Badges: only destructive is tinted;
  task states and success/warning/info are outline badges with a coloured
  dot. The destructive button is solid, as shadcn's (mixed 60% into the
  background in dark mode, for contrast).
- **A tool, not a chat product.** The thread is a compact log: each message
  a small header line (author, time) over its text, all start-aligned; no
  avatar squares, no right-aligned bubble for the person.
- **The question is an ordinary card** in the thread: a small meta line
  (Needs input badge, "Question from the agent", time), the question itself
  as the title, the choices as ordinary outline buttons. "The agent asks"
  is gone.
- **Sign-in** says "Sign in": with one way in, the page doesn't name the
  identity provider (AGENTS.md rule).
- Everything else (structure, behaviour, CSP, accessibility) is unchanged;
  screenshot baselines and the mockups' screenshots were regenerated.

## v0.1.0 (2026-12-14)

The first kit: tokens, layered CSS, light-DOM modules, examples, docs
site, tests, the AAE mockups. See `docs/prototype-findings.md`.
