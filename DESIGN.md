---
name: Zero Fit
version: 1.0
updated: 2026-12-20
colors:
  paper: "#FFF6DC"        # background of every screen (warm comic paper)
  card: "#FFFFFF"         # cards and buttons
  card-alt: "#FFF3C4"     # highlighted card, today, active tab
  ink: "#141414"          # text, borders, hard shadows
  ink-dim: "#4A4A4A"      # secondary text
  red: "#E8222A"          # primary action, Zero, streaks, PRs (the hero color)
  yellow: "#FFD23F"       # highlights, badges, XP, rank bands
  blue: "#1F6FE0"         # links, info, second accent
  cyan: "#33C3F0"         # Zero AI / tech elements, charts line 2
  green: "#1D9B4A"        # done, success, verified
typography:
  display: { family: "Bangers", fallback: "Impact, sans-serif", use: "screen titles, big numbers, Zero's speech bubbles, celebrations" }
  heading: { family: "Fira Sans Extra Condensed", weight: 900, style: "italic", transform: "uppercase", use: "section titles (h2)" }
  body: { family: "Inter", weights: [400, 600, 700, 800], use: "everything else" }
  scale: [13, 15, 17, 20, 24, 32, 40]
shape:
  border: "2px solid ink"
  radius: { small: 10, card: 14, sheet: 16, pill: 999, avatar: "50%" }
  shadow: { rest: "3px 3px 0 ink", raised: "4px 4px 0 ink", hero: "5px 5px 0 ink", pressed: "1px 1px 0 ink" }
spacing: [4, 8, 12, 16, 24, 32]
touch-target: 44
motion:
  base: 400ms
  press: "translate(2px,2px) + shadow shrinks to 1px, 80ms"
  hover: "translate(-1px,-1px) + shadow grows to 4px, 80ms"
  title-in: "zoom with overshoot, cubic-bezier(.2,1.4,.4,1), 550ms"
  reduce: "respect prefers-reduced-motion: no zoom, no shake"
---

# Zero Fit — DESIGN.md

Zero Fit looks like a **comic book you train with**: warm paper, thick black ink lines, hard offset shadows, loud red, and Zero — the robot-superhero coach — speaking in bubbles. It must feel bold and fun, never like a sterile fitness dashboard, and still be fast and readable in the gym with sweaty hands.

Every new screen or feature (food photo, Zero Score, leagues, rankings, prizes, coach panel) follows this file. If something here conflicts with an older screen, this file wins.

## 1. Principles
1. **Ink first.** Every surface that can be tapped has a 2px ink border and a hard shadow. No soft blurred shadows, no gradients on UI, no glassmorphism.
2. **One hero per screen.** One big number or title in Bangers (today's Zero Score, kcal left, your rank). Everything else is calm Inter.
3. **Red means "do this now".** Only the main action and the most important number take red. Never two red buttons side by side.
4. **Greek first.** Natural everyday Greek, short. Labels ≤ 3 words. Numbers with units in the same text ("1.850 kcal", "#3 στη Νίκαια").
5. **Gym-proof.** Touch targets ≥ 44px, primary buttons full width at the bottom of the screen on mobile, nothing important behind a long-press.
6. **Zero is a character, not a logo.** He appears where he talks: tips, celebrations, empty states, the intro video. Never as decoration on every card.

## 2. Components
- **Button**: white card, ink border, radius 10, shadow 3px. `.hot` = red fill, white text. Small: 38px height. Disabled: 50% opacity, no shadow.
- **Card**: white, radius 14, shadow 4px. Today/active card uses `card-alt` yellow paper.
- **Tab bar**: bottom, icons + 1 word, active tab yellow with ink border.
- **Chip / pill**: radius 999, 2px border, 13–15px bold. Used for filters, kinds, badges.
- **Speech bubble (Zero)**: white, ink border, radius 16, tail toward Zero, text in Inter 15; exclamations in Bangers.
- **Stat**: Bangers number (32–40px) over an Inter 13 label in `ink-dim`.
- **Toast**: ink background, white text, bottom, 4.5s, with "Αναίρεση" when possible.

## 3. New features (launch plan, Dec 2026)
- **Φωτογραφία φαγητού**: camera button is the red primary on the Food tab. Result card shows the dish name (Greek), portion slider, kcal + P/C/F as four stats, and a green "✓ Επαληθευμένο" chip because it came with a photo.
- **Zero Score**: the weekly hero on Progress — Bangers number in a yellow starburst/badge, with "συνέπεια" and "πρόοδος" as two bars below. Never show a score without its two parts.
- **Κατατάξεις / λίγκες**: list rows with rank number in a square ink-bordered badge, avatar circle, name, score right-aligned. Your own row is yellow paper. Top 3 get red/yellow/blue badges. Levels switch with pills: Ομάδα · Γυμναστήριο · Περιοχή · Πόλη · Ελλάδα (a level shows only when it has ≥ 30 people).
- **Verified vs friendly**: verified results (Apple Health, photo, video) get the green check chip; manual entries count only in friendly groups and show no chip.
- **Prizes / sponsors**: sponsor block is a plain card with the sponsor's name in text and "Χορηγός" label; never let sponsor colors override the paper/ink/red palette.
- **Pro**: a small yellow "PRO" pill; locked features show a dashed ink border and one line on what Pro unlocks. No dark patterns, no countdown pressure.

## 4. Do / Don't
- Do: thick lines, hard shadows, Bangers for the one hero, generous white space inside cards (12–16px).
- Do: dark mode later = ink paper (#141414), white cards become #222 with #F5F5F5 ink lines; same red.
- Don't: purple-blue AI gradients, rounded-everything with no borders, more than 3 font sizes per card, emoji as icons in buttons (one emoji in a title is fine), stock fitness photos.
- Don't: show health or body numbers of one user to others unless they chose to share them in a group.
