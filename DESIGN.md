---
name: Naruto-Arena
description: The game client's world, the hub and the Tower, in slate boards, amber and crimson, inside a fixed 1100x800 stage.
colors:
  slate-high: "#22333d"
  slate: "#16232c"
  slate-low: "#101a22"
  well: "#0c151b"
  nav-ink: "#0f1b22"
  stage-floor: "#16252e"
  edge: "#465964"
  hairline: "#2f414b"
  control-edge: "#65777d"
  tool-edge: "#657780"
  tool-fill: "#20313a"
  portrait-edge: "#5c6e76"
  nav-rule: "#51616a"
  bone: "#f2f3f0"
  mist: "#b9c5c8"
  ash: "#93a4aa"
  tab-ink: "#c0cbce"
  amber: "#e3ad68"
  amber-light: "#f4c98f"
  amber-tab: "#f4c27d"
  wordmark-amber: "#f0b866"
  crimson: "#c9463d"
  crimson-ink: "#ff9f95"
  enemy-ink: "#ffb3aa"
  danger: "#e0675a"
  heal: "#6fbf8e"
  wound: "#d9a441"
  health-green: "#4caf50"
  bar-neutral: "#9aabb3"
  tier-common: "#a9bfa6"
  tier-rare: "#6fb0f2"
  tier-forbidden: "#ef7a6e"
  tier-prismatic: "#d9a8ff"
typography:
  display:
    fontFamily: "Libre Franklin, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 900
    lineHeight: 0.9
  headline:
    fontFamily: "Libre Franklin, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 900
    lineHeight: 1.15
  title:
    fontFamily: "Libre Franklin, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 900
    lineHeight: 1.2
  body:
    fontFamily: "Libre Franklin, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
  body-small:
    fontFamily: "Libre Franklin, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 500
    lineHeight: 1.45
  label:
    fontFamily: "Libre Franklin, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.08em"
  button:
    fontFamily: "Libre Franklin, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.06em"
  seal:
    fontFamily: "Noto Serif JP, Yu Mincho, serif"
    fontSize: "25px"
    fontWeight: 700
    lineHeight: 1
rounded:
  hairline: "2px"
  icon: "3px"
  portrait: "4px"
  control: "5px"
  tool: "6px"
  board: "9px"
  seal: "50%"
spacing:
  tight: "4px"
  row: "6px"
  inner: "10px"
  gutter: "14px"
  board: "16px"
  stage-x: "26px"
components:
  button:
    backgroundColor: "{colors.slate-high}"
    textColor: "{colors.bone}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "40px"
  button-primary:
    backgroundColor: "{colors.slate-high}"
    textColor: "{colors.bone}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "40px"
  button-large:
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 26px"
    height: "48px"
  tool:
    backgroundColor: "{colors.tool-fill}"
    textColor: "{colors.bone}"
    rounded: "{rounded.tool}"
    padding: "0 12px"
    height: "32px"
  nav-tab:
    textColor: "{colors.tab-ink}"
    typography: "{typography.label}"
    padding: "0 22px"
  nav-tab-active:
    textColor: "{colors.amber-tab}"
  board:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.bone}"
    rounded: "{rounded.board}"
    padding: "{spacing.board}"
  list-row:
    textColor: "{colors.bone}"
    rounded: "{rounded.icon}"
    padding: "6px 6px 6px 9px"
  seal:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.amber-light}"
    typography: "{typography.seal}"
    rounded: "{rounded.seal}"
    size: "54px"
  tooltip:
    backgroundColor: "{colors.nav-ink}"
    textColor: "{colors.bone}"
    rounded: "{rounded.tool}"
    padding: "9px 11px"
    width: "280px"
  input:
    backgroundColor: "{colors.well}"
    textColor: "{colors.bone}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "38px"
---

# Design System: Naruto-Arena

<!-- impeccable:design-map -->
Name: Naruto-Arena
Colors: primary: amber #e3ad68; secondary: crimson #c9463d; tertiary: heal #6fbf8e; neutral: slate-high #22333d; primary: amber-light #f4c98f; primary: amber-tab #f4c27d (+27 more in the sidecar)
Fonts: Libre Franklin (display, headline, title, body, body-small, label, button); Noto Serif JP (seal)
Spacing: tight 4px, row 6px, inner 10px, gutter 14px, board 16px, stage-x 26px
Radius: hairline 2px, icon 3px, portrait 4px, control 5px, tool 6px, board 9px, seal 50%
North Star: "The Slate Board in the Hub"
Rules:
- The Two Voices Rule. Amber means "you and your next step".
- The Tier Is Meaning Rule. The four tier colours appear only on augments and the things tied to them, such as fusions and their notes.
- The Bold Ink Rule. Names, numbers and labels sit at 800 to 900.
- The One Serif Rule. Noto Serif JP is used only for single kanji inside a seal.
- The Lit Edge Rule. Boards that sit on the stage take the inset highlight, not a wide drop shadow.
Elevation:
- Board highlight: inset 0 1px 0 rgba(255,255,255,.04)
- Nav lift: 0 5px 18px rgba(0,0,0,.36)
- Button: inset 0 1px rgba(255,255,255,.13), inset 0 -3px var(--bar), 0 6px 14px rgba(0,0,0,.3)
- Float: 0 16px 36px rgba(0,0,0,.38)
- Dialog: 0 12px 28px rgba(0,0,0,.45)
Don't:
- Don't nest a bordered card inside a board.
- Don't mark selection or a category with a coloured side stripe on a row or card.
- Don't add ornament beyond kanji seals.
- Don't set Latin text in Noto Serif JP, and don't swap Libre Franklin for a system display face.
- Don't let the desktop stage scroll the page or scale above 1.
- Don't bring the legacy parchment values (`--na-*` in `style.css`, which `game-surfaces.css` overrides) or the public site's `brand.css` tokens onto slate boards.
Do:
- Do put new game surfaces on the fixed 1100x800 stage, scaled to fit at no more than 1, with blurred scene art in the letterbox and a stacked, scrolling layout below 760px.
- Do build every panel as a board: the 155deg slate gradient, a 1px #465964 edge, 9px corners and the inset highlight.
- Do use the hub button with its 3px bottom bar for every action.
- (+4 more)
Map: selection.html
Map: ingame.html
Map: style.css
Map: game-surfaces.css
Map: tower.html
Map: tower.css
Map: tower.js
Map: brand.css
Full: .impeccable/design-full.md (read a section when you need its detail)
