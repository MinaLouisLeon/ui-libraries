# 00 — Concept: Mihawk UI library + Mihawk Studio

Status: idea (not started); all open questions closed on 2026-12-18 (§9). Names: **Mihawk UI**
(the component library) and **Mihawk Studio** (the app that decides how the components look).

## 1. What we are building

Three things, built in this order:

1. **Mihawk UI**: our own library of animated, effect-rich UI components. Every component is
   designed and written by us. libraries.dev is a reference for the *kind* of effects people want
   (glow borders, thinking indicators, liquid surfaces, voice-reactive light, screen
   transitions), not something we copy. Our components get their own names, shapes, motion and code.
2. **Mihawk Studio**: an app for choosing how each component looks and moves: pick a component,
   change its settings, compare versions, save the result as a **look**. For now the Studio only
   decides looks. It doesn't build screens.
3. **Connection to mihawk-design** (later): how mihawk-design projects use Mihawk UI components
   and Studio looks. §8 lists the options. This document doesn't choose one, but the first two
   parts are designed so every option stays open.

## 2. Principles

- **Original work.** No code, names, visual signatures or demo layouts taken from other libraries.
  We can be inspired by an idea ("a light that travels along a border"), but we design our own
  version of it.
- **One description per component.** Every component's settings are written once, as a zod
  schema in pure TypeScript. The library, the Studio's controls, saved looks and (later)
  mihawk-design's validation and MCP tools are all built from that one description.
- **Token-first.** Colours, radii, spacing and type use the same token names as mihawk-design's
  starter kits (`$color.primary`, `$color.surface`, `$radius.md`, `$typography.label.md`, …). A
  look made in the Studio therefore re-themes when a project's `tokens.json` changes.
- **Pausable and seekable.** Every animated component accepts `paused` and `time` (ms), so it can
  render one exact frame. mihawk-design takes screenshots with `html-to-image`, so we need this
  from day one.
- **Respect the user.** Every component handles `prefers-reduced-motion`, pauses when off-screen,
  and keeps text readable.
- **Cheapest technique that looks right.** Use CSS/SVG first, then Canvas 2D, then WebGL2 only when
  the effect needs it. Browsers allow only about 16 WebGL contexts per page, so WebGL components
  share one context or fall back.

## 3. The component library (Mihawk UI)

### 3.1 Kinds of components

| Kind | What it is | Examples |
|---|---|---|
| **Base** | Plain UI pieces matching mihawk-design's kit list | button, icon button, text field, card, chip, badge, avatar, switch, toast, dialog |
| **Effect wrapper** | Wraps any child and adds a visual effect | edge light, material surface, voice glow, reveal loader |
| **Standalone animated** | A self-contained animated element | thinking indicator, voice ring |
| **Group** | A container whose children affect each other | liquid merge group |
| **Transition** | Motion between two views or states | screen wave transition, shared-element morph |

Base components are styled only through tokens, so a project's kit can switch to Mihawk UI
without changing its token names.

### 3.2 First set of effect ideas (ours to design)

Each item is an idea area, not a spec. The visual design is done in the Studio (§5).

| Idea | Our take (draft) | Main settings | Web technique | React Native technique |
|---|---|---|---|---|
| **Edge light** | A light that moves along the edge of any element, with modes: travel, breathe, focus (lights up on focus/hover) | colour (token or gradient), speed, width, intensity, mode, trigger | CSS conic gradient + mask; SVG fallback | Skia |
| **Thinking indicator** | A small animated mark for "AI is working", with a set of named states (idle, thinking, searching, writing, done, error) that blend into each other | state, size, colours, speed | Canvas 2D | Skia |
| **Material surface** | Buttons and badges that look like a material (metal, glass, frosted, holographic) and react to the pointer (web) or phone tilt (native) | material, tint, reflection strength, pointer/tilt response | WebGL2 (shared context) with a static CSS fallback | Skia shader (SkSL) |
| **Liquid group** | Children that melt together when close and separate smoothly | blur, threshold, fill, motion preset | SVG filter (blur + alpha threshold) | Skia (blur + colour-matrix) |
| **Voice glow / voice ring** | Light that reacts to sound level: a glow under an element or a ring of its own | level source (mic / number), sensitivity, attack, release, colours, state | Canvas 2D + Web Audio | Skia + an audio-level module |
| **Reveal loader** | A placeholder that animates while an image loads, then resolves into the image | pattern (pixels, noise, sweep), speed, reveal duration | Canvas 2D (built: no WebGL context per image) | Skia picture of the same cells |
| **Screen wave** | A screen transition that starts from the pressed element and sweeps to the next view | origin, direction, colour, duration, easing | Canvas 2D (built: a coloured wave covers the swap; fade with reduced motion) | Skia path + Reanimated |

Mascot avatars were considered and dropped (2026-12-18).

**First set (decided):** **Edge light**, **Thinking indicator**, **Material surface** and
**Liquid group**, each built for both React and React Native. Together they cover every technique
(CSS, Canvas 2D, GPU shader, SVG filter) and every kind (wrapper, standalone, group), so the whole
system is proven before the rest are added.

On React Native every effect is drawn with
[React Native Skia](https://shopify.github.io/react-native-skia/) and animated with Reanimated.
Skia also runs on the web (CanvasKit), which can show the native version of an effect in a
browser. **Checked** with a spike at the start of step 6 (§3.4, "Skia on the web"): it works,
with limits. **Decided:** the native view is not in the web Studio; it comes with the merge
into mihawk-design (step 7), in a window of its own.

### 3.3 Shape of one component definition

```ts
// packages/core/src/effects/edgeLight.ts (pure TS: no React, no DOM)
export const edgeLight = defineEffect({
  id: "edge-light",
  name: "Edge light",
  kind: "wrapper",
  params: z.object({
    mode: z.enum(["travel", "breathe", "focus"]).default("travel"),
    color: ColorOrGradientRef.default("$color.primary"),
    width: z.number().min(0.5).max(8).default(1.5),
    speed: z.number().min(0).max(4).default(1),
    intensity: z.number().min(0).max(1).default(0.7),
    trigger: z.enum(["always", "hover", "focus", "active"]).default("always"),
  }),
  states: [],                    // named states, for components that have them
  platforms: ["web", "native"],  // where an implementation exists
});

// packages/react/src/EdgeLight.tsx: the React (web) implementation of that definition
export function EdgeLight(props: EffectProps<typeof edgeLight> & { children: ReactNode }) { … }

// packages/native/src/EdgeLight.tsx: the React Native implementation, same props
export function EdgeLight(props: EffectProps<typeof edgeLight> & { children: ReactNode }) { … }
```

Both implementations take the same props from the same definition, so a look made in the Studio
works the same on web and native. A shared test checks that each platform accepts every param the
definition declares.

The `core` package holds every definition and has no UI. mihawk-design's `src/schema` must stay
pure TypeScript (its architecture rule 1), and `core` follows the same rule so mihawk-design can
import it later.

### 3.4 Built so far

**Edge light** (step 2a):
- Settings: mode, color, width, glow, length, speed, intensity, radius, trigger.
- The motion is pure maths in `core` (`edgeLightFrame`, `edgeLightStops`), so web and native show
  the same frame for the same `time`. Both components also take `engaged` to force the triggered
  state (for the Studio and screenshots).
- Web: CSS conic gradient with a ring mask, drawn outside React renders (no re-render per frame).
  It pauses when off screen.
- Native: Skia `RoundedRect` stroke with a `SweepGradient` on the UI thread (Reanimated).
  - The canvas reaches past the view so the glow isn't cut off.
  - Triggers: "hover" follows a pointer and "press" follows touch. Phones have no focus ring, so
    "focus" only follows `engaged`.
- Checks:
  - Each platform package has a `parity.typetest.ts`; typecheck fails if a component stops
    accepting every setting of its definition.
  - The React package's browser tests are left out of its typecheck. Bun installs several copies
    of vitest, and the screenshot matcher types attach to another copy. Vitest still runs them.
- Not checked yet:
  - The native version is typechecked and bundled (`expo export`), but not yet run on a phone.
  - The Skia-on-web (CanvasKit) preview check from §3.2 was put off to the Studio editor, then
    again (see Studio editor below). It is now planned with the first effect of step 6.
    CanvasKit already runs in Node tests (see Material surface).
- Known bug (found in step 2d): `html-to-image` drops the CSS mask that cuts the gradient down to
  a ring, so captures show the whole box filled. `capture.browser.test.tsx` marks it with
  `it.fails`, which turns red once it is fixed.

**Thinking indicator** (step 2b):
- A group of dots (5–12) with six states:
  - idle: a dim breathing ring
  - thinking: a turning ring with a wave
  - searching: a sweeping head with a trail
  - writing: a bouncing line
  - done: a check mark, in `doneColor`
  - error: an exclamation mark, in `errorColor`. An X was tried first, but with an even number of
    dots its centre became a small square and didn't read clearly.
- Changing state moves each dot from its place in the old state to its place in the new one
  (`transition` ms, eased). Both poses keep animating while they blend.
- Decisions:
  - With `time` set, the indicator shows that frame of the current state with no morph, so
    screenshots are exact.
  - Paused in the middle of a morph, it holds the in-between frame.
  - Interrupting a morph starts the new one from whichever state was more visible.
- The poses are pure maths in `core` (`thinkingPose`, `thinkingFrame`). Web draws on a `<canvas>`
  at the device pixel ratio. Native draws a Skia picture on the UI thread.
- Accessibility: both expose the state as a status label ("Thinking", "Done", …), which can be
  changed with `label`.
- The native version is typechecked and bundled, but not yet run on a phone.

**Material surface** (step 2c):
- A surface behind any element in four materials: metal (brushed, with a sliding highlight),
  glass (almost clear, lit edges, a streak of light), frosted (milky and grainy, a soft glow) and
  holo (a pastel rainbow film).
- Settings: material, tint, tintAmount, reflection, response, speed, radius, rim. Plus `light` to
  fix the light's direction (for the Studio and screenshots).
- Decisions:
  - **Glass and frosted don't blur what's behind them.** They are self-contained looks, so web,
    native and screenshots match; `html-to-image` probably can't capture a real background blur.
    A real blur (CSS `backdrop-filter`, Skia `BackdropBlur`) can be added later as an option.
  - **One shader, two platforms.** The shading function is written once, in the subset that both
    GLSL ES 3.00 (WebGL2) and SkSL (Skia) accept, and lives in `core` as text. Each platform adds
    a small entry point; the GLSL one flips y. Squares use `x * x`, because `pow()` is undefined
    for negative numbers in both languages; this caused hard edges in the first version.
  - **One shared WebGL2 context on web**, as §2 promised. Each surface draws through it and copies
    the frame into its own 2D canvas, which page captures can read. Without WebGL2, or while the
    GPU context is lost, a static CSS look is shown.
  - **Light:** on web it follows the pointer anywhere on the page. On native it follows the
    phone's tilt (Reanimated rotation sensor). The sensor is only on while the surface animates
    (not when paused, at a fixed `time`, with reduced motion or a fixed `light`).
- Checks:
  - The SkSL shader is compiled and drawn with CanvasKit 0.41.0 in a Node test. That is the
    version React Native Skia ships for web; the Skia inside the phone build can differ slightly.
  - The same pixels from CanvasKit (Skia) and from WebGL in Chromium match within rounding for all
    four materials.
  - Browser tests check that WebGL2 is really used, that frames can be read from the 2D canvas,
    that 20 surfaces share one context, and that the CSS fallback works.
- Not checked yet: running on a phone, including the tilt sensor.

**Liquid group** (step 2d):
- A group of `LiquidItem`s that melt together when close and pull apart like liquid, e.g. a
  button that splits into several actions. Each item has an open place (`x`, `y`) and a closed
  place (`closedX`, `closedY`, default the group's centre). Items that move shrink while closed
  (`closedScale`, default 0.55) and hide their content; an item that stays keeps its size.
- Settings: state (closed/open), fill, blur, motion (snappy, bouncy, smooth), stagger, speed.
- Decisions:
  - **Springs are closed-form maths in `core`** (`spring.ts`), not a physics step per frame. The
    same `time` gives the same frame on both platforms, and an interrupted spring restarts from
    its current place and speed, so reversing mid-way has no jump.
  - **The melt is blur + alpha threshold**: an SVG filter on web, a Skia layer paint
    (`Blur` + `ColorMatrix`) on native, both with `LIQUID_ALPHA_MATRIX` from `core`. The blur is
    capped at a third of the smallest item, so small items don't vanish.
  - Only the liquid shapes are filtered; item content sits above them and stays crisp.
- Checks:
  - Core tests cover the springs (all three damping cases, continuity when interrupted), stagger
    and item frames. A CanvasKit test checks that blur + threshold really joins two nearby shapes.
  - Browser tests include a reviewed screenshot, and an `html-to-image` capture that keeps the
    bridge between two items.
- Not checked yet: running on a phone. The native version is typechecked and bundled.

**Studio editor** (step 3):
- **Gallery**: every registered effect as a live tile with the look's settings, filtered by kind.
  Tiles show the effect at work (Edge light forced on, Liquid group opening and closing).
- **Editor**: the effect on a stage, with the state bar and playback below and
  the inspector on the right.
- **Inspector**: built from each setting's zod schema, read through zod's JSON Schema output:
  - a number with limits gives a slider with a number box
  - a list of choices gives a segmented control (up to 4) or a dropdown
  - a colour gives the project's colour tokens first, then a custom colour; Edge light's colour
    can switch to a gradient (type, angle, stops)
  - a radius gives the radius tokens or a custom number
  - a yes/no gives a checkbox, a number without limits a number box
  - any other shape gives a JSON text box, so a new setting always gets a control

  Each value is checked against its setting before it is stored; a refused value shows the
  setting's own error message (for unions, the clearest one) and is not stored.
- **Look ops** (`apps/studio/src/looks/ops.ts`): every change goes through it, as planned in
  §5.3. Settings are stored in `components[<effect id>].presets.default.params`, only where they
  differ from the defaults; empty presets and components are removed. A test checks that the
  result passes `validateLook`, so step 4 can save it as it is. The Studio reports every change
  through `onLookChange` and starts from `initialLook`, for the step 4 `api` and mihawk-design.
- Decisions:
  - **States are previewed, not stored.** The app decides an effect's state at run time, so
    `state` is left out of the inspector and the state bar only changes the preview. Edge light's
    trigger is previewed the same way: Real (follow pointer and focus), On or Off.
  - **Playback:** Play shows the effect live, so morphs and springs show. Pause holds the frame.
    The time slider shows a fixed `time`; this scrubs the looping motion, not a morph or spring,
    which `time` skips by design (§2).
  - **Speed and reduced motion are a preview-only provider.** `MihawkMotionProvider`
    (`@mihawksolutions/react`) scales the clock every web component runs on, so 0.25× also slows
    morphs and springs, and it can force reduced motion for the components below it. It never
    changes a setting. React Native doesn't have it yet; the Studio is web-only for now.
  - **Stage options:** light or dark mode, plain, grid or busy background (busy shows how glass
    holds up), width (fill, tablet 768, phone 390), right-to-left, and placing the effect alone,
    in a card or in a form.
  - **The Studio never touches the page URL.** It keeps the open effect itself, or a host controls
    it (`openEffect` + `onOpenEffect`; replaced by `location` + `onNavigate` in step 4). Only the
    standalone app (`StandaloneStudio.tsx`) keeps it in the URL hash (`#/effect/<id>`), so inside
    mihawk-design the host keeps its own routing.
  - The Studio's own styles stay inside `.mihawk-studio` with the `ms:` prefix; buttons and form
    controls are reset there, not globally.
- Checks: unit tests for field detection and look ops (including a made-up effect whose new
  settings still get controls), and a `studio-browser` Vitest project that runs the Studio in
  Chromium: gallery and filter, every setting has a control, edits and resets reach the look,
  bad values are refused, gradients, states, triggers, pause/scrub/play and stage options.
- **Not done here: the Skia-on-web check.** Previewing the native components needs
  react-native-web, Reanimated and Skia's CanvasKit loader on the web, and a Babel pass for the
  worklets plugin, which the Studio's Vite setup doesn't have. It was checked later with a spike
  (step 6, "Skia on the web" below).

**Looks** (step 4):
- **`api` prop** (`apps/studio/src/looks/api.ts`), as planned in §5.3. Everything that leaves the
  Studio goes through it: list, save and delete looks, keep the imported tokens file, export a
  file and ask for a file. All methods are async, so mihawk-design's Tauri API fits the same
  shape. The web app passes `createBrowserApi()` (local storage under the versioned prefix
  `mihawk-studio/v1/`, downloads, the browser's file picker). Without an `api` the Studio keeps
  looks in memory and hides export and import.
- **Looks screen**: the open look (name, Save, Export, Import, New), the saved looks (Open,
  Duplicate, Export, Delete) and the tokens in use. The header shows the open look's name, an
  "unsaved" marker when there is work to lose, and Save. Opening, importing or starting a new look
  over unsaved changes, and deleting, ask once more in place (no browser dialogs). On start, the
  last saved look opens.
- **Reading look files** (`readLook` in ops.ts, `readLookText` in `looks/files.ts`): a file is
  checked with `validateLook`, but the look kept is the file itself, not the validated copy, which
  has every default filled in. Values equal to a default are dropped, as `setParam` does. Parts the
  Studio doesn't edit yet (button variants, other presets, the `tokens` path) go through import and
  export unchanged. A bad file, or a damaged saved look, shows each problem with its exact path
  (`components › edge-light › presets › default › params › width`). A file from an older format is
  migrated, and the Studio says so.
- **Export**: `<name>.look.json`, two-space JSON, only the stored values.
- **Tokens import**: a mihawk-design `tokens.json`, checked against core's `Tokens` schema, with
  errors by path. It replaces the tokens the previews use and is kept by the `api`.
  **Decision:** tokens are kept apart from looks. A look refers to tokens by name
  (`$color.primary`), so one look works with any project's tokens. Imported tokens are not written
  into the look, and its optional `tokens` path is left as it is.
- **Compare** (`/compare/<id>`): two to four versions of one effect side by side. A version is the
  open look, a saved look or the defaults. All of them share one playback (play, pause, scrub,
  speed, reduced motion) and one light/dark mode, so they move in step. Under each version are
  the settings that any version changes, with the differing ones in bold. "Use these settings"
  copies that version's settings for the effect into the open look (`copyEffectSettings`).
- **Navigation**: `openEffect` + `onOpenEffect` became `location` + `onNavigate`, a short path
  (`/`, `/effect/<id>`, `/looks`, `/compare/<id>`; `navigation.ts`). The standalone app keeps it
  in the URL hash. Without `onNavigate` the Studio keeps it itself.
- Checks: unit tests for the new ops (rename, duplicate name, copy settings, reading files with
  defaults dropped and untouched parts kept, issue paths), files (names, export → import round
  trip, bad JSON, newer format, tokens errors), navigation and the browser `api` (jsdom). Studio
  browser tests: save and reload, rename/duplicate/delete, the discard confirmation, a damaged
  saved look, export contents, a bad and a good import, a tokens import that changes the stage
  colour and is kept, and Compare (versions, add/remove, "Use these settings"). A real mihawk-design
  `tokens.json` (the Desktop / Web starter kit) is a test fixture, and the standalone app is run
  once end to end with real local storage and the URL hash.
- Next: §8 says how looks are used inside mihawk-design projects is decided after this step, so
  that choice (options A–C) is now due.

**Base components: Button, Card, Text field** (step 5a):
- **Scope:** the first three of mihawk-design's 18 starter-kit components. The rest (icon button,
  chip, badge, avatar, checkbox, radio, switch, search field, list item, tabs, top bar, sidebar,
  sidebar item, toast, dialog) follow in later parts of step 5.
- **One definition in core, two implementations.** `defineComponent` (`core/src/components/`)
  describes a component the way the kit file does: the same variant axes and values
  (Button: kind × size × state; Card: style; Text field: state), a style per part (the kit's
  named nodes: root, icon, label, box, input, helper) with token references, and overrides that
  apply when variants match, in order. `resolveComponent` turns one variant into raw colours and
  pixels; `@mihawksolutions/react` writes them as CSS (the way mihawk-design's renderer does:
  logical padding, `lineHeight` as a multiple, `box-shadow`), and `@mihawksolutions/native` as
  RN styles (`boxShadow` layers, line height in pixels).
- **Kits:** mihawk-design has three starter kits, iOS, Android (Material 3) and Desktop / Web,
  made by the same code. They share token names and differ only in their tokens and a few
  measurements: control height (50 / 40 / 36), button radius (Material: pill), field radius,
  icon size and the text field's style (iOS: filled, others: outlined). Core has these as `KITS`
  and each kit's tokens as `KIT_TOKENS`, and a definition's styles are built per kit.
  `MihawkThemeProvider` takes `kit` ("ios", "material" or "desktop"; default "desktop"), and
  without `tokens` uses that kit's tokens.
- **Tokens:** core's `Tokens` now also reads `spacing`, `typography` and `shadow`
  (`resolveSpacing`, `resolveTypography`, `resolveShadow`). They're optional, so older tokens
  files still read. `DEFAULT_TOKENS` holds the starter kit's values for all five groups.
- **The kit files are the test.** The `cmp_button.json`, `cmp_card.json`, `cmp_text_field.json`
  and `tokens.json` of all three kits, as mihawk-design's own kit code writes them, are core
  fixtures (the Desktop / Web files are also what a new project from that kit contains). A test
  applies each file's base and overrides for every variant combination, merged the way
  mihawk-design merges them, and checks our definition gives the same style per part in that
  kit, and that `KIT_TOKENS` equals each kit's tokens.
- **Props, the same on both platforms** (`ButtonOptions`, `CardOptions`, `TextFieldOptions` in
  core; `ImplementsOptions` in each `parity.typetest.ts`):
  - Button: `kind`, `size`, `disabled` (the kit's `state`), plus `label` and `icon`.
  - Card: `variant` for the kit's `style` axis, as `style` is already the platforms' style prop.
  - Text field: `label`, `helper`, `error` (true, or a message shown in place of the helper),
    `disabled`. Disabled wins over error.
  - Like effect states, hover, focus and press come from real interaction, not props.
- **Our additions to the kit** (the kit is a still design and doesn't say): hover and press tint
  a button with its label colour (8% / 16%); keyboard focus shows a 2px primary ring (web); a text
  field's border turns primary while typing; the placeholder is the muted text colour (native).
- **Accessibility:** web Button is a real `<button type="button">`; Text field's label is linked
  to the input, the helper or error describes it (`aria-describedby`) and errors set
  `aria-invalid`. Native uses Pressable with the button role and disabled state, and the text
  input gets the label as its name and the helper or error as its hint.
- **Fonts:** web asks for the token's family under mihawk-design's bundled name first ("Inter
  Variable", "Roboto Variable"), then the family, then the system UI font (generic names
  unquoted); no font files are bundled. Native leaves the family to the platform (an app that loads Inter can pass it
  through `style`).
- **Not in this step:** editing base components in the Studio, and styling them from a look's
  `components.button.variants` (style + effects). Both depend on how looks are used in
  mihawk-design projects (§8, options A–C), which is still to be decided. Keeping the kit's names
  and axes keeps option C open. Base components can already sit inside effect wrappers
  (`<EdgeLight><Button/></EdgeLight>`).
- Checks: core tests (kit parity for every variant, token resolvers, resolved values, font
  fallbacks); browser tests (button role and type, disabled, kit colours and sizes, keyboard-only
  focus ring and none after a click, font fallbacks, card shadow and border, label/helper/error
  wiring, typing, sizes per kit) and screenshots of every button kind and size, both cards and
  every text field state, in light and dark, plus each kit side by side. Native: typecheck with
  parity, a "Base components" section in the preview app (in the phone's kit), and the Android
  bundle (`expo export`). Not yet run on a phone.

**Kit controls: Icon button, Search field, Checkbox, Switch, Radio, Chip** (step 5b):
- **Scope:** six more kit components, in the same way as step 5a. Still to come: badge, avatar,
  list item and toast (5c), then top bar, tabs, sidebar, sidebar item and dialog (5d).
- **More of the kit file is checked.** A part's style can now also have a fixed `width`,
  `minHeight`, `visible` (a checkbox's check mark, a radio's dot), `x`/`y` (a switch's knob), a
  built-in `icon` and text `align`, and the kit test compares all of them. The fixtures now
  include each kit's `icons.json`. Each kit folder holds only the components built so far, and a
  test fails if a kit file has no definition. Kit metrics now also have `navBarHeight` and
  `tabBarHeight` (for 5d). Kit-specific shapes come from the kit file: the search field is a
  36-pixel pill on iOS, a 56-pixel pill on Material and a 36-pixel rounded box on Desktop; the
  switch track is 51 × 31, 52 × 32 or 36 × 20; Material chips have small corners.
- **Built-in icons.** The kits name icons from Lucide (iOS, Desktop) or Material Symbols. We
  don't ship an icon set: components that draw an icon themselves (check mark, magnifier, the
  icon button's default plus) name a **role** (`check`, `search`, `add`, …), and core's
  `GLYPHS` hold a simple stroked glyph per role, drawn for Mihawk UI (a 24-unit grid, 2-unit
  round strokes). Web draws them as SVG, native with Skia. Icons the app passes in (a button's
  or chip's icon) are the app's own. Only the roles used so far have glyphs.
- **Props, the same on both platforms** (`IconButtonOptions`, `SearchFieldOptions`,
  `CheckboxOptions`, `SwitchOptions`, `RadioOptions`, `ChipOptions`):
  - Icon button: `kind` (standard, filled), `disabled`, plus `label` (its accessible name, and
    the tooltip on web) and `icon` (default: a plus).
  - Checkbox and Switch: `checked`, `disabled`, plus `label`, `defaultChecked` and
    `onCheckedChange`. Leave out `checked` and the control keeps its own state.
  - Radio: `checked`, `disabled`, plus `value` and `label`. A `RadioGroup` (`value`,
    `defaultValue`, `onValueChange`, `label`, `disabled`) checks the radio whose value matches.
  - Chip: `selected`, `disabled`, plus `label`, `icon`, `defaultSelected`, `onSelectedChange`.
  - Search field: `disabled`, plus `label` (default "Search"; the field shows no label).
- **Our additions to the kit:** the kit files have no disabled state for these six, so disabled
  shows at `DISABLED_OPACITY` (0.4, like Button). Hover and press tint icon buttons and chips
  like buttons, and keyboard focus shows the primary ring (on the box, ring or track of a
  toggle). The search field shows a 2-pixel primary ring inside the box while typing. The
  switch's knob slides in 150 ms, instantly with reduced motion; on web it follows the Studio's
  time scale; it mirrors in right-to-left layouts.
- **Accessibility:** on web, Checkbox and Radio are real hidden `<input>`s inside their
  `<label>`, so Space, arrow keys between radios, forms and screen readers work as usual; Switch
  is a `<button role="switch" aria-checked>`; Chip is a toggle `<button aria-pressed>`; Search
  field is an `<input type="search">` named by `label` inside a search landmark. On native the
  same roles: checkbox, switch, radio, radiogroup, togglebutton, button and search, with their
  checked and disabled states.
- Web Button now shares its hover, press and focus handling with the new controls
  (`interaction.ts`); its behaviour and screenshots are unchanged.
- Checks: core kit test for all nine components in every kit and variant (verified to fail
  when a knob position or an icon role is wrong); browser tests (roles and names, click and
  keyboard toggling, controlled and uncontrolled state, arrow keys in a radio group, disabled,
  kit colours, sizes per kit, the knob's position in LTR and RTL, slide time with reduced motion
  and a time scale, a keyboard-only focus ring on a toggle's box and track) and screenshots of every control in light and dark and in each kit. Native:
  typecheck with parity, the controls added to the preview app's "Base components" section, and
  the Android bundle. Not yet run on a phone. Two things to watch first on a device: the switch
  knob slides by animating its `start` position with Reanimated, and each built-in glyph is its
  own small Skia canvas (fine for a form, worth checking in long lists).

**Kit display components: Badge, Avatar, List item, Toast** (step 5c):
- **Scope:** four more kit components, made the same way. The last five follow in 5d.
- **Kit test:** all 13 components so far are checked in every kit and variant. Parts can now
  also say `mirrorInRtl` (the list item's chevron), and the test compares it. The avatar's
  picture is a part placed at 0, 0 over the initials, as in the kit file; the test caught that
  offset when it was first left out. New glyphs: `chevron`, `info`, `success`, `error`.
- **Props, the same on both platforms** (`BadgeOptions`, `AvatarOptions`, `ListItemOptions`,
  `ToastOptions`):
  - Badge: `tone` (neutral, primary, success, danger), plus `label`.
  - Avatar: `size` (md 40, sm 32, lg 56), plus `initials`, `image` (a URL) and `label` (who it
    is; default the initials). The initials show when there is no picture or it fails to load.
  - List item: `disabled`, plus `title`, `subtitle` (one line, cut with an ellipsis), `icon`,
    `chevron` and `onClick` (web) or `onPress` (native).
  - Toast: `tone` (neutral, success, error), plus `message` and `icon` (replaces the status
    icon).
- **Our additions to the kit:**
  - A list item is a button only when it can be pressed (`onClick` / `onPress`): it then shows
    the chevron by default, tints on hover and press, and shows the keyboard focus ring.
    Without one it is a plain row with no chevron, since a chevron promises an action.
  - Disabled list items fade to `DISABLED_OPACITY`.
  - The chevron flips in right-to-left layouts (web: CSS `:dir(rtl)`, via one shared style
    React adds once; native: `I18nManager.isRTL`).
  - Toast is only the message. Showing, stacking and hiding toasts is left to the app for now.
- **Accessibility:** Avatar is one image named by `label` (the initials and picture are hidden
  from screen readers). Toast is a live region: `role="status"` on web, or `alert` for errors.
  On native, Android uses a live region (assertive for errors) and iOS announces the message.
  List item is a button only when pressable.
- Checks: core kit test for all 13 components; browser tests (badge tones, avatar sizes,
  picture and fallback when it fails to load, list item as row or button, height and colours
  per kit, one-line subtitle, chevron flipped in RTL, disabled, toast status and alert roles,
  tone icon colour) and screenshots in light and dark and in the iOS and Material kits
  (the pointer is moved away first, so no row shows its hover tint). Native: typecheck with
  parity, preview app section (with a built-in picture, so the preview loads nothing online),
  and the Android bundle. Not yet run on a phone.

**Kit navigation components: Top bar, Tab bar, Sidebar, Sidebar item, Dialog** (step 5d):
- **Scope:** the last five kit components, so all 18 of mihawk-design's kit components now have
  a definition. The kit fixtures were refreshed from mihawk-design's current kit code (schema 6;
  the Desktop files were schema 5 before, with the same content).
- **Kit test:**
  - A definition can name the `kits` that have it: Sidebar and Sidebar item are in the Desktop
    / Web kit only, and the test checks that the other kits really have no such file. They
    still draw in any kit.
  - The tab bar's parts depend on the kit, as in the kit files. Desktop has top tabs with an
    underline (`tab`, `label`, `line`). Phones have a bottom bar with an icon in an indicator
    (`tab`, `indicator`, `icon`, `label`), and Material tints the indicator when active. The kit
    numbers its three tabs, and the definition keeps that numbering so the test compares the
    whole file. `resolveTabBar` gives platforms one active and one inactive tab, so any number
    of tabs can be drawn.
  - The dialog's buttons are Button instances in the kit (ghost and primary, small). The test
    checks `DIALOG_ACTIONS` against them, and both platforms use it.
  - A new test checks that every built-in icon of every component, in every kit and variant,
    has a glyph. New glyphs: `back`, `more`, `home`, `explore`, `person`.
- **Props, the same on both platforms** (`TopBarOptions`, `TabBarOptions`, `SidebarItemOptions`,
  `DialogOptions`):
  - Top bar: `leading` (back, none; default back when `onBack` is given), plus `title`,
    `onBack`, `onMore` (shows the kit's more button), `actions` (the app's own buttons
    instead), `backLabel` and `moreLabel`.
  - Tab bar: `active` (an index), plus `tabs` (label, and an icon on phones; the kit's icons
    by default), `onChange` and `defaultActive` (the bar keeps its own selection when `active`
    isn't given, like Checkbox's `defaultChecked`).
  - Sidebar: `title` and the items as children. Sidebar item: `active`, plus `label`, `icon`
    and `href` or `onClick` (web) / `onPress` (native).
  - Dialog: `open`, plus `title`, `message`, children, `confirmLabel`, `cancelLabel`,
    `onConfirm` and `onCancel`.
- **Our additions to the kit:**
  - The top bar's back and more icons become round buttons. They take presses slightly beyond
    the icon without moving the kit's layout.
  - The kit always draws the more icon. When an iOS top bar has a back button and nothing at
    the end, an empty space of the same width keeps the centred title in the middle.
  - The dialog opens as a modal over a dimmed page (black at 40%). The kit draws only the
    panel. On the web it is a `<dialog>` opened with `showModal()`: focus moves in and stays
    there, and Escape or a press on the dimmed page cancels. On native it is a transparent
    `Modal`, where Android's back button cancels. The app closes it by setting `open` to false.
  - As in mihawk-design's renderer, a hidden part takes no space. A desktop tab's label
    therefore sits slightly higher when its underline shows.
- **Accessibility:** The top bar is a `<header>`, and its title is the page's `<h1>` (a header
  on native). The tab bar is a `tablist` of `tab`s in every kit: one tab stop, with arrow keys
  (mirrored in RTL), Home and End moving and selecting. Sidebar is a `<nav>` named by its
  title, and its active item is `aria-current="page"` (selected on native). Dialog is named by
  its title and described by its message.
- Checks: core kit test for all 18 components (and that every built-in icon has a glyph);
  browser tests (top bar heading, buttons, iOS centred title (also with nothing at the end), back chevron flipped in RTL; tab
  list roles, selection, keyboard and RTL keys, uncontrolled, keys still moving when the app
  holds the selection back, desktop underline, Material indicator and
  default icons; sidebar navigation, link and current page; dialog hidden until open, modal,
  focus, Escape, Cancel, OK, press on the dimmed page, button variants) and screenshots in light
  and dark, in the iOS and Material kits, and of the dialog. Native: typecheck with parity,
  preview app section and the Android bundle. Not yet run on a phone.

**Components in the Studio** (after step 5, in three PRs):
- **Plan:**
  1. **Show** (PR 1): every base component in the Studio, live.
  2. **Edit** (PR 2): a look can restyle components, the library applies it on both platforms, and the
     Studio edits it.
  3. **Effects on components** (PR 3): a look attaches effects (Edge light, Material surface, …) to
     component variants, applied on both platforms and edited in the Studio.
- **Variant entries in looks (decided for PRs 2 and 3):** a look file names a variant the way
  mihawk-design's kit files do: with a `when` object of axis values, e.g.
  `{ "when": { "kind": "primary", "size": "sm" }, "parts": { "label": { "color": "$color.text" } } }`.
  - An entry applies to every combination it matches, and entries apply in order, so
    `{ "when": { "kind": "primary" } }` covers all sizes and states of primary.
  - Entries change parts with the same fields as definitions (`PartStyle`).
  - This replaces the single-name `variants` map in §4, so PR 2 bumps `lookVersion` and adds a
    migration. PR 3 puts `effects` on the same entries, which is why restyling comes first.
- **Done in PR 1:**
  - **Components tab:** a live tile for each of the 18 components, in its default variant.
  - **Component page** (`/component/<id>`): every combination of the component's axes (16 for
    Button), live: they react to hover, press and keyboard focus, but stay in the variant shown.
  - **Choices:** both screens share the kit (iOS, Material, Desktop / Web), light or dark, and
    RTL. The page also has the stage background.
  - **Tokens:** the chosen kit's own tokens, or the project's when a tokens.json was imported
    (or the host passed tokens), so switching kit switches colours unless the project's are
    set. The gallery says which.
  - **Kit-only components:** Sidebar and Sidebar item show a note in the phone kits that they
    are only in the Desktop / Web kit.
  - **Inert tiles:** a tile's preview can't be reached by keyboard or screen reader (toasts
    don't announce themselves). Its only control is the component's name.
- **Library changes:**
  - Core exports `COMPONENTS`, every definition in Studio order, and the kit test now uses it.
  - Dialog takes `modal={false}` (in `DialogOptions`, so on both platforms) to draw the panel in
    place without dimming, trapping or moving focus. The Studio's previews use it.
  - The `more` glyph's dots are bolder: they were too faint at small sizes and in dark mode. This
    changes native too, which has not been looked at on a phone.
- Checks: browser tests for the tab and tiles, inert tiles, kit switch with kit tokens or
  project tokens, every variant of every component drawn in each kit, the component page (all
  variants, live, back), stage mode and RTL, and an unknown component. Screenshots of a few
  tiles in Desktop light and iOS dark, and of the Button, Tab bar and Dialog pages. The Studio's
  screenshot tests are in their own file, which `tsconfig.json` leaves out, like the React
  package's browser tests.

**Components in the Studio, PR 2: edit** (done):
- **Look format 2** (§4): a base component's look is a list of `overrides`. Each has a `when`
  (axis values; leave an axis out to match all its values, leave `when` out to match every
  variant) and `parts`, styles by part name.
  - Part fields: fill, color, radius, opacity, typography, border, shadow, padding, gap, height,
    width, minHeight and iconSize (`PART_LOOK_FIELDS`). Layout fields that a kit's structure
    depends on (`visible`, `x`, `y`, `icon`, `align`) stay out.
  - Overrides apply after the kit's own styles, in file order, so a later entry wins where
    two match. A field set in an override replaces the kit's value for that part; other fields
    keep it.
  - `when` is compared by value: key order doesn't matter.
- **Migration 1 → 2** (`look/migrations/v1.ts`): each v1 variant name becomes one `when`
  (`"primary"` → `{ "kind": "primary" }`), from a table frozen as the components were at format
  2, so the result never changes. A v1 `style` goes on the `root` part, except `color`, which
  meant the text and goes on the component's text part (`label` for Button). `effects` move
  across unchanged. A name the table doesn't know is an error with its path, not dropped.
- **Validation:** `validateLook` checks overrides against `COMPONENTS`: the component exists,
  each `when` axis and value exists, each part exists, and the field values parse. Messages
  name the choices (“"huge" is not a "size" of "button" (one of: md, sm)”).
  - Tab bar: every tab is drawn from tab 1's parts (`label1`, `tab1`, …), styled by
    `when: { "active": … }`; `label2` and the like are rejected with that advice.
- **Library:** `MihawkThemeProvider` takes a `look` (React and native). Every base component
  reads its parts through one `useComponentParts` hook, which applies the look's overrides.
- **Studio:** the component page has a **Styles in this look** panel beside the stage:
  - choose the variants an edit applies to (each axis, or “any”) and a part;
  - the part's fields show the value drawn now, with the inspector's controls (tokens first);
    a blue dot and **Reset** mark a field the look sets; **Add a style** sets a field the
    kit leaves alone;
  - **Changes in this look** lists the look's entries for the component: pick one to edit it,
    or reset it.
  - Edits go to the open look like any other edit (unsaved until saved), and every sample on
    the page, and the gallery tiles, show them at once. The panel starts afresh on each
    component.
- Checks: core tests for the migration (every v1 name, colour to the text part, unknown names),
  validation messages, override order and matching; React browser tests (a look restyles
  Button, the dialog's buttons and the tab bar); Studio unit tests for the look operations
  (set, reset, `when` in any order, errors); Studio browser tests for the panel (only the chosen
  variants change, reset, a new component starts afresh). The component page screenshots were
  retaken: the stage is narrower beside the panel. Native: typecheck with parity. Not yet run
  on a phone.

**Components in the Studio, PR 3: effects on components** (done):
- **Format:** no change. An override's `effects` (already in format 2) now draw. Only wrapper
  effects can go there (Edge light, Material surface); validation names the allowed ones.
  `validateLook` checks their settings but keeps them as written (presets still get their
  defaults filled), so overrides merge the same way in the Studio and in apps.
- **Several matching overrides:** each effect is drawn once, where it first appears, with the
  settings of later matching overrides over earlier ones. So a narrow `when` listed after a
  broad one can tune the same effect, and different effects stack.
- **Where they draw:** as layers inside the component's own element, so the component keeps
  its element, its box and its layout (no wrapper). Material surface draws behind the content
  and over the component's own fill; Edge light draws over it.
  - The element is the definition's new `effectPart` (the root when absent): the text field's
    box, the checkbox's box, the radio's ring and the switch's track, where the root also
    holds a label.
  - The corner radius always follows that part, whatever the effect's `radius` setting (a look
    validated with defaults always has one). The Studio doesn't offer it.
  - Tab bar: effects go round the whole bar, so a `when` with effects can't name `active`.
  - Dialog: inside the panel (the `<dialog>` on web), which stays fixed or absolute.
  - Effects that aren't built in (an app's own wrapper effect in its registry) are skipped by
    the components.
- **Triggers:** web follows the whole component (hover, focus anywhere inside it, press), even
  where the light is drawn round a part of it (a checkbox's box). Native: "press"
  follows the press on pressable components (Button, Chip, Icon button, pressable List item,
  Sidebar item); phones have no hover or focus ring, so those stay unlit, as with EdgeLight.
- **Library:** `EdgeLight` and `MaterialSurface` are split, on both platforms, into the wrapper
  and an internal layer component (`EdgeLightLayers`, `MaterialSurfaceLayer`, not exported). The
  wrappers work as before. Every component draws its look's effects through
  `useComponentEffects`. For still frames (screenshots), `MihawkMotionProvider` with
  `reducedMotion` and `timeScale={0}` holds them.
- **Studio:** the styles panel has an **Effects** section for the chosen variants: add a
  wrapper effect, edit its settings with the inspector's controls (only changed settings are
  stored), reset a setting, remove the effect. **Changes in this look** lists effects too, and
  its Reset now removes the whole entry, styles and effects.
- Checks: core tests (matching and merging, also after `validateLook`, wrapper-only and tab bar
  validation); React browser
  tests (layers inside the component with the same box, only the named variants, built-in
  only, the component's radius in the Material kit, focus trigger, a checkbox lit by its hidden
  input's focus, text field box and dialog panel) and a screenshot of a holographic surface and an edge light on buttons; Studio unit
  tests for the effect operations and browser tests for the section (add, set, remove; sixteen
  surfaces on one WebGL context; the tab bar note). Native: typecheck, a preview section and
  the Android bundle. Not yet run on a phone.

**Skia on the web: the spike** (step 6, not merged; a local branch only):
- The Expo preview app was built for the web (`expo export --platform web`, CanvasKit loaded
  with `LoadSkiaWeb` before the app, `canvaskit.wasm` served at the root) and opened in
  Chrome. Edge light, Material surface (its shader runs), Thinking indicator, Button, Card and
  a look's effects all drew as on the phone.
- **Limits:** about 2.5 MB of JavaScript plus 8 MB of wasm. Every animated Skia canvas holds its
  own WebGL context, and Chrome allows about 16 at once: past that the oldest go blank. So a
  native view shows a few components at a time, not a whole gallery.
- **Two library fixes came out of it** (merged with the voice effects): Skia's Canvas on the web
  hands its `style` straight to the DOM, so `Glyph` and `ThinkingIndicator` pass one merged
  style object, not a list (a list blanked the page). Icons are drawn once and free their
  WebGL context (`__destroyWebGLContextAfterRender`), so they don't use up the 16.
- **Decided:** no native view in the web Studio. When the Studio is merged into mihawk-design
  (a Tauri app: WebView2 on Windows, WebKit on macOS, untested), a host-provided "Open native
  view" opens this web build in a Tauri window of its own. That is step 7.

**Voice glow and voice ring** (step 6, first of three):
- **Core:** `voiceGlow` (wrapper) and `voiceRing` (standalone, states idle, listening, speaking,
  muted) in `effects/voice.ts`. Settings: colours, spread or size, motion, and the response
  (`sensitivity`, `attack`, `release`).
  - **The level is a run-time input, never in a look.** A definition's new `inputs` lists what
    the app passes (`["level"]`). `level` is a number from 0 to 1, or `{ get() }` read every
    frame without re-rendering: a getter on the web, a Reanimated shared value on native.
  - Shared functions so both platforms answer the same way: audio samples to dBFS
    (`samplesToDb`), dBFS to a level (`levelFromDb`, sensitivity moves the floor from −30 to
    −70 dB), the sensitivity curve (`respondToLevel`), meter smoothing (`followLevel`), a made-up
    voice for previews (`simulatedLevel`) and one frame of each effect.
  - Definitions also get `onComponents`: only effects marked so can go on components in a look
    (Edge light, Material surface). Voice glow is a wrapper but needs a level, which a look
    can't give, so it stays off components.
- **Web:** `VoiceGlow` (a box-shadow layer behind the child; with reduced motion it only
  brightens), `VoiceRing` (Canvas 2D) and `useMicrophoneLevel()` (Web Audio; `start()` from a
  click, `stop()`, `status`, and a `stream` option to measure any other audio).
- **Native:** `VoiceGlow` (a blurred Skia shape outside the child, like a box-shadow) and
  `VoiceRing` (a Skia path), on the UI thread. A number or shared value is read there; any
  other getter is read on the JS thread each frame and copied in. `useMicrophoneLevel()` uses
  expo-audio's PCM stream (nothing written to a file) and the same core functions. It has its
  own entry, `@mihawksolutions/native/microphone`, because expo-audio is an optional peer
  dependency: apps without it are not affected.
- **Studio:** both effects in the gallery on the made-up voice. In the editor a **Level** bar
  picks the source: the made-up voice, a slider, or the microphone (asked for only when
  chosen). The level is preview only, like the state bar.
- Checks: core tests for the level functions and frames; React browser tests (frames follow the
  level, a getter without re-rendering, reduced motion, the ring's names, the microphone hook on
  a test tone, a screenshot of the glow and every ring state); the browser test project starts
  Chromium with audio allowed without a click. Studio browser test for the level bar. Native:
  typecheck with parity, a preview section (made-up voice or the phone's microphone) and the
  Android bundle. Not yet run on a phone.

**Reveal loader** (step 6, second of three):
- **Core:** `revealLoader` (wrapper, states loading and revealed) in `effects/reveal.ts`.
  Settings: pattern (pixels, noise, sweep), cell size, sweep direction, colour and highlight,
  speed, reveal duration, radius. It can't go on components in a look: its state comes from
  the app (the content's load event).
  - The area is split into cells. Each cell has a threshold from 0 to 1 and stays covered
    until the reveal passes it, with a soft edge; the patterns differ only in how thresholds
    are laid out (a fixed hash per cell for pixels, smooth value noise for noise, the position
    along the direction for sweep). The loading highlight is a twinkle, drifting clouds or a
    passing shimmer. No `Math.random`: the same cells on every platform and in screenshots.
  - `revealFrame` gives every cell's cover and highlight; `revealProgress` eases the reveal over
    `duration`. With reduced motion nothing moves while loading and the reveal is a plain fade.
  - Cells grow on large areas so there are never many more than 2,400 (`REVEAL_MAX_CELLS`): a
    frame costs under 1 ms even for a 1200 × 800 image (about 13 ms without the cap).
- **Timing:** a change to "revealed" plays the reveal from then; back to "loading" covers the
  content at once; "revealed" on mount shows the content straight away. With `time`, loading
  shows that frame of its animation and revealed shows that point of the reveal, so the
  Studio's scrubber steps through it. When the reveal ends the placeholder is removed and its
  frame loop stops.
- **The content needs its size before it loads** (an image's width and height, or an
  `aspect-ratio`): the placeholder takes the content's size, and a 0 × 0 image would show none.
- **Web:** Canvas 2D over the children (`aria-hidden`), with `aria-busy` on the wrapper while
  loading. Each frame is one pixel per cell in a small canvas, scaled up in a single draw
  (sharp for pixels, smoothed for noise and sweep), so there are no seams between see-through
  cells. Canvas 2D, not WebGL: a page of images would run out of WebGL contexts.
- **Native:** a Skia picture of the same cells over the children, on the UI thread, with cell
  edges on whole pixels; `accessibilityState.busy` while loading.
- **Studio:** a CSS-drawn sample picture (nothing to load). The tile loads and reveals in turn;
  on the stage the state bar plays it ("revealed") or covers it again ("loading").
- Checks: core tests (fixed hash, progress, all covered at 0 and none at 1, direction, motion,
  reduced motion); React browser tests (covered and busy while loading, revealed on mount,
  part-way at a given time, live reveal then removed, covered again, a real image's load event,
  reduced motion with no seams) and a
  screenshot of every pattern loading and halfway; Studio browser test for the state bar.
  Native: typecheck with parity, a preview section and the Android bundle. Not yet run on a
  phone.

**Screen wave** (step 6, last of three):
- **How it works (decided: cover, swap, clear).** Neither platform can feed live screens to a
  shader (WebGL can't read the DOM; Skia can't draw React Native views without an async
  snapshot), so the effect never draws the screens. A coloured wave grows from the point until
  it covers the area, the screens swap underneath, and a hole opens from the same point to
  clear it, like a ripple. Only one screen is mounted at a time, so the screens keep their own
  state, ids and focus, and nothing is drawn twice.
- **Core:** `screenWave` (wrapper) in `effects/screenWave.ts`. Settings: fallback origin
  (center, top, bottom, start, end; start and end follow the text direction), direction
  (forward spreads out; back closes in from the edges and shrinks into the point), colour,
  duration, easing (standard, emphasized, linear Bézier curves) and wobble of the edge.
  - **The point is a run-time input** like `level`: `inputs: ["point"]` and `PointProps`
    (pixels from the wrapper's top-left). Without it, the wave starts where the user last
    pressed inside the wrapper, else at the setting.
  - `screenWaveFrame` gives the wave's outer edge and its hole as outlines (filled even-odd).
    At the swap (halfway) it covers the whole area from any origin, corners included; with
    reduced motion it fades the colour in and out instead.
- **Behaviour:** `<ScreenWave screen={key}>` keeps the old children up until the swap. A change
  while it covers swaps to the newest screen; a change while it clears starts a new wave.
  The wave stays full until the new screen is committed, so a slow screen is never shown half
  drawn (on native the swap goes back to the JS thread while the wave runs on the UI thread).
  Input is blocked while it moves; the wave is `aria-hidden`.
  - Wrap the screen's viewport (a fixed height), not a long scrolling page. The old screen's
    focused element goes away at the swap: moving focus into the new screen is the app's job. With `time` (and the screen
  being left as `previous`) it shows that point of the transition, for screenshots and the
  Studio's scrubber. Still frames follow their props alone: a new screen while scrubbing
  starts no wave.
- **Web:** Canvas 2D over the screen; the press point is the pointer's position relative to
  the wrapper. **Native:** a Skia path on the UI thread, swap and end sent back with
  `scheduleOnRN`; the press point is the touch's page position minus the wrapper's
  `measureInWindow`.
- **Studio:** two CSS-drawn sample screens. The tile moves between them by itself; on the stage
  the screen's own button moves on and the wave starts where it was pressed.
- Checks: core tests (easing, origins, full cover at the swap from every corner and the
  centre, forward grows from the point, back closes in, a clean circle without wobble, reduced
  motion); React browser tests (cover, swap at the midpoint, clear, blocked input, the press
  point, changes while covering and while clearing, separate screen state, still frames) and a
  screenshot of covering, the swap and clearing; Studio browser test for the stage button.
  Native: typecheck with parity, a preview section (open and back) and the Android bundle.
  Not yet run on a phone.

## 4. The "look" format: the contract between everything

A **look** is the Studio's saved output: a JSON file that says how components look and move.
Everything else reads it: the library applies it, the Studio edits it, and mihawk-design will
store or reference it.

```jsonc
// looks/brand-default.look.json
{
  "lookVersion": 2,
  "name": "Brand default",
  "tokens": "./tokens.json",          // optional; same format as mihawk-design tokens.json
  "components": {
    "button": {
      "overrides": [
        {
          "when": { "kind": "primary" },   // every size and state of primary
          "parts": { "root": { "fill": "$color.primary", "radius": "$radius.full" } },
          "effects": [                     // applied in PR 3
            { "effect": "edge-light", "params": { "mode": "focus", "color": "$color.primaryContainer" } }
          ]
        },
        {
          "when": { "kind": "ghost", "size": "sm" },
          "parts": { "label": { "color": "$color.text" } }
        }
      ]
    },
    "thinking-indicator": {
      "presets": {
        "default": { "params": { "size": 32, "speed": 1 } },
        "compact": { "params": { "size": 16, "speed": 1.4 } }
      }
    }
  }
}
```

**Format 2** (since "components in the Studio" PR 2, see §3.4): format 1's `variants` map,
keyed by one name, became the `overrides` list of `when` entries, as in mihawk-design's kit
files. Format 1 files are migrated when read.

Rules:
- Every `params` block is validated against that effect's zod schema. Unknown effects and
  invalid values are errors, with the exact path, as in mihawk-design's validation.
- Values may be tokens (`$color.primary`) or raw values.
- `overrides` are for base components (checked against their axes and parts); `presets` are for
  effect components.
- An override's `effects` must be wrapper effects; they draw on the component with its own
  corner radius (see §3.4, PR 3).
- `lookVersion` is bumped and a migration added whenever the format changes. This is the same
  process mihawk-design uses for `schemaVersion`.

## 5. Mihawk Studio (look decisions only, for now)

### 5.1 Main screens

1. **Gallery**: every component and effect as a live tile, filtered by kind. Effects and base
   components have their own tabs, and each component has a page with all its variants and a
   panel that edits the open look's styles and effects for it.
2. **Editor**: one component, large, in the middle:
   - **Inspector** (right): controls generated from the zod schema (slider for a number with
     min/max, dropdown for an enum, colour picker that offers tokens first, toggle for a boolean).
   - **State bar**: switch named states (thinking → done) and triggers (hover, focus, pressed).
   - **Playback**: play/pause, speed, scrub through `time`, a "reduced motion" preview.
   - **Stage**: light/dark mode, background (plain, image, busy content), size, RTL toggle, and the
     component placed on real content (a card, a form) as well as alone.
   - **Inputs**: microphone, or a fake level slider for voice effects.
3. **Compare**: two to four versions of the same component side by side to choose between.
4. **Looks**: save, rename, duplicate and export look files, and import a mihawk-design
   `tokens.json` to preview a look with a project's colours.

### 5.2 What the Studio does not do (now)

No screen building, no code export to app projects, and no AI chat. Those belong to
mihawk-design or come later.

### 5.3 Studio technology

The same stack as mihawk-design, so the two can merge or share code later: Bun, Vite, React 19,
TypeScript, zod 4, Tailwind 4, Vitest (+ browser mode for visual tests).

**Decided:** the Studio is a **web app** (`bun run dev`), with no Tauri of its own. It will
later be **merged into mihawk-design** as part of the desktop app (§8, option D). To keep that
merge easy:
- Studio screens take file access through an `api` prop (load/save look, import tokens), like
  mihawk-design's rule 8. In the web app that `api` uses browser downloads/uploads and local
  storage. After the merge it becomes mihawk-design's Tauri API.
- Every change to a look goes through one `looks/ops.ts` module, like mihawk-design's `ops.ts`
  rule.
- No global CSS that could clash: Studio styles are scoped so they can live inside the
  mihawk-design shell.

## 6. Repository layout (this repo)

```
ui-libraries/
  packages/
    core/        # @mihawksolutions/core: pure TS definitions, zod params, look format + migrations
    react/       # @mihawksolutions/react: React (web) implementations
    native/      # @mihawksolutions/native: React Native implementations (Skia + Reanimated)
  apps/
    studio/      # Mihawk Studio (web app)
    native-preview/  # small Expo app to try the native components on a real phone
  docs/plans/    # this document and later plans
  LICENSE        # Apache-2.0
```

Bun workspaces, one version for the whole repo, and the same lint, format and test setup as
mihawk-design.

Found in step 1:
- **`apps/native-preview` is outside the Bun workspace** (it has its own install). Expo pins an
  exact React version (19.3.0 for Expo 58), and the workspace uses `^19.3.1` like mihawk-design.
  In one workspace that would mean two copies of React. Its `metro.config.js` loads the library
  packages straight from `packages/`, and React always comes from the app.
- **Bun doesn't install peer dependencies** (`bunfig.toml`, `peer = false`). Otherwise React
  Native, Skia and Reanimated would be installed into the workspace from `@mihawksolutions/native`'s
  peers. Packages list what they need for typechecking as dev dependencies instead.

**Publishing (decided):** the packages will be published on **public npm** later, under the
**`@mihawksolutions`** scope, with the **Apache-2.0** licence. Until then they are used through
the workspace. Because they will be public, from the start:
- each package has its own README, `exports` map, typings and a `CHANGELOG`;
- public APIs follow semver, and breaking changes are listed in the changelog;
- the npm org `mihawksolutions` should be registered early so the name is held.

## 7. Build order

1. **Setup**: workspaces, `core` with `defineEffect` and the look format, the `react` and `native`
   packages, an empty Studio and the Expo preview app, plus the Apache-2.0 licence. Done when a test
   validates a sample look file.
2. **First four effects**: Edge light, Thinking indicator, Material surface and Liquid group, each
   in React and React Native, with `paused`/`time`, reduced-motion support and a screenshot test.
   Build each one web-first, then native, before starting the next.
3. **Studio editor**: gallery, auto-generated inspector, state bar, playback, stage options.
4. **Looks**: save, load and export look files; import tokens.json; compare view.
5. **Base components**: the kit list (button, card, field, …) styled from tokens, web and native.
   Done: all 18 of mihawk-design's kit components (5a–5d).
   Then: components in the Studio (show, edit, effects on components): done.
6. **The remaining effects** from §3.2, one at a time: Voice glow and ring, Reveal
   loader and Screen wave: done.
7. **First public release** of the `@mihawksolutions/*` packages on npm, version 0.1.0, and the
   standalone Studio on Vercel. Release prep is done: the packages build to `dist/` (ESM and
   typings), are packed and checked in an app outside the repo, and the steps are in
   `docs/releasing.md`. Publishing itself is done by hand.
8. **More components** after the release, until the set is complete.
9. **Merge into mihawk-design** (§8), only once the component set is complete (decided
   2026-12-19): the Studio inside the desktop app, the "Open native view" Tauri window (§3.4,
   "Skia on the web") and the choice between options A–C.

## 8. Connecting to mihawk-design (later)

**Decided:** the Studio will be merged into mihawk-design (option D), after the first release and
after the component set is complete (step 9, decided 2026-12-19). How components and looks are
used inside projects (options A–C) is decided then. Each option builds on the definitions
in `core` and the look format.

| Option | How it works | Changes in mihawk-design |
|---|---|---|
| **A. Effects in the design schema** | Nodes and components get an `effects` field (`[{ effect, params }]`) validated by `core`; the renderer draws them with `react` | Schema bump + migration, renderer support, `docs/plans/03` update, MCP tools to list and apply effects |
| **B. Looks as project files** | A project folder holds `looks/*.look.json` from the Studio; screens reference a look by id | New project file type with its own version and migration, the same as `decisions/` |
| **C. Mihawk UI as a starter kit** | A fourth kit built from Mihawk UI base components | Kit builder entry; no schema change |
| **D. Studio inside mihawk-design** (decided) | The Studio becomes a panel in the desktop app | Larger merge; easy because both share the stack and the Studio follows its rules (§5.3) |

A likely path for A–C is C, then A + B.

Things to keep in mind whichever option we choose:
- mihawk-design has **one renderer** for the canvas, preview and screenshots, so effects must work
  inside it and give a fixed frame for screenshots (`paused` + `time`).
- AI tools use the MCP, so each effect's zod schema doubles as its MCP description and needs good
  `.describe()` text from the start.
- mihawk-design designs can target iOS, Android and web. Mihawk UI covers web (React) and mobile
  (React Native). Each definition lists its `platforms`, and implementers on other stacks (SwiftUI,
  Flutter, …) get a plain-language description of the motion.

## 9. Decisions (closed 2026-12-18)

| # | Question | Decision |
|---|---|---|
| 1 | Names | **Mihawk UI** (library) and **Mihawk Studio** (look editor) |
| 2 | Publishing | **Public npm later**, scope **`@mihawksolutions/*`** |
| 3 | Licence | **Apache-2.0** |
| 4 | Platforms | **React (web) + React Native** from the start; others described in plain language |
| 5 | Studio type | **Web app** now, **merged into mihawk-design** later |
| 6 | First effects | **Edge light, Thinking indicator, Material surface, Liquid group**; mascot avatars dropped |
