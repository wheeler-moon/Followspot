# SpotPlot Design Guide

Values come from Apple's **macOS 27 UI Kit** (Sketch, v12, 2026-06-23) and are adapted for SpotPlot. The kit itself is not in this repo. Apple's license doesn't allow redistributing it, and the repo is public, so never commit kit files.

All screens follow this guide as of the design refresh (2026-09-30). New or reworked UI must follow it too.

## One design language across SpotPlot

This guide covers every SpotPlot surface. Use the same tokens everywhere so the products feel like one family:

| Surface | How it applies |
|---|---|
| **Desktop app** | Everything below, as written. |
| **iPad app** | Same colors (window, panels, Apple Blue accent, meaning colors), same dark-only rule and grouped lists, same type scale. Use the iPad's native controls (SwiftUI) at iPad sizes; make cue content even larger, since tablets sit further from the operator in a booth. Highlights (yellow and red) and action icons/colors must match the desktop exactly. |
| **Website** | `spotplot-website/styles.css` uses the same tokens (black and `#1C1C1E`/`#2A2A2A` surfaces, Apple Blue `#0A84FF`, `#409CFF` links, meaning colors) with Inter as the web stand-in for the system font. |
| **Printed sheets** | Light, for paper: black headers, gray labels, gel colors as data, `#FFE45C` for color changes, the same yellow/red highlight meanings. Built in `src/pdfGenerator.js`. |

When a color, icon or meaning changes in one place (for example an action's icon or the highlight colors), change it everywhere it appears: desktop, iPad, prints and website screenshots.

## Principles

- **Dark only.** SpotPlot is used at tech tables and in dark booths. There is no light mode.
- **Show content beats chrome.** Cue content (LQ numbers, actions, characters) is read quickly, at a distance, during tech. Make it bigger and higher-contrast than buttons, labels and headers.
- **One accent color: Apple Blue.** It marks what's interactive or selected. Other colors only carry meaning (delete, warning, highlight). No purple anywhere except the iris actions' amethyst in the UI.
- **Native Mac feel.** Use the system font, macOS control heights and corner radii, and capsule-shaped switches.
- **Gel colors are data, not UI.** Gel swatches show the real gel color. Never tint, restyle or theme them.

## Color

### Surfaces and layering
Apple layers dark UI by putting translucent white fills on top of the window background, not by using a separate hex code for each grey.

| Token | Value | Use |
|---|---|---|
| Window background | `#1E1E1E` | Page background (Apple's dark window color) |
| Panel | `#2A2A2A` | Cards, modals, grouped sections |
| Toolbar | `#282828` | Top bar (`AppHeader`), hairline `rgba(0,0,0,0.45)` below |
| Fill 1 | `rgba(255,255,255,0.10)` | Switch-off track, strongest raised surface |
| Fill 2 | `rgba(255,255,255,0.08)` | Bordered buttons (Apple uses 7%), cards |
| Fill 3 | `rgba(255,255,255,0.05)` | Table cells, hover |
| Fill 4 | `rgba(255,255,255,0.03)` | Subtle row striping |
| Fill 5 | `rgba(255,255,255,0.02)` | Barely-there grouping |
| Separator | `rgba(255,255,255,0.10)` | Dividers, cell borders |
| Popover / menu | `#1A1A1A`, shadow `0 18px 48px rgba(0,0,0,0.45)` | Floating panels |

### Text
| Token | Value | Use |
|---|---|---|
| Label 1 (primary) | `#FFFFFF` | Main text, cue content |
| Label 2 (secondary) | `rgba(255,255,255,0.55)` | Supporting text, field labels |
| Label 3 (tertiary) | `rgba(255,255,255,0.25)` | Placeholders, disabled text |
| Label 4 (quaternary) | `rgba(255,255,255,0.10)` | Faint markers, like "—" in empty cells |

### Accent: Apple Blue
| Token | Value | Use |
|---|---|---|
| Accent | `#0A84FF` | Filled controls: default buttons, switch-on track, selected chips, focus ring |
| Accent text | `#409CFF` | Blue **text or icons** on dark backgrounds (spot names, links) |
| Accent tint | `rgba(10,132,255,0.16)` | Selected-row / drag-target background |

### Meaning colors (Apple dark-mode system colors)
Only use these when the color carries meaning.

| Color | Value | SpotPlot meaning |
|---|---|---|
| Red | `#FF453A` | Delete / destructive actions, the red cue highlight |
| Orange | `#FF9F0A` | Warnings |
| Yellow | `#FFD60A` | The yellow cue highlight |
| Green | `#30D158` | Success, confirmations |
| Brown | `#AC8E68` | No-color (NC) and color-change actions |
| Cyan / Amethyst | `#64D2FF` / `#A066D3` (print `#185FA5` / `#6A2C9E`) | Action families only: swap/slide/stay, and iris moves. Also the iris size stick figure (Iris Sizes), with its circle in white |

For highlight **backgrounds**, use the color at 15% opacity (for example `rgba(255,66,69,0.15)`) so the text stays readable.

## Typography

The font is SF Pro through `font-family: -apple-system, BlinkMacSystemFont, sans-serif` (already set in the `<style>` block of `src/index.html`; `src/index.css` is not loaded). "Emphasized" means weight 600 (semibold), or 700 where the table says Bold.

| Style | Size / line height | Weight (default → emphasized) | SpotPlot use |
|---|---|---|---|
| Large Title | 26 / 32 | 400 → 700 | Home screen show titles |
| Title 1 | 22 / 26 | 400 → 700 | Screen titles |
| Title 2 | 17 / 22 | 400 → 700 | Section headers, **cue list LQ numbers** |
| Title 3 | 15 / 20 | 400 → 600 | Dialog titles, **cue list action and character** |
| Headline | 13 / 16 | 700 → 800 | Table column headers |
| Body | 13 / 16 | 400 → 600 | Default UI text, form fields, buttons |
| Callout | 12 / 15 | 400 → 600 | Notes, "When" text in dense cells |
| Subheadline | 11 / 14 | 400 → 600 | Field labels, metadata |
| Footnote / Caption | 10 / 13 | 400 → 600 | Smallest allowed text |

- **Minimum text size is 10px.** The app currently has some 8px and 9px text; raise it during the refresh.
- Buttons and text-field values use **Medium (500) at 13px**.
- **Cue list exception:** the content people read during tech gets Title 2 or Title 3 sizes (15–17px, semibold), so it reads well at a glance. Headers and chrome around it stay at Body 13.

## Controls

### Sizes
macOS controls come in five heights. Use **Regular (24px)** by default, **Large (28px)** for primary actions in dialogs and **Small (20px)** in dense cue cells.

| Size | Height | Corner radius (buttons, pop-ups, segmented) | Text-field radius | Switch (w × h) |
|---|---|---|---|---|
| Mini | 16 | 6 | 6 | 36 × 16 |
| Small | 20 | 6 | 6 | 44 × 20 |
| Regular | 24 | 6 | 6 | 54 × 24 |
| Large | 28 | capsule (fully round) | 7 | 64 × 28 |
| Extra Large | 36 | capsule | 9 | 80 × 36 |

### Buttons
- **Bordered (standard):** fill `rgba(255,255,255,0.07)`, no border, label white Medium 13.
- **Default (primary):** accent fill `#0A84FF`, label white. Use one per dialog, for the main action.
- **Destructive:** use a red label (`#FF4245`) on a bordered button, or a red fill if it's the dialog's main action.
- **Borderless:** text only. It gets a bezel (Fill 3) on hover.
- **Pressed:** add about 5% more white fill. **Disabled:** 50% opacity.

### Switches (on/off settings)
Use a switch for any setting that is simply on or off, like the w/LQ toggle.
- Off track: `rgba(255,255,255,0.10)`. On track: accent `#0A84FF`.
- Knob: a **pill**, not a circle. It's `rgba(255,255,255,0.85)` with a soft shadow, 32 × 20 inside a 54 × 24 track (2px inset).
- Put the label next to the switch. Clicking the label toggles it too.

### Text fields
- Background: the window background. Border: `1px rgba(255,255,255,0.04)`. Radius: 6 (Regular).
- Focus: an accent ring, 3.5px at 50% opacity, plus a 1px solid accent border.
- Value text: white, Medium 13. Placeholder: Label 3.
- Disabled: 50% opacity.

### Segmented controls
Use one to pick between 2–5 options, like highlight: None / Yellow / Red. Regular height is 24px with radius 6, and the selected segment is a lighter fill (`rgba(255,255,255,0.14)`) or the accent.

A **view switch** (Home screen grid / list) sits at the top right of the content it changes, under the top bar, not in it. It's an icon-only segmented control like Finder's: 30 × 24 segments with 14px glyphs on a `rgba(255,255,255,0.06)` track, each with a tooltip ("Grid", "List"). The choice is remembered on this Mac.

### Account button (Home screen)
The person's account sits at the far right of the Home top bar as a button: a 20px head-and-shoulders icon (white on a `rgba(255,255,255,0.16)` circle) followed by their name, on the usual `rgba(255,255,255,0.10)` button fill. It opens the Settings sidebar. Long names end in "…".

### Show logos
Always show the whole logo: fit it inside its space (`object-fit: contain`), never crop it (`cover`) and never round its corners (round the box around it instead, with a little padding). Give a logo a fixed height and let wide logos use up to about twice that in width.

### Welcome (first sign-in)
Shown after the first sign-in on a Mac (and again after Sign Out), on the sign-in screen's own background. It's the first impression, so it takes its time: the sign-in screen's icon grows (to 168px) and moves to its landing spot over 1.6s while everything else fades out (0.9s). Then "Welcome to SpotPlot," (52px, 800; the comma only when there's a name) is revealed left to right (a 1.4s wipe), a beat, the person's first name (30px, 600, Label 2) wipes in (1.1s), another beat, and an Extra Large capsule button slowly fades in where it sits, without moving (1.8s, starting about 6s in). Nothing else on screen. Reduce Motion shows the end state at once.

### Dates and times
Say when something changed the way Finder does, in this Mac's time zone: "Modified today at 3:42 PM", "Modified yesterday at 9:10 AM", "Modified 5 days ago" (up to 6), then the date ("Modified Oct 3", with the year if it isn't this year). In a list column, drop the word "Modified". The cue list says the same with "Saved" beside its title (12px, Label 3; "Saved just now" for the first minute), and hides it first when the window is narrow.

### Removable items in a grid (color frames)
Compact rows, three across: a short label (F1, Perm) beside each box. On hover only, small 16px circles sit inside the box's right edge: a blue `+` (accent on `rgba(10,132,255,0.22)`) for a second gel, and a red `×` on a red tint (`rgba(255,69,58,0.16)`) to remove. The add tile takes the next grid spot instead of a new row: dashed 1px `rgba(255,255,255,0.2)` border, radius 6, accent-blue "+ Add …" label. Hide it when the grid is full.

### Adding more of the same field (cue characters)
When a field can hold a few of the same thing (a cue's characters, up to 3), a small square **+** button (24 wide, the field's height, the same fill as the field, label secondary) sits right after the field. Each added one gets its own row underneath, lined up with the first, led by a quiet "&" and followed by a matching **×** button. The + stays in place but hides once the limit is reached, so rows don't shift. Read-only places join them as "Bob, Matt & Sue". Once picked, the cue list's character reads as a name, not a field: 16px bold white with no fill (the fill comes back on hover or focus). In a cue list box the top rows share one grid (two equal columns plus the 24-wide button column): intensity sits exactly under action, and time spans character plus its + / ×.

### Color frames in the cue list
A lit frame button (F1…) is accent blue in the cue where that spot's color changes (its first color counts as a change) and muted, accent at 35% with 60% white text and no border, when it's the same as the spot's cue before. NC follows the same rule in its brown. The selected iris chip does the same: accent blue where the spot's iris size changes, muted while it stays the same. The iPad shows an unchanged color in Label 2 grey and prints use grey #8a8a8a; prints and the iPad mark changes in yellow.

### Gel chips
A compact way to show a spot's frames in one row: the chips share the row's width (never wrapping), each taking the room its gel number needs, each with a 5px color strip on top (the gel's color; several gels sit side by side; empty is a dashed outline), the frame label below (F1…, Bold 9, Label 3) and the gel number (Medium 11), cut short with "…" if the row is narrow. Fill 3 background, radius 5, 3px apart. The permanent frame gets a gold outline and a gold "PERM" label. Hover shows the full gel. Used in the cue list header's color load.

### Cue flags (iPad)
Quick marks an operator puts on a cue: **Missed** (red, `exclamationmark.triangle.fill`), **Clarify** (orange, `questionmark.circle.fill`), **Idea** (yellow, `lightbulb.fill`). Tapping a cue opens a popover with three big buttons (96×78, radius 14, the color at 16% behind the symbol and label). A flagged cue shows small symbols under its T· number.

### Iris and color row (cue list)
One look and one fallback, the same for every spot. Normal: cell padding 12px a side, chips 4px a side with 2px gaps; NC and F1…F6 always show in full, and the iris sizes take the room that's left, scrolling sideways (‹ ›) if they don't all fit. Fallback: only when that room is under about three sizes (80px), the iris sizes fold into one pill showing the chosen size with a small ▾ that opens them in a pop-up (#2A2A2A, radius 8). While folded, the frames drop the F (1, 2…, 5px a side); the F comes back with the iris sizes. If any spot folds, all do. Target: a 16" MacBook Pro at full screen shows everything for 1–4 spots.

### Selected row and keyboard focus (cue list)
A selected cue row gets an accent wash (`rgba(10,132,255,0.12)`) over every cell, with a thin accent line (55%) above and below, so the cells' own highlights still show through. Anything reached with Tab shows a 2px solid accent ring; a chip group (iris, color frames, the action picker) marks the chip you're on with a 2px white ring. Neither shows for mouse clicks.

### Highlighted rows and row shading (iPad)
A highlighted cue gets its color at 24% across the row plus a solid 5pt bar on its left edge. A highlighted When/Notes line uses 42%. Cue rows alternate between no fill and white at 3.5% so rows are easy to tell apart. In the caller view (spots side by side), each cue is its own card (white 5.5%, 12pt corners, inset 8pt, 8pt gap between cards) so cues read as separate rows and it never looks like a grid; spots inside a card are split by a short, faint line (white 9%, stopping 10pt short of the top and bottom). The LQ column is snug and capped; a long cue number shrinks to fit. Each spot's When box in a row starts at the same height.

Several color frames are written **F1+2** (the F once, frames in number order), on prints and on the iPad.

### Window and top bar
The window has no title bar (`titleBarStyle: 'hidden'` in main.js). The macOS window buttons sit inside the top bar (`AppHeader`, 52px, Toolbar color) at its left, so the bar keeps 88px clear on the left, and 20px in full screen, when the buttons hide. The bar's empty space drags the window, and double-clicking it zooms. Anything clickable in it must opt out of dragging: buttons, fields, menus and links do automatically (index.html), and so does anything styled `cursor: pointer`. Screens without the top bar (license, loading) use the invisible `.window-drag-strip`.

### Reordering (drag)
While an item is dragged, a 2px accent (`#0A84FF`) line shows exactly where it will land: along the top edge of the row under the pointer (top half) or its bottom edge (bottom half). Side-by-side cards (Spot Order) show a taller 4px bar in the gap where the card will land, reaching 8px above and below the cards. Don't highlight the whole row, and show no line where the drop wouldn't move anything. Shared code: `src/dropLine.js`.

### Small questions
A yes/no question SpotPlot asks mid-task (e.g. adding a typed character) uses the Mac's own alert, so it looks like every other Mac app. The safe answer is the default (blue, Return). Don't tie Escape to the default button: macOS then shows it grey instead of blue. An optional "Remember my choice for this show" checkbox goes in the alert; anything remembered can be reset from the menu bar.

### "In progress" label
A feature that works but isn't settled yet says so at the top of its panel: "In progress" in orange (`#FF9F0A`, 12 semibold, no pill), then one short line in secondary text saying it may change in an update. Take it off once the feature is settled.

### Setup dialog (Page Setup)
A large dialog like Pages' print window: the page preview on the left on its own grey (`#38383A`), every page in a scrolling column with a "Page 3 of 12" capsule floating at the bottom; settings on the right in a 340px column. Extra settings fold away under a disclosure row (chevron + semibold 13). Title (15 semibold) and what it's for (12, secondary) at the top; rows with right-aligned labels; Cancel and a blue Save (28px capsules) at the bottom right. Escape cancels, Return saves. Panel `#2A2A2A`, radius 16.

### Color well
For picking a color (`src/components/ColorWell.jsx`), like Pages: a 44×24 well showing the color; click it for a pop-up grid of swatches, with **Show Colors…** for the Mac's own Colors window. Offer Restore Default when it isn't the default.

### Print screen
Preview on the left, what to print and its options in a 260px column on the right (same sides as Page Setup).

### Top bar in a narrow window
Everything in the top bar stays on one line. Words that are nice-to-have drop first (below ~1150px: "iPad", "Send to iPads" → "Send"; below ~900px: "Renumber T·" → "Renumber"), menus shrink before the show name does, and a long back label ends with … . Related add buttons sit together as icons in a small group (`rgba(255,255,255,0.06)`, radius 8), each with a tooltip.

### Act breaks in lists
An act break is shown the way the cue list shows it: its name in orange (`#FF9F0A`), with "Act break" as quiet orange text (75%) beside it. No tinted pill or capital-letter badge. On prints, an act break is a bigger centered title (13pt, heavy, black) on a medium grey bar (`#B0B0B0`) with a 3px black line above and below it, where scene bars are solid black. By default it uses no color, so it looks the same on any printer or copier; a show can pick its own in Page Setup. The cue list hides an act break with no cues; prints always show it.

### Color load chips (dashboard)
A frame as a small rectangle (36–50px × 22, radius 5) in its gel's color with the gel number on it (dark text on light gels, white on dark; several gels side by side). Every spot's frames sit in the same columns with F1, F2… labels over them, PERM last with a gold border; an empty frame is a dashed outline, a frame the spot doesn't have is blank space so the columns still line up.

### Removed color frames
Frames keep their numbers, and a removed one keeps its place wherever frames are shown: a dashed, empty slot with its number (Spot Settings adds **+ Add back**; prints show it faint or "Removed"). The helper is `withGaps` in `src/frames.js` (the iPad does the same in `ShowModel.frames(for:)`).

### Corner notice
A short status that matters on every screen (an update downloading or ready): bottom-right, 16px from the edges, `#2A2A2A`, 12px radius, soft shadow, 13px text, an optional small accent button and a × to hide it. A spinner while something is in progress, a green dot when it's done, an orange dot for something ending, a red dot for something that failed (bottom-left for the license). Don't use it for anything that needs an answer; that's a Mac alert.

### Reading lists (Spot Notes)
Text people read down, like notes per spot. Each column is one panel (`#2A2A2A`, radius 10) with its title in a slightly lighter header band; never a card per item, and never text straight on the window background. Scenes are thin bands across the panel, colored like the cue list's scene bands (green; gold for an act break). Each row: a top line with the LQ bold (the link to the cue), the action symbol (14px), action and character (both secondary grey, the character semibold), and the row's icons on the right; then the text at full width, 14pt with tight lines (18px) so a wrapped note reads as one thought. More space between rows than between lines. Row actions are icons: a green check, always shown; a red trash can on hover. Double-click to edit in place. Columns stay side by side (never wrap to a second row); a window too narrow scrolls sideways.

### Bottom tray
A list of finished items that stays out of the way (Spot Notes → Given): a 36px bar along the bottom (`#232323`, hairline above) with a title, count and Show ▴ / Hide ▾; open, it shows compact rows up to about a third of the window, scrolling on its own. Whether it's open is remembered.

### Sidebars
A tool sidebar sits on the right of a screen's content (the cue list's Notes): 300px, `#232323`, a dark hairline on its left, a 44px title row (no close button: the top bar's toggle opens and closes it), then its content scrolling on its own. A button at the far right of the top bar toggles it: an icon rather than a word (the Notes sidebar's is a page with a pen), accent tint and accent text while open, and an optional yellow count badge. It slides in and out (width 0 ↔ 300px, 240ms, `cubic-bezier(0.2, 0.8, 0.2, 1)`, so the content makes room as it comes; instant when the Mac is set to reduce motion). Whether it's open is remembered on the Mac.

### Settings-style grouped rows
For settings and account screens, like macOS System Settings: a group title (Body 13, semibold, Label 1) above a rounded group (Fill 3, radius 10) of rows separated by hairlines (Separator, inset 12px). Each row is at least 36px: label on the left (Body 13, optional Subheadline 11 hint in Label 2 below), value (Label 2) or a control (Regular 24px button, switch) on the right. Rows that are links show `›` (opens something in the app) or `↗` (leaves the app) in Label 3 and turn accent text on hover. A short footer (Subheadline 11, Label 2) can sit under a group. Example: `src/components/SettingsPanel.jsx`.

### Right-click (context) menus
Use the **real macOS menu**, not one we draw: send the items to main.js with `ipcRenderer.send('show-context-menu', items)` (`{ id, label, enabled, checked, submenu }` or `{ type: 'separator' }`); the chosen item comes back as `context-menu-action` with its id, and `context-menu-closed` when it goes away. macOS handles the look, keyboard and dark mode. First line: a disabled item saying what was clicked ("Spot 1 · LQ 20"). Title Case labels, "…" when the item opens a box or asks first, a checkmark for on/off items (Ignore Cue, highlight colors), separators between groups, and a submenu rather than a long list (Highlight ▸). Gray out what can't apply instead of hiding it. While the menu is open, the clicked item gets a 2px accent (`#0A84FF`) outline, like Finder.

### Menus attached to a control (cue list action menu)
A custom menu that opens from a control stays attached to it: it opens below if it fits in the visible list, else above, else on the roomier side with its own scroll, and never past the window's edges. It lives inside the scrolling content (position absolute in the control's box, not fixed to the window) so it scrolls smoothly with the list, closes once the control scrolls out of sight, and closes on Escape or a click anywhere else.

### Pop-up buttons (dropdowns)
Height 24px, radius 6, bordered-button fill, with a chevron on the right.

## Surfaces

| Surface | Radius | Notes |
|---|---|---|
| Window | 16 | Set by macOS |
| Popover | 20 | `#1A1A1A`, large soft shadow |
| Alert / confirm dialog | ~16 | 260px wide, 16px margins. Title Bold 13, description Regular 13, two 28px buttons side by side |
| Cards / panels inside screens | 10–12 | Fill 2 on the window background |
| Table cells | 0–6 | Separator borders, Fill 3 hover |

## Spacing
Use a **4px grid**: 4, 8, 12, 16, 20, 24. Dialog and panel margins are 16px, which is what the kit's alerts use. Put 8px between related controls and 16–24px between groups.

## Motion
Apple-style: calm, smooth and quick to settle. Things ease into place; they never bounce or spin.
- **Easing:** `cubic-bezier(0.22, 1, 0.36, 1)` (fast start, long gentle finish) for anything that moves.
- **Durations:** hover and press 0.2–0.5s; entrances 1–1.4s; nothing loops.
- **Hover and press:** buttons grow to 103% on hover and 97% while pressed; cards and plans lift 4px with a slightly lighter fill and brighter border; screenshots zoom 1.5%.
- **Entrances (website):** content rises about 44px while fading in as it scrolls into view (screenshots also grow from 95%); items in a row are staggered 40–90ms apart. The hero eases in line by line on load, and its screenshot grows from 90% to full size as it scrolls up the screen. Gradient headlines sweep their color in.
- **Website scenes:** the iPad section fades up softly from black to a full blue gradient (no hard edge); "SpotPlot for iPad" pulls back from inside its letter l until black surrounds see-through words. Three iPads slide out from behind one another as they scroll in.
- **Website swipe rows:** cards run off the right edge, with round ‹ › buttons below. Tall picture cards carry a caption underneath (white lead, grey rest); black cards on a `#161617` band have a line icon and a round + that shows their picture.
- **Reduce motion:** when the system's Reduce motion setting is on, nothing moves; only colors change. The page must read fine with motion off or scripts blocked.
- In the app, keep motion small and functional (menus, sheets, highlights). Big entrances belong on the website.

## Implementation notes
- Styles are currently inline objects in each screen, with hard-coded hex values; for example `#2a2a2a` appears about 120 times. As part of the refresh, move these values into one shared file (for example `src/theme.js`) and import them. Then a future color change is one edit, not a hunt through every screen.
- The kit's cursor SVGs don't need to be used. macOS supplies cursors, so use CSS `cursor` values.
