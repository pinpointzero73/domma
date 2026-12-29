### v1.17.2 - Sports and pub game icons (2026-12-29)

🎨 **Icons**

*   32 new Sport icons, including pool, snooker, darts, dominoes, pub quiz and table football, so pub and games sites can use Domma's own icon set instead of pictures. The icon showcase lists them with the rest of the Sport group.

### v1.17.1 - Self-hosted Roboto (2026-12-24)

🔒 **Privacy**

*   `domma.css` no longer loads Roboto from Google Fonts. The same Roboto weights (300, 400, 500, 700 and 900, plus italics) ship inside the package as woff2 files under `dist/fonts/roboto/`, with the font's OFL licence, so a Domma page sends no visitor IPs to Google and needs no `fonts.googleapis.com` or `fonts.gstatic.com` CSP exception. Serve `dist/fonts/` beside `domma.css`; the CSS bundles, preset archives, kickstart files and `domma` CLI scaffolding already include it.

### v1.17.0 - Title openings (2026-12-23)

✨ **Effects**

*   `Domma.effects.opening()` brings eight Dearly Told title animations to containers and full-screen overlays, with custom lettering, logos, playback controls and reduced-motion support.

### v1.16.2 - Carousel base styles (2026-12-20)

🐛 **Elements**

*   Carousel: the base `.carousel` rule (clipped overflow, rounded corners, its own positioning context) applies again. A section comment in `elements.css` had lost its opening line, so browsers were discarding the rule.

### v1.16.1 - Blueprint fixes (2026-12-19)

🔒 **Security**

*   Schema Builder: an imported blueprint's type, limits and preview errors are shown as text, not markup.
*   Table CSV export: text starting with `=`, `+`, `-`, `@`, tab or carriage return gets a leading `'`, so a spreadsheet does not run it as a formula. Numbers are unchanged.

🐛 **Models and forms**

*   `min`, `max`, `minLength` and `maxLength` set to `null` mean no limit.
*   `pattern` may be a string as well as a RegExp. A pattern with the `g` or `y` flag validates the same every time. An invalid pattern fails with "Invalid pattern".
*   `required` refuses blank text, an empty array and an unticked `boolean` checkbox.
*   `integer` refuses fractions. `number` refuses `Infinity`.
*   A form's `validate` now follows the model: only `false` or a string fails. Validators are synchronous; the Blueprints guide no longer shows `async` ones.
*   `Model.reset()` restores the starting values without validating them. Array and object defaults are copied per model.
*   Fields named after `Object.prototype` members (`valueOf`, `constructor`) work. `model.set({...})` takes own keys only and ignores `__proto__`.
*   Select, radio and checkbox options with numeric values stay selected when a form is rendered again.
*   Top-level `placeholder`, `help` and `disabled` are read, as documented.
*   `form.getData()` follows a field the model refused, such as a cleared required field.
*   A wizard's Finish validates every step and opens the first invalid one.
*   `F.crud` edit and delete buttons answer once, inside their own table, including a click on the icon.

🛠 **Schema Builder**

*   Date and Date & Time fields store `date` and `datetime`. Test Submit reports a pass. String options can be edited. Listeners no longer pile up.

### v1.16.0 - Reactive template upgrades (2026-12-19)

✨ **domma-reactive 1.4.0**

*   Expressions understand optional chaining (`a?.b`) and nullish defaults (`a ?? 'none'`).
*   `{{#each}}` takes an `{{else}}` block for an empty list. Class getters stay readable inside string-rendered lists.
*   Compiled templates read unquoted attribute values the way HTML does. Mixed text inside `<textarea>` and `<option>` stays live.
*   Keyed lists move only the rows that must, so focus and scroll survive a reorder.
*   `isReactive` is exported, with types. Key enumeration on tracked objects is now reactive.
*   See the [domma-reactive 1.4.0 notes](https://github.com/pinpointzero73/domma-reactive/blob/v1.4.0/CHANGELOG.md).

### v1.15.1 - Reactive security and binding fixes (2026-12-19)

🔒 **domma-reactive 1.3.4**

*   Security: data shown through a `{{> partial}}` or `{{{triple}}}` is no longer read again as template, so it cannot emit another field unescaped. Plain paths refuse `__proto__`, `constructor` and `prototype`.
*   Number inputs bound with `data-model` keep decimals such as `1.05`.
*   An effect that writes what it reads stops after 100 flushes with a warning instead of freezing the page.
*   `{{x}}` inside `<textarea>`, `<option>` and after a bare `<` now updates. Entities such as `&eacute;` in bound attributes stay decoded.
*   `data-bind-class` accepts an object or an array. `computed(fn, {onNotify})` now fires, so a model's `onChange` runs once per changed flush.
*   See the [domma-reactive 1.3.4 notes](https://github.com/pinpointzero73/domma-reactive/blob/v1.3.4/CHANGELOG.md).

### v1.15.0 - Cards, navigation, loading and date controls (2026-12-17)

- Add optional panel actions, height controls and keyboard-friendly reordering. Respect saved expanded states.
- Pin favourite sidebar links, reveal the active section and expose current navigation to screen readers. Prevent duplicate click handlers after item changes.
- Show a completion percentage and track concurrent promises with Loader. Prevent late skeleton responses from replacing newer content.
- Add calendar ranges, presets, localised names and translated controls. Improve keyboard focus and month navigation. Introduce a native time picker with bounds and suggested times.

### v1.14.0 - Toasts and Notifications (2026-12-17)

- Queue messages, group repeated text updates and show task progress. Pause auto-dismiss during keyboard interaction.
- Prevent invalid toast limits from locking the page and cancelled exits from removing reopened messages.
- Allow a plain text fallback when desktop delivery fails. Support prompt-free delivery and cancel pending notifications on close.
- Include updated types and two showcase builders.

### v1.13.0 - Tooltips and Popovers (2026-12-17)

- Position hints and popovers within the visible viewport and keep arrows aligned near edges. Add optional tap toggling and automatic placement to tooltips.
- Fix delayed dismissal and nested Escape handling. Keep popovers open while interacting with their own dropdowns.
- Add optional cancellable content loaders and retry messages. Guard popover form submissions against duplicate saves and preserve edits after errors.
- Update type declarations and include two interactive showcase builders.

### v1.12.0 - Accordions (2026-12-17)

- Keep nested sections independent and prevent unfinished animations from reopening closed panels.
- Navigate with Up, Down, Home and End. Respect reduced motion and keep collapsed controls out of the tab order.
- Add optional bulk controls, remembered sections and on-demand loading with cancellation and retry. Existing selection defaults, method behaviour and toggle callbacks stay in place.
- Include updated types and an interactive Accordion builder.

### v1.11.0 - Dropdowns, Context Menus and Tabs (2026-12-17)

- Add optional search across nested dropdown choices and multiple selection with checked items. Keep existing single-select values and callbacks.
- Navigate with arrows, Home, End and typeahead. Escape clears search, steps back or returns focus to the trigger.
- Keep long dropdowns within the viewport. Restore focus to the correct context menu parent and add a back button when flyouts overlap.
- Update TypeScript declarations and add interactive builders with copyable examples.
- Tabs: navigate with arrows, Home and End. Enable manual activation to move focus before selecting.
- Add optional scrolling, wrapping, saved selection, change guards and lazy panels with cancellation and retry.
- Keep nested tab sets independent and ignore invalid or disabled targets. Support the documented activeIndex alias and boolean animation settings.
- Update types, fix the dynamic content demo and add a Tabs builder.

### v1.10.0 - Modals and Slideovers (2026-12-17)

- Coordinate Escape, focus and stacking across modals and slideovers. Restore page scrolling when the last slideover closes.
- Add optional async close guards, guarded actions, busy indicators and inline retry messages. Existing button callbacks and schema save defaults stay in place.
- Add opt-in modal resizing by pointer or keyboard with optional width storage. Improve slideover layout on small screens and isolate simultaneous schema forms.
- Include updated types and two interactive showcase builders.

### v1.9.0 - Dialogs, ratings and repeatable text (2026-12-17)

- Forms and wizards now support a five-point rating and repeatable text fields. Existing field types keep their value contracts.
- Try both controls in the Forms showcase.

- Dialogs support typed confirmations, prompt validation, asynchronous actions and inline retry messages. Focus handling, accessible names, reduced motion and small-screen layouts have been improved.

### v1.8.0 - Forms, Card Dropdowns and conditional fields (2026-12-17)

* Try the [Forms builder](https://dommajs.org/showcase/forms) and copy a working blueprint. Use Navbar Card Dropdowns for single or multiple choices, with icons, descriptions and keyboard controls.
* Add floating labels, digit masks, password feedback and conditional fields. Optional error summaries take people straight to the field that needs attention.
* Fix lost zero and false values, multiple selections, reset on required fields, validation across forms and wizard navigation. Native select styling stays the default.

### v1.7.0 - Tables, saved views and spreadsheet exports (2026-12-17)

* Try the [Tables builder](https://dommajs.org/showcase/tables) and copy a working job board. Explore contacts, orders, spreadsheet editing, grouped finance totals and 10,000 virtual rows.
* Filter with multi-select cards, date and number ranges or booleans. Save views, pin and reorder columns, switch density and use cards on phones.
* Edit and validate cells, undo batches, select by stable keys and use explicit ID methods. Numeric updateRow and removeRow calls keep their original index behaviour.
* Load pages from a server and export selected, filtered, current or all rows. XLSX joins CSV, JSON and the existing Excel option.
* Fix initial sorting, pagination after deletion, search focus, missing keys, selection counts and export feedback.

### v1.6.0 - Buttons, split actions and keyboard controls (2026-12-17)

* Build a [button](https://dommajs.org/showcase/elements/button) with icons, badges, five sizes, soft, raised and pill styles. Try loading, progress, confirmation, toggle and countdown behaviours in the new builder.
* Add a card menu to a split button and combine actions in wrapping toolbars.
* Button groups support named values, arrow keys and visible pressed states. Opt into change notifications for setValue with notifyOnSet. Disabled options are skipped and single mode keeps one selection at most.
* Outline labels use readable theme text. The tools bundle shares button styles with Elements.

### v1.5.0 - Navbar card dropdowns and multi-select (2026-12-15)

*   Set `dropdown: 'cards'` on a navbar to group links into columns with icon tiles, descriptions, a featured panel and quick links. Nested groups expand in the mobile drawer.
*   Set `multiSelect: true` on a card to keep it open while people choose several options. Read checked items with `getSelectedItems()` or `onSelectionChange`. Click the toggle again or press Escape to close it.
*   Try both modes in the [Navbar showcase](https://dommajs.org/showcase/elements/navbar).

🔁 **domma-reactive 1.3.3**

*   Domma is now built against domma-reactive 1.3.3 - see [its release notes](https://github.com/pinpointzero73/domma-reactive/blob/v1.3.3/CHANGELOG.md).

### v1.4.0 - Standard Theme Picker (2026-12-09)

**A ready-made appearance control.** `E.themePicker(host, options)` gives any page the same
theme picker the Domma website uses: a labelled dialog with palette previews, Light, Dark and
All filters, and an optional Follow system choice.

🎨 **Pick from what you load**

*   It reads `Domma.theme` and the theme CSS already on the page, so there is no separate
    palette list to keep in step. Pass `themes` to offer a subset, or `{id, label, from, to}`
    entries for custom labels and swatches.

*   `system: {lightTheme, darkTheme}` adds Follow system, which tracks the device setting until
    an explicit palette is chosen.

⚙️ **Behaviour**

*   Choices persist through `Domma.theme.init({persist: true})`, or through an optional
    `storageKey` when engine persistence is off.

*   Native dialog with the shared focus trap and Escape to close. `open`, `close`, `toggle`,
    `select`, `setOptions` and `destroy`, with `beforeselect`, `select`, `change` and the other
    component events.

### v1.3.0 - Resizable Slideovers (2026-12-09)

**Every slideover can now be resized.** A handle on the inner edge lets people drag a panel
wider or narrower (or taller and shorter for top and bottom panels), and the size they choose
is remembered next time it opens.

↔️ **Drag or keyboard**

*   Drag the handle with a mouse, finger or pen. With the handle focused, the arrow keys move it
    32px (Shift for 96px), Home and End jump to the smallest and largest sizes, and a
    double-click puts the panel back to its normal size.

*   Sizes stay inside the screen, so a panel is always usable on a phone. The handle is the
    last Tab stop in the panel and is announced as a separator with its current size.

⚙️ **Options**

*   On by default. `resizable: false` turns it off for a panel; `resizeKey` sets the storage key
    for the remembered size; `minResizeSize` and `maxResizeSize` set the limits in pixels
    (280 wide or 160 high by default, never more than the screen).

*   Handles and listeners are removed with the panel, and `setSize()` / `setPosition()` keep
    working as before.

### v1.2.5 - Christmas Icons (2026-11-27)

**Nine new festive icons** in the Seasonal set, for an advent calendar, a Christmas quiz or a
crossword and the rest of December: `christmas-quiz` (a bauble with a question mark),
`christmas-crossword` (a grid with a sprig of holly), `cracker`, `stocking`, `santa-hat`,
`christmas-pudding`, `gingerbread-man`, `advent-calendar` (one door open) and `candle`.

🎄 **Drawn like the rest of the set**

*   Same rules as the existing Seasonal icons (`tree`, `bauble`, `holly`, `snowman` ...): a 24px
    grid, round 1.5px strokes, no fill, so they take the colour of the text around them and sit
    beside the others at any size.

*   They join the Seasonal category in `I.listCategories()` and the icon showcase; no names
    clash with the existing set (541 -> 550). A test checks each one is registered, listed and
    renders.

### v1.2.4 - Toasts show above panels (2026-11-19)

- Toasts now sit above dialogs, slideovers and popovers (toast container z-index 10060), so a message such as "Details saved" is never hidden behind an open panel.

### v1.2.3 - Field names with quotes validate (2026-11-16)

- A form field whose name holds a quote, backslash or line break now validates; its error and value selectors are quoted properly.
- The CRUD delete prompt shows a record's name as typed again (1.2.2 showed `&lt;` and `&amp;` literally when DOMPurify was not loaded).

### v1.2.2 - Form wording keeps only simple inline formatting (2026-11-16)

- Form wording that may hold markup (helper text, checkbox labels and hints, wizard step titles, descriptions and button texts, and form modal titles) is now cleaned to a short list of inline tags: links, bold, italic, code, line breaks and similar. Anything else is reduced to its text, and links keep only safe addresses.
- Also escaped: the dropzone input id, textarea rows, class-name options, section grid columns, the F.crud row id, edit title and delete prompt.

### v1.2.1 - Table and form text is shown as text (2026-11-16)

- Sortable table column titles, and the values and labels of select, multiselect, radio and checkbox-group options, are now written as text, so markup in them can no longer run or change the page. Form attribute values (placeholder, pattern, min, max, step, autocomplete, id, name, file accept) are escaped once. CSV export doubles quotes in headers.
- A column title or option label that contains markup or entities now shows them literally. An option with a null value renders `value=""` instead of `"null"`, a missing option label shows its value, and null options are skipped.

### v1.2.0 - Themed list markers (2026-11-13)

- Add themed `list-check`, `list-chevron` and `list-dash` marker styles for native unordered lists and individual list items. Marker colours follow the active theme, nested lists retain their own styles, and chevrons follow right-to-left text direction.

### v1.1.1 - Dependency refresh and build compatibility (2026-11-06)

- Refresh build, test and browser tooling, including Vitest 5, jsdom 31 and the TypeScript 7 CLI.
- Retain TypeScript 6 compiler APIs for compatible declaration generation and catalogue output; validate consumer declarations with TypeScript 7.
- Update the development server watcher to Chokidar 3, removing its older vulnerable watcher dependencies.
- Adapt DOM test setup and iframe focus fixtures to the current jsdom environment, with iframe behavior verified in Chromium.

🔁 **domma-reactive 1.3.2**

*   Domma is now built against domma-reactive 1.3.2 - see [its release notes](https://github.com/pinpointzero73/domma-reactive/blob/v1.3.2/CHANGELOG.md).

- Build against domma-celebrate 1.5.1 and domma-reactive 1.3.2 with verified browser, CommonJS and ES module artifacts.

### v1.1.0 - Admin Atelier (2026-11-06)

Admin Atelier adds a warm corporate palette in light and dark modes. Ivory and stone surfaces pair with ink-blue actions in light mode; warm graphite and softened blue define dark mode. Bronze accents, restrained corners and subtle shadows keep the interface calm and structured.

- Register `admin-atelier-light` and `admin-atelier-dark` in the Domma theme engine and Theme Roller.
- Generate both variants from the shared admin component token contract and include them in distributed theme CSS.
- Validate text, muted labels, buttons, sidebar and tooltip contrast in both modes.

### v1.0.1 - Context menus stay open while scrolling (2026-10-27)

### Fixed

- Scrolling a long context menu or one of its submenus keeps it open. Scrolling the surrounding page still closes the menu.
- Context menus contain scroll gestures and remain within the viewport on smaller screens.

### v1.0.0 - Domma 1.0 (2026-10-26)

### Changed

- **The API is stable.** From 1.0, a change that breaks working code needs a new major version: patch releases fix bugs, minor releases add features. 1.0.0 contains no code changes from 0.60.0. It marks the end of the road-to-1.0 work, done in 0.54 to 0.60:
  - **0.54:** globals and `noConflict`, imports that are safe in Node, packaging.
  - **0.55:** one set of conventions (`open`/`close`, `destroy()`, `E.get`, `dm:` events, one instance per call with `all()`), and each web component is a thin wrapper over its `E.*` component.
  - **0.56:** dropzone, range slider, command palette, split pane, virtual list, i18n and focus trap.
  - **0.57:** focus trapping in modals, slideovers, dialogs and popovers, and type declarations generated from the source.
  - **0.58:** the deprecated forms removed.
  - **0.59 / 0.60:** the type catalogue.
- **The docs describe the current API.** The README and Components guide still described the timeline alias and the array-shaped factory results as working; both were removed in 0.58.

### v0.60.0 - Added: every component's options in the type catalogue (2026-10-25)

### Added

- **The type catalogue lists every `E.*` component's options.** `elements` in `domma-js/types/catalogue.json` maps each factory that takes an options object to its options type - `progression`, `rangeSlider`, `datePicker` and the rest, not only the components `$.setup()` can create. Domma CMS uses it to describe its shortcodes' settings.

### v0.59.0 - Added: a type catalogue for editors and tools (2026-10-25)

### Added

- **A type catalogue for tools that cannot run TypeScript.** `assets/types/catalogue.json` (`domma-js/types/catalogue.json`) lists every component `$.setup()` can create, its factory and its options: each option's kind (boolean, number, string, the values of an enum, ...) and its doc line, read from the generated declarations. `npm run build:types` writes it and `npm run check:types` fails when it is stale. Domma CMS's page editor uses it to check a page's config.

### Fixed

- **`$.setup()` gives `cookieConsent`, `notification` and `alarm` their options.** They were called with the selector in place of the options, so a config's options for them were dropped.
- **Setup config types say what works.** `initial` and event `text` / `html` / `attr` values take numbers and booleans (they are converted to text), and a `form` component's options are typed as `FormSetupOptions` - its own options plus `schema` and `data`.

### v0.58.2 - Fixes: command palette recents survive a reload (2026-10-25)

### Fixed

- **Command palette recents from async pages and sources.** A command that came from an async `children` page or a `source` search was remembered only by id, so after a reload nothing could find it and it vanished from Recent. A link command (an `href`, no `action`) now keeps a copy of what it needs to be shown and followed again, under `<recentKey>:saved`; `clearRecent()` removes both keys.

### Added

- **`resolveRecent(id)`** option on `E.commandPalette`: returns the command for a remembered id the list does not hold (one that runs code, which cannot be saved). A command it returns under a different id is ignored.

### v0.58.1 - Fixes: range slider reset and tooltip attribute, wizard Previous, table rows in .html(), focus trap layers (2026-10-25)

### Fixed

- **Range slider and form reset.** Inputs the slider creates (a container target, or the second thumb), and a caller's input without a `value` attribute, now get the starting value as their `value` attribute, so a form reset puts the slider back where it started instead of the midpoint. `destroy()` gives the caller's input back its own attribute.
- **Range slider no longer wears `data-tooltip`.** Its tooltip setting moved to `data-tooltip-mode` on `.dm-range-slider`, because `[data-tooltip]` is what pages scan to attach `E.tooltip()` - a slider picked up a tooltip reading "hover". Restyled CSS that targeted `.dm-range-slider[data-tooltip=…]` should use `[data-tooltip-mode=…]`.
- **`F.wizard` Previous keeps what was typed.** Leaving a step by Previous, `prevStep()`, `nextStep()` or `goToStep()` saves that step's values first (without validating), so coming back shows them and `getStepData()` includes them.
- **`.html()` into a table part.** Rows written into a `<tbody>`, `<thead>`, `<tfoot>` or `<table>`, and cells into a `<tr>`, are no longer dropped by DOMPurify, which parses as if into `<body>`. They are sanitised in their table context, with the same rules as before.
- **Focus trap `allowOutsideFocus: 'layers'`.** A `position: fixed` element that was already on the page and stacks below the trap (a fixed site header under a modal) is now page, not a floating layer, so focus can no longer leave an overlay for it. Toasts, popovers and anything opened after the trap still count as layers. New helper: `stackLevel(el)`.

### Changed

- **Kickstart types.** The MPA kickstart (CLI `init` and `add-ai`, and the browser builder's AI files) now ships `frontend/types/` copied from the declarations generated from the source (`assets/types`), replacing a hand-kept copy that had drifted. `build:types` runs before `build:kickstart-files`.

### v0.58.0 - Deprecated APIs removed (2026-10-24)

### Removed (breaking)

Everything 0.55 marked as deprecated is gone. Domma CMS 1.10.14 (with Docs 2.14.1) and Docs Pro 0.11.2 no longer use them; update those before this release.

| Removed | Use instead |
|---|---|
| Modal's unprefixed `open` / `close` DOM events on `modal.element` | `modal.on('close', fn)` / `modal.once('close', fn)`, or the bubbling `dm:modal:close` (detail `{instance, args}`) |
| Popover's `popover:show` / `shown` / `hide` / `hidden` DOM events | `pop.on('shown', fn)`, or bubbling, cancelable `dm:popover:<name>`; `e.detail.instance` replaces `e.detail.popover` |
| Sortable's `sortable:start` / `move` / `sort` / `drop` / `cancel` / `end` DOM events | `.on('sort', fn)`, or `dm:sortable:<name>`; the old detail is `e.detail.args[0]` |
| Using `E.tooltip()`, `E.buttonGroup()` or `E.listGroup()` as an array (`[i]`, `length`, `forEach`, `map`, iteration) | `.all()` on the result, or `E.tooltip.all(sel)` / `E.buttonGroup.all(sel)` / `E.listGroup.all(sel)` |
| `E.buttonGroup()` / `E.listGroup()` returning `[]` when nothing matches | They return `null`, like `E.tooltip()`; `.all(sel)` still returns `[]` |
| `E.timeline(selector, options)` | `E.progression(selector, {mode: 'timeline', ...options})` |
| `Domma.theme.setVariant()`, `toggle()`, `listVariants()` | `Domma.theme.set('ocean-dark')`, `listThemes()` / `listBases()` |
| ThemeRoller `loadPreset()` | `Domma.theme.set(name)` |

`show()` / `hide()` / `isVisible()` stay as permanent aliases of `open()` / `close()` / `isOpen()`. `window.DommaOptions.deprecationWarnings` is still read, for future deprecations.

### v0.57.0 - Focus trapping in overlays (2026-10-24)

### Focus stays in modals, slideovers, dialogs and popovers

*   `E.modal`, `E.slideover` and `E.alert` / `E.confirm` / `E.prompt` now keep Tab and Shift+Tab inside while they
    are open, and put focus back where it was when they close. The modal's cycle runs through its X, the content
    you put in it and the footer buttons in the order they show. A slideover focuses its panel on open, so the
    first Tab reaches its first control; a field you focus after `open()` keeps focus.
*   New options `trapFocus` (default `true`) and `returnFocus` (default `true`) on all three. A modal or slideover
    without a backdrop is not trapped unless you pass `trapFocus: true`, since the page beside it stays usable.
*   Overlays stack: a modal from a slideover, a confirm from a modal, a slideover from a slideover. The newest
    holds Tab; closing it hands focus back to where it was in the one beneath, which holds Tab again. An overlay
    closed underneath a newer one leaves focus alone and passes its own return target up.
*   Toasts and their buttons, popovers, context menus, date pickers and other floating panels opened from an
    overlay keep focus and clicks; Tab moves through them and back into the overlay. The page behind, and an
    overlay beneath, stay out of reach. Mark anything else that should take focus with `data-focus-trap-allow`.
*   Tab is left alone when something used it first: a textarea that indents on Tab, a grid that moves between
    cells, an editor's own Tab handling (anything that calls `preventDefault()`).
*   Popovers keep their non-modal Tab behaviour. Inside an overlay, Tab off the end of one goes to the next
    control in that overlay, not the page behind. `trapFocus: true` on a popover now uses the focus trap.
*   Escape and the close buttons still call `close()`, so a guard you put on `close` still runs. `destroy()`
    removes the trap. Nothing is made `inert`.
*   Focus trap: Tab is decided as the key reaches `window`, so handlers on the way can claim it; new options
    `allowOutsideFocus` (`false` | `true` | `'layers'` | function) and `register`; a trap whose containers left the
    page lets go of focus.

### Types generated from the source

*   The TypeScript declarations (`assets/types/`, the package's `types`) are now generated from the JSDoc in `src/`
    by `npm run build:types` (part of `npm run build`) instead of being written by hand. They cover what they did
    before and more: the router (`R`), auth (`A`), forms (`F`), effects, blueprint helpers (`B`), web components,
    every `E.*` factory and its instance, and the Schema Builder. `H.get<T>()` and the other HTTP methods are
    generic, `$()` events are typed by name (`'click'` gives a `MouseEvent`), and `isDomma()` is a type guard.
*   Every alias Domma puts on `window` is now declared as a global (`E`, `H`, `I`, `T`, `R`, `A`, `F`, `B` joined
    `$`, `_`, `M`, `D`, `S`), plus `FL` from domma-flags.
*   Types now follow the code where the old hand-written ones did not: names and members that never existed are
    gone (`HttpResponse`, `ThemeChangeEvent`, `BackToTopScrollEvent`, `BackToTopShowEvent`, `H.setDefaults`,
    `S.setPrefix`, several DataTable methods), and signatures that were wrong are fixed (`T` `filter` / `filterBy`,
    `PageInfo.page`, `theme.preview(theme)`). Module values such as `utils` or `elements` are type-only exports, since
    the ES module never exported them at runtime.
*   The separate hand-kept copy in `public/assets/ide/phpstorm/` is retired; point an IDE at `assets/types/index.d.ts`.
*   `npm run check:types` (in `make check` and CI) fails when the committed declarations differ from a fresh
    generation, and type-checks a small consumer under `tsc --strict`. See [docs/Types.md](Types.md).

### Fixes

- A click, key or input handler inside a modal, slideover or dialog may move focus outside it on purpose - an "Insert" button that focuses the page editor behind its slideover, inserts, then closes keeps working (`allowScriptFocus`, on for the overlays). Focus that escapes any other way is still brought back.

- A date picker or dropdown opened from inside a slideover or modal draws above it instead of behind it.
- `A.createUserInfo()` renders the signed-in user and wires its logout button; it had no constructor, so it never did. The button keeps working after a login or logout re-renders it, and `destroy()` stops listening for auth changes.

### v0.56.0 - New components: dropzone, range slider, command palette, focus trap, split pane, virtual list and translations (2026-10-24)

### i18n

*   New `Domma.i18n` module, with `Domma.t(key, params)` as the shortcut: messages as nested JSON
    (flattened to dot keys, merged on `add()`), `load()` from a URL via `H.get` or a loader (cached,
    concurrent loads shared), a fallback chain (`fr-CA` -> `fr` -> fallbacks).
*   Plurals and select as objects of forms (`{one, few, many, other, '=0'}`, `{select: 'gender', ...}`)
    chosen by `Intl.PluralRules`, ordinals included. No ICU parser to ship.
*   `t()` returns plain text; `html()` keeps the message's markup and escapes every param. Messages
    are never evaluated.
*   `number()`, `currency()`, `date()` (Date, timestamp, string or `D()`), `relative()` and `list()`
    over cached `Intl` formatters in the current locale.
*   `translate(root)` fills `data-i18n`, `data-i18n-html` (sanitised) and `data-i18n-attr`, with
    `data-i18n-params`; changing locale sets `<html lang dir>` (rtl for Arabic, Hebrew, Persian,
    Urdu...) and re-translates the page. `detect()` picks a locale from storage, the browser or
    `<html lang>` and can remember it with `S`.
*   Missing keys return the key (or `default`), fire `missing` and an `onMissing` hook, and warn once;
    `window.DommaOptions = {i18nWarnings: false}` silences them. Events `change`, `missing`, `loaded`
    via `i18n.on()` and as `dm:i18n:*` on document.
*   `data-i18n-attr` never writes event handlers (`on*`), `style`, `srcdoc` or `formaction`, and URL
    attributes (`href`, `src`, `action`, ...) only take http(s), `mailto:`, `tel:` or relative values -
    so neither a message nor a param can add script. Refusals warn once.
*   Types in `assets/types/i18n.d.ts`; guide in `docs/I18n.md`; showcase page `showcase/i18n/`.

### Focus trap

`E.focusTrap(container, options)` keeps Tab, Shift+Tab and stray focus inside one or more containers while it is
active. Tabbables are found live (shadow roots included), a container with nothing tabbable takes focus itself, and
traps stack - opening a second pauses the first, closing it hands focus back. Options for initial and returned focus,
Escape, outside clicks and `inert` on the rest of the page. Also importable on its own from
`src/components/focus-trap.js` for other components.

### Command palette

`E.commandPalette(options)` is a Cmd/Ctrl+K launcher: fuzzy search with highlighted matches, groups, recent commands
(remembered with `S`), shortcut hints, nested pages (arrays or async), and an async `source` that is debounced and
abortable with loading, empty and error states. Full keyboard support, the ARIA combobox + listbox pattern, a focus
trap, theme tokens, reduced motion and a full-width panel on phones.

### Split Pane

`E.splitPane(container, options)` makes resizable panes out of a container's children, with draggable,
focusable `role="separator"` gutters between them. Side by side or stacked, 2 or more panes, nests.
Min/max sizes in px or %, `snapOffset`, collapsible panes (double-click, a gutter button, Enter, or
`collapse(i)` / `expand(i)`), sizes remembered with `persistKey`, RTL, and iframes in panes cannot swallow a
drag. Events: `beforedrag` (cancelable), `dragstart`, `drag`, `dragend`, `resize`, `collapse`, `expand`.
Showcase: `showcase/elements/split-pane/`.

### Virtual List

`E.virtualList(container, options)` renders only the visible rows of a long list in a scrolling container -
100,000 fixed-height rows keep about fifteen rows in the page. Fixed `itemHeight` or `'auto'` with measured,
cached heights and a stable scroll position; `keyField` re-uses rows; `prepend()` keeps your place;
`scrollToIndex(i, {align})`. Infinite loading with `loadMore()` (one load at a time, loading / end / error rows,
retry). Roving-tabindex keyboard navigation (arrows, Page Up/Down, Home/End, Enter) that never loses the
focused row. Strings from `render()` are sanitised unless `safe: false`. Events: `render`, `scroll`,
`loadmore`, `loaded`, `end`, `error`, `itemclick`. Showcase: `showcase/elements/virtual-list/`.

### Dropzone

`E.dropzone(target, options)` turns an element into a place to drop, browse for or paste files. A real
`<input type="file">` (yours, or one it adds) carries them, so inside a `<form>` the files submit with it - the
input's file list is kept in step with what the area shows. Rules: `accept`, `maxSize`, `minSize`, `maxFiles` and
a cancelable `onBeforeAdd`; refusals fire `reject(entry, 'type' | 'size' | 'count')` and are announced to screen
readers. Images get thumbnails. With `upload: {url, field, headers, data, concurrency}` each file is sent on its own
with a progress bar, automatic `retry`, a Retry button and `cancel()`. A file dropped just outside the area no
longer navigates away from the page while a drag is under way. `F.create` takes `type: 'dropzone'`.

```javascript
E.dropzone('#attachments', {accept: 'image/*,.pdf', maxSize: 5 * 1024 * 1024, maxFiles: 4});
```

### Range slider

`E.rangeSlider(target, options)` (alias `E.slider`) - one value or a `[low, high]` range between two thumbs, with
ticks, labelled marks, a tooltip, vertical orientation and right-to-left support. Full keyboard (arrows, Page Up /
Page Down, Home / End), ARIA sliders with `aria-valuetext` from the `labels` formatter, and pointer dragging with a
touch-sized hit area. Real `<input type="range">` elements carry the value and fire native `input` / `change`, so
forms, `FormData` and model bindings see it. `F.create` takes `type: 'slider'`.

```javascript
E.rangeSlider('#price', {range: true, min: 0, max: 1000, step: 10, value: [100, 600], labels: v => '£' + v});
```

### v0.55.0 - API conventions, one implementation per component (2026-10-24)

### API conventions (non-breaking)

- Every `onX` option on the UI components now has a matching `.on('x', fn)` event and a bubbling `dm:<component>:x` DOM event with `detail = {instance, args}`. Options run exactly as before.
- Overlays (dropdown, sidebar, autocomplete, pillbox, slideover, date picker, context menu, cookie consent) all answer `open()`, `close()`, `toggle()` and `isOpen()`; `show()`, `hide()` and `isVisible()` stay as permanent aliases. Popover gains `open()`, `close()` and `isVisible()`.
- The aliases, close buttons, backdrops and Escape all call `close()` by name, so a "discard changes?" guard patched onto `instance.close` covers every way out.
- Slideover, dropdown, sidebar, date picker, autocomplete, pillbox and context menu fire a cancelable `beforeclose` (and `beforeopen`): return `false` from `onBeforeClose` or a listener, or call `preventDefault()`, to keep it open. `destroy()` always closes.
- `E.buttonGroup()` and `E.listGroup()` return the first instance when the selector matches several elements, with `.all()` (and `E.buttonGroup.all()` / `E.listGroup.all()`) for the list. Using the result as an array still works, with a one-time warning, until 1.0.
- `E.get(el)` finds skeletons, avatars, avatar groups and choosers as well as every component; `E.popover.getInstance`, `E.skeleton.get`, `E.avatar.get` and `E.avatarGroup.get` give the same answer.
- `E.chooser()` with a missing host returns an inert chooser instead of `null`, and choosers have an `element` property.
- `E.notify({title, body, ...})` works as well as `E.notify(title, options)`.
- Alarms: `removeAlarm(id)` is the name; `remove(id)` keeps working.
- Fixes: a sidebar's floating toggle is removed on `destroy()`; a destroyed cookie consent is no longer handed back by `E.cookieConsent()`; destroying a slideover in the frame it opened no longer throws.

See "Conventions" in docs/Components.md.


### One implementation per component

`E.card`, `E.modal`, `E.tooltip`, `E.badge`, `E.numberBadge`, `E.toast`, `E.loader` (with `showLoader`, `hideLoader`, `fullscreenLoader`), `E.backToTop`, `E.createModal` and `E.showModal` now each have one implementation, a component like the rest (`src/components/`). The `<domma-*>` tags are thin shells that build that same component on themselves.

- The element you pass is the component's element. Nothing replaces it any more, so references you hold, listeners bound to it, `#id` lookups and `E.get(el)` all keep working. Every instance has a real `options` object.
- Theme colours reach every one of them. Inside the old shadow roots, `--dm-primary`, `--dm-success`, the greys and the shadows were declared in terms of themselves, which made them invalid, so each component drew its hard-coded fallback whatever the theme. In Chrome under `ocean-dark`, the page's primary was `#48cae4` and a badge's was `rgb(79, 70, 229)`. Card, badge, number badge, tooltip, toast, loader and back-to-top are now plain page markup styled by `elements.css`. The modal keeps a shadow root (on your element) and now uses the theme.
- Events follow the shared conventions: every `onX` option has a matching `.on('x')` and `dm:<component>:x` DOM event. The old unprefixed `close`, `show`, `click` and `remove` events no longer leak out of nested components, and a badge click fires once.
- Modal: `onClosed` fires, and factory modals honour `onOpened`, `onClosed`, `headerClass`, `bodyClass` and `className`. New cancelable `onBeforeOpen` / `onBeforeClose` (also `.on('beforeclose')` and `dm:modal:beforeclose`). The X, backdrop and Escape call `close()` by name, so a replaced `close()` is honoured, and Escape closes only the top modal. The unprefixed `open` and `close` DOM events are still dispatched on the element, once per open or close, until 1.0. `show()` / `hide()` stay as aliases of `open()` / `close()`. `showModal()` resolves with `null` when the modal is closed without a button.
- Modal content (`content`, `setContent()`) is sanitised as `$().html()` does, which removes inputs and buttons. Pass `{safe: false}` for trusted markup. Selector mode keeps your `.modal-header` / `.modal-body` markup and wires its `.modal-close`, `[data-close]` and `[data-dismiss="modal"]` buttons.
- Toast: the message is always text unless you pass `html: true`, which is now sanitised (`safe: false` for trusted markup). `E.toast('123')` shows "123". `action` is a shorthand for a single `actions` entry, and an action's `onClick` is called.
- Tooltip: `E.tooltip(selector)` sets up every match, not just the first. It returns the first instance, and `all()` (or `E.tooltip.all()`) gives every one; using the result as an array still works, with a one-time warning, until 1.0. A tooltip whose target is removed from the page hides with it. The tooltip appears beside the target without wrapping it. A `title` is used as the content when there is no `content` (the browser's own tooltip is held back), and keyboard focus shows hover tooltips.
- Badge keeps child markup such as icons, and card keeps loose text. Card's `hoverable` gives the `.card-hover` border highlight, and `color: 'primary'` adds `.card-primary`.
- `fullscreenLoader()` reuses one overlay, and `hideLoader('#dm-loader-fullscreen')` hides it. Loader options given as strings (`centered: 'false'`) are read correctly.
- `E.backToTop('#my-button')` now uses that button, and inside the container it watches, it sticks to that container's corner. Any other selector still adds a button to the body.
- The `<domma-*>` tags are registered on first use or when the page contains one. Their methods (`badge.setVariant()`, `nb.increment()`) are on the tag, and a changed attribute updates the component. `<domma-toast>` is gone (use `E.toast`). So is the `legacy-wrappers` module with its `createXWrapper` exports, which nothing in Domma used.

### v0.54.0 - Safer escaping, Node imports, noConflict and a quieter install (2026-10-24)

### Security

- Escape `"` and `'` everywhere Domma escapes text. The old helpers left quotes alone, so a prompt's prefilled value, a modal button id or a schema-builder field name could close its attribute and add a script handler.
- Sanitise card `content` and `setContent()` as `$().html()` does. The check called a misspelt function, so card HTML went in raw. Like `.html()`, this removes buttons, inputs, SVG and `data-*` attributes (so `data-icon` too), and escapes everything when DOMPurify is not loaded; pass `{safe: false}` for trusted markup.
- Escape progression priorities and treeview icon and colour values.

### Fixes

- Import Domma in Node (SSR, Astro, plain vitest) without `HTMLElement is not defined`.
- Router: uses its own modules rather than `window.$`/`M`/`_`/`I`, so it works with `globals: false` or after `noConflict()`; a template that fails to load no longer stops all later navigation; `destroy()` removes its listener; params are decoded; `#/search?q=x` matches `/search` and gives `to.query`; a blocked navigation puts the previous address back; `next('/login')` redirects.
- HTTP: 204, `head()` and empty or non-JSON responses resolve instead of throwing; `FormData`, `Blob` and other raw bodies are sent as they are; falsy bodies are sent; `delete()` sends no body unless given one; new `timeout` option; errors carry `status` and `body`.
- HTTP now sends cookies to the same origin only (`credentials: 'same-origin'`). Pass `credentials: 'include'` for a cross-origin API that needs them.
- Auth keeps the token through a network error or a 5xx; only a 401/403 signs the user out.
- `Component.on()`/`off()` work, Popover and Sortable included; the `timeline()` deprecation warning shows once and can be silenced.

### New

- `Domma.noConflict()` hands `$` and `_` back to jQuery or Lodash; `noConflict(true)` hands back every short alias (`window.Domma` stays).
- `window.DommaOptions` (set before Domma loads): `globals: true | 'safe' | false`, `cloak`, `theme`, `purifyWarning`, `deprecationWarnings`.
- `Domma.isDomma(value)`.

### Packaging

- No install script: the interactive `postinstall` prompt is gone (`npx domma setup-ai` does the same).
- No runtime dependencies: the unused `@fastify/cors` is removed.
- Sourcemaps ship beside the bundles, and `package.json` has an `exports` map (every existing deep path still resolves).
- Types match the real named exports and declare `DommaOptions`.

### v0.53.3 - Seasonal illustration redraws (2026-10-20)

### Celebrations

- Update domma-celebrate to 1.5.0: a redrawn St George's Day castle and 26 seasonal flowers, heritage props, Halloween details and Valentine's keepsakes.
- Patron Saints' Day background particles start throughout the scene while keeping their gentle drift.
- Refresh the dommajs.org celebration assets so the live showcase uses the same artwork.

### v0.53.2 - Scribe effects follow speed and delete speed (2026-10-17)

- Stretch a Scribe entrance effect (fade, bounce or glow) to the unit's `speed` when that is slower than the effect's own length, so a slow sentence-by-sentence fade fades in slowly instead of waiting and then snapping in.
- Fade units that came in with an effect back out over `deleteSpeed` when they are undone; the next action waits for the fade to finish. Pause, restart and stop hold or clear a unit mid-fade, and text without an effect still deletes at once.

### v0.53.1 - Keep the email caret in its editor (2026-10-16)

- Fix smooth carets attached before an editor is mounted, including the email compose body. Resolve the caret layer's positioning parent when the focused editor is ready to draw, so the caret stays beside the text instead of at the top of the compose window.
- Preserve native selection, formatting and scrolling, and restore the parent's original positioning when the caret is removed.

### v0.53.0 - Smooth typing across forms and editors (2026-10-15)

- Add `Domma.smoothCaret` for text inputs, textareas and rich-text editors. A short caret glide follows typing and keyboard movement while the browser keeps ownership of text, selection, undo and composition.
- `install()` enhances fields on focus, including dynamically rendered wizard steps, dialogs and text inputs inside Web Components. It retains only the focused automatic instance and cleans up when a field blurs or is removed.
- Share Automatic, Smooth and Native preferences across editing surfaces in the same browser. Automatic follows reduced motion; explicit Smooth enables the glide. Forced-colour mode keeps the native caret.
- Keep password fields, read-only fields and controls whose browsers do not expose text selection (such as email and number inputs) native. Single-line input positioning accounts for vertical centring and horizontal scrolling.

### v0.52.4 - Twenty celebration scenes and personal sparkler greetings (2026-10-15)

- Update domma-celebrate to 1.4.0 and ship all 20 themes with lazy ESM chunks and bundled font licences.
- Add New Year, Chinese New Year, Easter, Summer Garden, Winter, Autumn, weather rain, Money Rain, Graduation, Birthday, Anniversary and standalone greetings to the demos and guides.
- Support custom sparkler messages with names, year substitution, stroke/cursive lettering and gold/silver sparks. Garden bees visit flowers, bunnies hop and butterflies reuse the illustrated meadow flight.

### v0.52.3 - Dialogs answer only the keys meant for them (2026-10-15)

`E.confirm`, `E.prompt` and `E.alert` no longer act on the key press that opened them. A dialog opened from a keydown handler - Enter on a list row whose action asks "Throw away the changes?" - used to receive that same Enter as it bubbled to the document and answer OK on the user's behalf. A dialog now starts listening only once the opening event has finished, and a held key's auto-repeat is ignored until it is pressed afresh. Enter on a focused dialog button does what that button says (Enter on Cancel used to confirm). New option `danger: true` on `E.confirm` styles OK as a danger button and starts focus on Cancel; the default focus is unchanged.

Escape now closes only the top-most layer. A confirm or prompt opened over a slideover takes the Escape for itself, so the slideover stays open behind it (a dialog with `keyboard: false` still keeps Escape from the layers beneath). With slideovers stacked, one Escape closes the top one only; a top slideover with `closeOnEscape: false` keeps the ones beneath open too. A top slideover opened with `keyboard: false` or `closeOnEscape: false` now keeps the panels beneath it open on Escape (before, they closed). A destructive confirm (`danger: true`) answers Enter only through a focused button. Clicks are unchanged. A dialog opened after the page body was replaced now appears instead of going into a detached container.

### v0.52.2 - The screen follows the address (2026-10-15)

The router no longer drops an address change that arrives while a route change is running. A link, Back or Forward, or a typed address within the transition (the middleware, the fade out, the render and the fade in) used to move the hash and leave the old screen showing. Route changes now run one at a time: a change made during one is remembered, and once that one is done the router shows the route the address names - unless the address has come back to the screen already shown. Several changes in one transition land on the last. A change made while middleware is still deciding now waits its turn instead of running alongside.

### v0.52.1 - Required selects start empty (2026-10-14)

A required select in a Forma form with no value now opens on a "-- Select --" placeholder that cannot be picked again. Before, the browser showed the first option as chosen while the form's value stayed empty, so anyone who wanted that first option left the select alone and the form was refused as incomplete. A select given a value, an optional select and a multiple select are unchanged.

### v0.52.0 - Consistent carousel image heights (2026-10-14)

Image carousels now use one viewport for every slide and crop images from the top. The default uses the shortest image after scaling to the carousel width; `heightMode: 'average'` uses the midpoint of the shortest and tallest scaled images, and `height` sets a fixed pixel height.

Sizing updates when images load and the container resizes, works with slide, fade and crossfade, and leaves text-only carousels in flow. Carousel teardown removes resize observers and image listeners.

### v0.51.14 - Fireworks fire again (2026-10-13)

The CSS fireworks referred to keyframes that no longer exist (`dm-firework-*` after they were renamed `dm-fw-*`), so the sparkle and launch never animated, and the explosion stayed invisible. Every firework variant now names a real keyframe; a test keeps it that way.

### v0.51.13 - Modal footer follows the theme (2026-10-13)

The `<domma-modal>` footer used `--dm-surface-subtle`, a token no theme defines, so it fell back to white and showed a white bar in dark themes. It now uses `--dm-surface-secondary`, which every theme sets.

### v0.51.12 - Attribute values in reactive lists read as typed (2026-10-13)

Bundles domma-reactive 1.3.1: a placeholder inside an ordinary attribute of a `data-each` row (`title="{{name}}"`, `aria-label="Actions for {{title}}"`, `data-*`) is no longer escaped twice, so a name with `&`, `<` or quotes shows as typed in tooltips, screen-reader labels and data attributes.

### v0.51.11 - Scribe keeps words together (2026-10-12)

- Scribe wraps between words while preserving per-character entrance effects, partial deletion and playback across render actions. The previous character wrappers allowed lines to break in the middle of a word.

### v0.51.10 - The centred timeline fits a phone (2026-10-11)

- The centred progression timeline (`layout: 'centered'`) stacks on phones. Below 769px each item is now one column - its marker, then its content at full width beside the line - instead of the five-column desktop grid, which squeezed the content into two narrow side columns and pushed the markers off-screen. Wider screens are unchanged.

### v0.51.9 - Smoother Scribe playback (2026-10-11)

- Scribe now keeps accurate typing and deletion timing, resumes interrupted renders and waits without repeating text, and preserves emoji and combined accents as whole characters.
- Entrance effects animate transformable units, inherit surrounding typography, and release their animation styles after settling. The cursor stays visible while typing or deleting, and loops hold the final phrase during their delay.
- Reduced motion displays a readable static phrase. Hover cannot start a manually started Scribe or resume a manual pause.

### v0.51.8 - Factory modals show their content and buttons (2026-10-10)

**`E.createModal()` and `E.showModal()` work again.** Since the modal factory moved onto the `<domma-modal>` component, a modal made from options printed its HTML `content` as text and drew no buttons, so `showModal()`'s promise could never settle from a button. Content now goes in as markup (sanitised when DOMPurify is loaded) and the buttons are drawn.

- `content` is HTML again, shown through the component's body slot - in the page, so your styles and lookups reach it.
- `buttons` are drawn, `onButtonClick` fires, and `showModal()` resolves with the button's id.
- Any Domma web component now keeps options set on it before it is added to the page, rather than replacing them with its defaults.
- The modal container is made again if something removed it from the page.

### v0.51.7 - Your own classes on context menu items (2026-10-09)

**A context menu item can carry its own CSS classes.** Give an item `className` - a string of names or an array - and they are added to its button beside `dm-context-menu-item`, so one item can be styled from your own CSS. The menu-level `className` option already did the same for the whole panel.

- `{label: 'Upgrade', className: 'menu-cta'}` styles a single item.
- Domma CMS uses it for the class box on each context menu item.

### v0.51.6 - Paper in motion and seasonal characters (2026-10-01)

**Ticker tape now curls, tumbles and catches the light. The remaining seasonal characters get the same illustrated treatment as Christmas and Halloween.**

- Curved paper strips with shaded folds, turning faces and a fine lit edge.
- Consistent ticker motion across display refresh rates and sharper rendering on high-resolution screens.
- Bonfire Night's fire, Guy, Catherine wheel, Roman candle and sparklers redrawn in domma-celebrate 1.3.0.
- Illustrated leprechauns, bagpiper, knight, green and Welsh dragons, and Cupid.
- Preserve existing palettes, controls, movement and reduced-motion preferences.

### v0.51.5 - Seasonal Illustrations And Butterflies (2026-10-01)

**Halloween and butterflies share a new illustrated finish.** Tapered wings, delicate veins, wing markings and antennae replace the plain oval wings.

### 🦋 Effects

- Redrawn Halloween pumpkins, ghosts, bats, scarecrow and haunted house, plus Valentine butterflies through domma-celebrate 1.2.0.
- Hinged wingbeats preserve each butterfly’s existing flight path and palette controls.
- Keep pause, resume, burst, container and reduced-motion behavior.

### v0.51.4 - A Snowman To Match (2026-09-30)

**The snowman joins the illustrated Christmas cast.** Domma includes domma-celebrate 1.1.1.

### ⛄ Seasonal effects

- Softly shaded snow, forked twig arms, coal features, a carved carrot, a striped knitted scarf and a holly-trimmed felt top hat.
- Includes all the Christmas redraws and both naughty elves, which remain off by default.

### v0.51.3 - Christmas Characters And Mischief (2026-09-30)

**Christmas decorations now share a warm illustrated style, with two optional naughty elves.** Domma includes domma-celebrate 1.1.0.

### 🎄 Seasonal effects

- Redrawn trees with wrapped gifts, evergreen wreaths, feathered robins, dressed elves, Santa's sleigh and the vintage Christmas express.
- Opt-in peeing and thieving elves, both off by default. The thief takes a real present from a tree and runs away carrying it.
- Separate switches preserve regular walking elves; a thief needs a visible tree and an available gift.

### v0.51.2 - Subtle Card Hover (2026-09-29)

**Cards and boxes now change only their border colour on hover.** The border transitions smoothly from its existing colour to the active theme colour, without an outline or lift.

🎨 **Subtle theme-aware card hover**

*   `.card-hover` transitions only its border to `--dm-primary` on hover.
*   Domma CMS shortcode cards and boxes use the same treatment by default; tinted boxes transition to their selected theme tone, and `hover="off"` still disables the effect.

### v0.51.1 - Quiet Card Highlights (2026-09-29)

**Cards respond to hover without jumping.** The card hover utility now highlights the outline in the active theme's primary colour. Domma CMS cards and boxes use the same treatment by default; colour-tinted boxes highlight in their own theme colour.

🎨 **Theme-aware card hover**

*   `.card-hover` no longer lifts and enlarges its shadow on hover; it highlights the border and outline using `--dm-primary`.
*   Domma CMS shortcode cards and boxes now use the theme-colour outline by default. Tinted boxes use their selected theme tone, and `hover="off"` still disables the effect.

### v0.51.0 - Lists Without the Boilerplate (2026-09-29)

**Binding expressions can now ask questions of a list.** Twelve array helpers ship built in - no
`M.registerHelper` needed - so "is it empty?", "how many are done?" and "only the open ones" no longer
each need a computed.

🧮 **Built-in array helpers** (domma-reactive 1.3.0)

*   `len`, `includes`, `some`, `every`, `count`, `where`, `sum`, `pluck`, `sortBy`, `first`, `last` and `join`, callable from any `data-bind-*`, `data-if`, `data-each` or `{{ }}` expression.
*   They take an `M.observable` or observable array directly (`len(todos)`), read observable fields on each row (`count(todos, 'done')`), and those reads are tracked - ticking one row re-runs the count.
*   `where` and `sortBy` return new arrays, so they can drive a list: `data-each="where(todos, 'done', false) key=id"`.
*   Keys may be dotted paths (`'meta.tag'`) and go through the same prototype guard as every other read. A helper you register under the same name still wins.

🔁 **domma-reactive 1.3.0**

*   Domma is now built against domma-reactive 1.3.0 - see [its release notes](https://github.com/pinpointzero73/domma-reactive/blob/v1.3.0/CHANGELOG.md).

### v0.50.3 - Readable Everywhere (2026-09-28)

**A contrast sweep across the library and the whole Domma site.** Buttons, heroes, footers, toggles and
range sliders now take their colours from the theme's own text tokens, so text stays readable on every theme,
light and dark.

🎨 **Library CSS**

*   Primary, secondary and success buttons, active toggles and editor toolbar buttons use
    `--dm-primary-text` / `--dm-secondary-text` / `--dm-success-text`, falling back to white.

*   `.hero-dark`, `.hero-primary` and `.footer-dark` get fixed readable pairs; `.bg-dark`, `.bg-*-light`,
    sidebar and chooser colours are corrected in `elements.css`.

*   Switches, range tracks and the theme toggle use `--dm-border` and surface tokens instead of fixed greys, so
    they show in dark mode. New token `--dm-secondary-dark`.

🌐 **Site**

*   Every page stylesheet and mini-app theme moved to semantic tokens; inline colours fixed.

*   New `npm run sweep:site` check (part of `npm run validate`): 173 pages and 83 stylesheets, 0 issues.
    Theme contrast risks are down from 11 to 0.

### v0.50.2 - One Clear Warning (2026-09-28)

**Domma Reactive 1.2.1: one cause, one message.** A binding inside an unkeyed `{{#each}}` used to add its own
warning telling you to move it out of the block, which read as "not supported" when a keyed block binds it today.

⚡ **Domma Reactive 1.2.1**

*   An unkeyed `{{#each}}` now gives a single warning that names every binding it dropped - `"data-model",
    "data-on-click"` - and says they bind once the block has `key=`. The advice to move them outside the block
    or wire them up by hand is gone.

*   Inside `{{#with}}`, where there is no key to add, the warning gives the fix that applies there: write the
    full path (`data-model="obj.field"`) without the block.

*   Dropped bindings are still reported when `warnUnkeyed: false` switches the key advice off.

### v0.50.1 - Safer Bindings (2026-09-28)

**Accordions open again, and reactive bindings fail safe.** Accordions whose answer sits inside an
`.accordion-body > .accordion-content` pair showed an empty panel; they now open to the right
content. Domma Reactive 1.2 stops a binding from showing content when it is handed an observable
instead of its value, and expressions gain object and array literals.

🪗 **Accordion**

*   Each header now pairs with its outermost panel. Since 0.48.0 the panel selector matched both
    `.accordion-body` and the `.accordion-content` inside it, so every header after the first opened
    the wrong panel and an open item showed a zero-height inner panel. Domma CMS renders exactly that
    markup for `[accordion]` and collection accordions.

⚡ **Domma Reactive 1.2**

*   A binding whose expression resolves to a bare observable (`data-if="show"` rather than
    `show.value`) now warns once - `"show" is an observable, not its value - use "show.value"` - and
    reads as empty: `data-if` and `{{#if}}` hide, hidden/disabled/checked stay off, text and
    attributes render `''` instead of `[object Object]`. It used to show the content, because an
    observable object is truthy.

*   A virtual `<!-- dm if -->` nested in a virtual list body is left out of the rows instead of
    rendering in every one; the warning still points at `{{#if flag}}`.

*   Expressions accept object literals (`{a: x, 'b-c': y}`) and array literals (`[a, b]`). Computed
    keys, spread, methods and `__proto__`-style keys are refused with the position of the problem.
    Still no `eval` - the parser stays CSP-safe.

### v0.50.0 - Faces and Fine Print (2026-09-28)

**Avatars** - `E.avatar()` draws a person as their picture, their initials or an icon, and
`E.avatarGroup()` stacks a team with a "+N" for the rest. Plus a small set of accessibility and text
utilities: screen-reader-only text, skip links, line clamping, whole-card links and a divider with a
word in it.

👤 **Avatar**

*   `E.avatar(target, {name, src, size, shape, status, ring})`. Initials come from the first and last
    word, one letter for a single name, the part before the @ of an email address, in any script.
    The name picks one of eight tints by a stable hash, so a person has the same colour on every page.

*   Every tint follows the theme on both sides - the hue mixed into the surface, the initials into the
    text - so the initials stay AA on all 39 themes (the weakest pair measures 5.2:1).

*   A picture that fails to load falls back to the initials. Five sizes (`xs` to `xl`), circle,
    rounded or square, a status dot (`online`, `away`, `busy`, `offline` - busy barred and offline
    hollow, so colour is not the only cue) and a ring.

*   Each avatar is named for screen readers - "Jane Smith (online)" - and the picture has an empty
    `alt`. `data-avatar="Jane Smith"` with `E.avatar.scan()` does it without script.

👥 **Avatar groups**

*   `E.avatarGroup(target, {people, max, size, overlap})` renders a list of overlapping avatars
    separated by a ring in the background colour, with a small lift on hover. Earlier avatars sit on
    top, so status dots stay in view.

*   Past `max`, a "+N" button names the hidden people for screen readers and opens a popover listing
    them - or calls your `onMore`. People with an `href` become links.

♿ **Accessibility and text utilities**

*   `.sr-only` (Bootstrap's `.visually-hidden` works too) keeps text for screen readers only;
    `.sr-only-focusable` shows it again on focus, and `.skip-link` is a ready-made skip link that
    appears top left when Tab reaches it. `.not-sr-only` undoes it.

*   `.line-clamp-1` to `.line-clamp-5` cut text after that many lines; `.line-clamp-none` undoes it.
    `.text-truncate` joins `.truncate`.

*   `.stretched-link` makes a whole card follow its main link, with the focus ring round the card.

*   `.divider-text` draws a rule either side of a word - "or" between two sign-in buttons.

*   The showcase layout keeps a page's skip link ahead of its navbar.

*   New showcase pages for Avatar and for the utilities, with a tutorial, and `docs/Avatar.md`.

### v0.49.0 - Popovers (2026-09-27)

**Popovers** - `E.popover()` anchors a panel to a trigger: a title, text, a list or a small form,
opened by click, hover, focus or code, and closed by Esc, a click outside or its own close button. It
is the component help icons, quick-edit panels and profile cards are made of.

💬 **Popover**

*   `E.popover(trigger, {title, content, placement, trigger, dismissible})`. Content is text by
    default; a DOM node, or a function returning one on every open, is used as it is; `html: true`
    sends a string through the sanitiser first.

*   Placement `top`, `bottom`, `left`, `right` or `auto`, each with `-start` / `-end`. The panel
    flips to another side when there is no room, shifts to stay on screen with its arrow still on the
    trigger, and follows scrolling and resizing. It lives at the end of `<body>`, so a card with
    `overflow: hidden` cannot clip it, and sits above modals and slideovers.

*   Accessible by default: a click popover is a dialog - focus moves in, Tab leaves it in page order,
    Esc closes it and puts focus back on the trigger - with `aria-haspopup`, `aria-expanded` and
    `aria-controls` kept up to date. Hover and focus popovers are tooltips joined by
    `aria-describedby`, and hover ones open on keyboard focus too. Reduced motion skips the fade.

*   One open at a time per `group`; a popover opened from inside another keeps its parent open.

*   `show()`, `hide()`, `toggle()`, `setContent()`, `setTitle()`, `update()`, `destroy()`, and
    `popover:show` / `shown` / `hide` / `hidden` events on the trigger (`show` and `hide` can be
    cancelled). Nothing wraps the trigger, and `destroy()` restores every attribute it set.

🏷️ **In markup**

*   `data-popover="..."` (always text), `data-popover-title`, `data-popover-placement` and friends,
    or `data-popover-content="#template"` for rich content, turned into popovers by
    `E.popover.scan(root)`. `$.setup()` takes `component: 'popover'`.

*   New showcase page with a tutorial, and `docs/Popover.md`.

### v0.48.0 - Skeletons and Access (2026-09-27)

**Skeleton loaders** - shimmering placeholders shaped like the content on its way, so a page keeps its
layout while data loads. Plain CSS shapes for hand-written HTML, `E.skeleton()` to write them into a
container, and `E.skeleton.while()` to show them until a promise settles.

🦴 **Shapes in plain CSS**

*   `.skeleton` plus a shape: `.skeleton-text` (with `.skeleton-lines` the last line runs short),
    `.skeleton-heading`, `.skeleton-circle` / `.skeleton-avatar` (`-sm`, `-lg`, `-xl`),
    `.skeleton-image` / `.skeleton-rect` (16:9, or `.skeleton-ratio-*`) and `.skeleton-button`.
    Composites match the real components' sizes: `.skeleton-card`, `.skeleton-list-item` and
    `.skeleton-table` rows.

*   The tint is the theme's text colour mixed into its surface, so it is a quiet grey on light themes
    and a slight lift on dark ones, and a soft band sweeps across. `prefers-reduced-motion` keeps the
    tint and drops the sweep. `--dm-skeleton-bg`, `--dm-skeleton-shine` and `--dm-skeleton-duration`
    override it.

⏳ **E.skeleton() and E.skeleton.while()**

*   `E.skeleton(target, {type, lines, count, rows, columns, avatar, image, animate})` fills a container
    with `'text'`, `'card'`, `'list'`, `'table'` or `'custom'` placeholders, marks it `aria-busy` with a
    polite "Loading..." status and returns `{remove(), replace(content)}`. `remove()` puts back the very
    same nodes, listeners and all.

*   `await E.skeleton.while('#posts', H.get('/api/posts'), {type: 'card', count: 3})` shows the skeleton
    until the promise settles and resolves with its value; if it rejects, the skeleton goes and the
    error is rethrown.

*   `data-skeleton="card"` with `data-skeleton-*` options and `E.skeleton.scan()` for markup-first pages;
    `skeleton` is also a config-engine component.

📊 **DataTable loading rows**

*   `T.create(sel, {columns, loadingSkeleton: true})` shows skeleton rows under the real header until the
    first `setData()`, and `table.setLoading(true)` brings them back for a reload.

♿ **Accessibility and contrast sweep**

*   Modal, Tabs, Accordion, Toast and Table now add their own ARIA roles and states and keyboard
    navigation, and the CSS styles the ARIA disabled, selected, invalid and current states.

*   A 38-theme contrast sweep (`npm run sweep:themes`) found and fixed 31 contrast failures: the
    admin themes' success fill, the sharp finish's muted text and the dark finishes' focus rings,
    Charcoal Dark's focus border, and text on cyan via new intent text tokens.

### v0.47.0 - Fields That Help (2026-09-27)

**Four interactive extras for input groups** - a show / hide password button, a clear button, a
number stepper and a character counter, joined to the field in the same style as the addons from
0.46.0. They are real buttons, clickable and in the tab order, and take the same keys in a blueprint's
`formConfig` and in `E.inputGroup()`: `reveal`, `clear`, `stepper` and `counter`.

👁️ **Show / hide password**

*   `reveal: true` on a password field adds an eye button that switches it between hidden and plain
    text. It is a toggle button (`aria-pressed`) and the icon swaps between `eye` and `eye-off`;
    clicking it leaves the caret in the field.

❌ **Clear button**

*   `clear: true` adds an &times; that appears only while the field has a value. It empties the field,
    fires `input` and `change` - so a Forma model and your own listeners see the change - and puts the
    focus back in the field. It works beside an icon prefix, and the field's corner stays rounded
    while the button is hidden.

➕ **Number stepper**

*   `stepper: true` puts &minus; and + either side of a number field. They step by `step`, stop at
    `min` and `max` with the button at a limit disabled, fire `input` and `change` on each step, and
    repeat while held. The browser's own spinner is hidden. A blueprint field's `step` now reaches the
    input as its `step` attribute.

🔢 **Character counter**

*   `counter: true` shows "12 / 200" under a text field or textarea, using its `maxLength`;
    `counter: 280` sets the limit itself. It updates as you type, is announced politely to screen
    readers and linked with `aria-describedby`, and turns amber from 90% of the limit and red past it.

🔗 **One API, two ways in**

*   `E.inputGroup('#pw', {reveal: true})`, `{clear: true}`, `{stepper: true}`, `{counter: 200}` on an
    input already on the page; the same keys in `formConfig` for a blueprint field. An extra the
    control cannot take is skipped, and `labels` renames the buttons.

*   `E.inputGroup` gains `refresh()` (after setting a value from code), `step(dir)` and `extras`, and
    `update()` adds or removes extras. Binding only extras to a group Forma rendered leaves its addons
    alone.

*   `destroy()` removes every extra and listener; Forma binds the extras after render and tears them
    down on a re-render or the new `form.destroy()`.

🔗 **Readable links on 25 themes**

*   Where a theme's primary colour is too pale to read as text - lemon-light was 1.63:1, silver-light
    2.03:1, sunset-light 2.07:1 - the theme now sets `--dm-link` and `--dm-link-hover`: the primary
    mixed with the theme's text colour, by the least amount that reads at 5:1 or better on the page,
    surfaces and cards. Themes whose primary already reads are unchanged. The mixes use
    `var(--dm-primary)` and `var(--dm-text)`, so a custom theme built on one follows its own colours.

### v0.46.1 - Icons For Every Field (2026-09-27)

**A Forms icon set** - eighteen new icons drawn for the side of a form field, where
`E.inputGroup` and `formConfig.prefix` / `suffix` put them: `email` (@), `name`, `username`,
`password`, `signature`, `birthday`, `company`, `telephone`, `mobile`, `address`,
`postcode`, `website`, `pound`, `dollar`, `euro`, `weight`, `ruler` and `quantity`.

🧾 **The Forms category**

*   A new **Forms** category in `I.listCategories()` and the icon showcase lists the new icons
    together with the existing ones that suit a field - `mail`, `user`, `phone`, `smartphone`,
    `map-pin`, `calendar`, `lock`, `globe`, `credit-card` and more - so an icon picker can offer
    one place to look.

*   Same drawing rules as the rest of the set: a 24px grid, 2px round strokes, no fill, so they
    sit at any size and take the text colour.

### v0.46.0 - Addons That Join (2026-09-27)

**Input addons now join the field they belong to.** `formConfig.prefix` and `formConfig.suffix` used
to draw an absolutely placed box inside the input and pad the text 3.5rem to make room for it, so the
input kept its own border and anything wider than an icon - "kg", "https://" - ran over the text. An
addon and its field are now one Bootstrap-style group: one shared border, rounded outer corners only,
and each addon as wide as what it holds.

🧩 **Addons that join**

*   The focus ring goes round the whole group rather than the input alone, and the addon takes the
    focus and error colours along with the field.

*   Addon colours come from the theme tokens, so every theme, light or dark, draws them in its own
    colours. The dark-mode rule that used fixed greys is gone.

*   Forma now joins addons to selects and textareas as well as single-line inputs.

*   A string slot is shorthand for `{text}`: `formConfig: {prefix: '£', suffix: 'a year'}`.

🔗 **`E.inputGroup()` for inputs already on the page**

*   `E.inputGroup(selector, {prefix, suffix})` joins an icon or text to a hand-written input and
    writes exactly the markup Forma does, so both look and behave the same. `update()` changes or
    removes either addon, and `destroy()` puts the input back as it was.

*   Binding an input Forma has already wrapped reuses Forma's group, so it is also how to change a
    blueprint field's addons after the form is on screen.

*   Text is set as text, never parsed as HTML, and an icon must be a plain icon name.

📚 **Docs**

*   The Input Addons showcase page is rewritten, with a select, a textarea, units, the string
    shorthand, a live `E.inputGroup` demo and a short tutorial. An "Input groups" section is in the
    documentation, and the PHPStorm typings cover `E.inputGroup` and `formConfig.prefix` / `suffix`.

### v0.45.0 - Lists That Make Room (2026-09-27)

**`E.sortable(selector, options)` is drag-to-reorder for the children of one container**, by mouse,
pen, touch and keyboard. Bind it once to the container: items rendered later are sortable without a
refresh, and every item is identified by a key (`data-id` by default), so an order can be reported,
saved and put back.

↕️ **Two modes**

*   **Live** (the default): the other items slide out of the way while you drag, and the component
    moves the element itself. `onSort` reports `{item, from, to, order, previous}`. `axis: 'x'` sorts
    a row instead of a column.

*   **Indicator** (`nest: true`, or `live: false`): nothing moves until the drop. A marker shows
    where the item would land - before, after, or with `nest` into another item - and `onDrop`
    hands you `{key, targetKey, zone}` to update your data and re-render. The component then
    animates the re-render: every item is matched by its key and glides from where it was to where
    it now is, so a full redraw of a tree still reads as one movement. Return `false` to refuse a
    drop, or a promise to wait for the server first.

*   `accepts(item, target, zone)` vetoes a drop - a node dropped into its own subtree, say. A
    refused "into" falls back to the nearer edge before giving up.

📌 **An order that sticks**

*   `persist: 'tasks'` saves the keys through Domma storage (`sortable:tasks`) after every move
    and restores them when the component is created. Items added since keep their place.
    `forget()` drops the saved order; `sort(keys)` and `restore()` put one on screen.

*   `animate(mutate)` is useful on its own: wrap any change to a keyed list - a filter, a column
    sort, an insert - and it glides instead of jumping.

⌨️ **Keyboard, touch and motion**

*   Alt+Arrow moves the focused item one place, and each move is announced to screen readers.
    Esc cancels a drag, and in live mode everything slides back.

*   On touch a handle drags at once. An item with no handle needs a short press-and-hold
    (`touchDelay`, 220 ms), so a list full of draggable items can still be scrolled with a finger.

*   Pointer events rather than the HTML5 drag-and-drop API, which cannot animate its neighbours,
    draws its own ghost and does not exist on touch screens at all.

*   `prefers-reduced-motion` skips every glide. The ghost, the empty slot and the drop marker are
    themed through `--dm-sortable-*` custom properties with theme tokens as their fallbacks.

🧭 **Where it is already used**

*   The Domma CMS menu editor now uses `E.sortable()` for reordering and nesting menu items.

*   Docs in `docs/Sortable.md`, and a showcase page with a tutorial and four live demos: a list
    that remembers its order, a horizontal row, a tree that re-renders from data, and a list
    dragged by its handles.

### v0.44.9 - Installs Without The Dev Server (2026-09-27)

**Installing domma-js no longer installs a development web server.** `live-server` was listed as an
optional dependency as well as a dev one, so every project that depends on domma-js - every Domma
CMS site among them - pulled it in with about 180 more packages, several of them old and carrying
known vulnerabilities, for a command most of them never run.

📦 **Packaging**

*   `live-server` is now a dev dependency only. The library itself never used it.

*   `npx domma-js serve` still works: it already asks to install `live-server` the first time it is
    needed, and does so on a yes.

### v0.44.8 - Sidebars That Wear The Theme (2026-09-27)

**Every left-hand menu now takes its colours from the active theme.** The site's page, admin and
miniapp sidebars were switched between `.sidebar-light` and `.sidebar-dark`, which paint with
`--dm-white` and `--dm-gray-900` - colours no theme redefines - so every dark theme got the same
generic grey panel and the themes' own `--dm-sidebar-*` tokens went unused.

🧭 **A `theme` sidebar variant**

*   `E.sidebar(sel, {variant: 'theme'})` follows the active theme, light or dark, with no JavaScript
    on a theme change. `'light'` and `'dark'` are unchanged, and `'dark'` stays the default.

*   Every part of the sidebar - header, title, toggle, links, headings, dividers and footer - now
    reads `--dm-sidebar-bg`, `--dm-sidebar-text` and `--dm-sidebar-border`, plus two new optional
    tokens, `--dm-sidebar-text-muted` and `--dm-sidebar-header-bg`. Each falls back to the value it
    used before, so a theme that sets none of them looks as it did.

*   The showcase, CMS, admin, address-lookup and docs sidebars all use it.

🎨 **Themes**

*   The Admin themes' dark sidebar now has light-on-dark hover and active washes, and a muted text
    colour that reads on it, instead of the page's own dark-on-light ones.

*   `sunset-dark` never defined `--dm-selected-bg`, so it inherited the light default: pale blue
    behind light text in selected table rows, dropdown items and sidebar links. It is now a
    terracotta wash.

*   `grayve-dark`'s sidebar active item is a translucent teal rather than the solid selection colour,
    which light text could not be read against.

*   Four of the five sidebar contrast failures the validator carried are gone.

🆕 **What's New**

*   The What's New pill pulsed forever: the changelog stored the version it had shown through
    `S.set()`, which serialises it, and the navbar compared that against a raw `localStorage` read.
    Both now go through `S`, and cutting a release keeps `latestVersion` in `releases.json` current.

### v0.44.7 - domma-reactive 1.1.1 (2026-09-27)

🔁 **domma-reactive 1.1.1**

*   Domma is now built against domma-reactive 1.1.1 - see [its release notes](https://github.com/pinpointzero73/domma-reactive/blob/v1.1.1/CHANGELOG.md).

### v0.44.6 - Corporate Presence and High-Visibility Admin Slate (2026-09-26)

**Domma adds five new themes: the executive Corporate suite and the high-visibility Admin Slate trio.** Corporate brings an authoritative, polished aesthetic for business dashboards, portals, and executive reporting. Admin Slate completes the Admin theme matrix with a balanced mid-tone finish engineered for daylight readability and extended administrative workflows.

🏢 **Corporate theme suite**

*   `corporate-light` pairs an alabaster background (`#f8fafc`) and crisp card surfaces (`#ffffff`) with deep slate typography (`#0f172a`) and executive navy blue accents (`#1e40af`).

*   `corporate-dark` delivers an obsidian sapphire canvas (`#0b0f19`) and elevated dark surfaces (`#151c2c`) with high-contrast text (`#f8fafc`) and cobalt blue highlights (`#2563eb`), with WCAG AA-tuned danger and hover tokens.

*   Both variants meet strict WCAG AAA and AA contrast targets across all core controls, tables, badges, and modals.

🛡️ **Admin Slate mid-tone themes**

*   Expands the Admin theme matrix from 2×3 to a full 3×3 matrix across three finishes: Smooth (pastel), Slate (balanced mid-tone), and Sharp (deep charcoal).

*   Three new variants — `admin-slate-steel`, `admin-slate-indigo`, and `admin-slate-teal` — offer crisp mid-tone container borders and distinctive header contrasts without the glare of pure white or the eye fatigue of heavy dark modes.

*   Generated cleanly via `scripts/generate-admin-themes.js` with comprehensive contrast validation.

🎨 **Showcase and tooling**

*   Total theme count grows from 33 to 38. `M.theme.listBases()` includes `corporate` and `admin-slate`.

*   Theme Roller, Kickstart builder, layout switcher dots, and TypeScript declarations (`ThemeVariant`, `AdminTheme`) fully support all new themes.

*   The interactive theme showcase features a dedicated Corporate card pair and an expanded 3×3 Admin theme matrix builder.

### v0.44.5 - Menus You Can See Your Way Through (2026-09-26)

**Context-menu items now highlight on hover in every theme.** The wash was painted with
`--dm-background-alt`, which is identical to the menu surface in every dark theme and one shade off
white in the light ones, so pointing at an item showed nothing.

🖱️ **Context menu**

*   The hover wash is now mixed from the theme's text colour, the one value every theme guarantees
    contrasts with the surface.

*   An item that opens a submenu keeps its highlight while that submenu is open, so the path through
    a nested menu stays visible. An `accent` tints it the same way it tints the hover.

*   Set `--dm-ctx-hover` to choose the wash yourself.

*   Nothing to change when upgrading.

### v0.44.4 - Built On A Typed Core (2026-09-25)

**No change in behaviour - Domma is now built against domma-reactive 1.1.0.** The reactive engine
under `M.computed`, `M.effect` and `M.applyBindings` is the same code as in 0.44.3: 1.1.0's only
change is that the standalone package now ships TypeScript declarations.

🧩 **domma-reactive 1.1.0**

*   Domma inlines domma-reactive into its own bundle, so the declarations do not come with it - Domma
    itself ships no TypeScript types. If you use `domma-reactive` directly, installing 1.1.0 gives
    you typed `observable`, `computed` and friends, with a read-only computed refusing assignment at
    compile time.

*   Nothing to change when upgrading.

### v0.44.3 - Readers That Hear Every Change (2026-09-24)

**A computed value could stop updating some of the things that read it.** A computed that read another
computed AND the source that one was built from, two or more levels down, refreshed the inner one early
while the change was still propagating. The inner computed then looked unchanged when its own turn
came, so every other reader of it - bindings, effects, other computeds - kept the old value, silently,
until some unrelated change woke it. A chart reading both a filtered list and the raw data behind it is
enough to hit it.

🔁 **domma-reactive 1.0.2**

*   An early refresh that changed the value is now remembered and reported when the flush reaches it,
    so its readers are told. A computed's first evaluation is not counted, so values that recompute
    to the same thing still stop propagating there.

*   `M.computed`, `M.effect` and `M.applyBindings` all sit on this graph, so no code changes are
    needed to pick the fix up.

### v0.44.2 - Submenus That Let Go (2026-09-24)

**A context-menu submenu could stay on screen for good.** Hover an item with a submenu, then move to
another item, and the submenu stayed open under the pointer. Open a second submenu and the first
was left in the document, where not even closing the whole menu could remove it.

🗂️ **Each menu closes its own submenu**

*   A menu at depth *d* keeps its submenu in slot *d*. Hovering one of its items closed submenus
    from *d + 1*, so the one it owned was never included. It now closes from *d*.

*   Opening a submenu did the same before writing slot *d*, overwriting the reference to a
    sibling's submenu. That panel was orphaned: no hover, Escape or `close()` could reach it. It is
    now closed before the slot is reused.

*   A nested submenu still behaves: hovering a plain item in its parent closes only the deeper
    panel, and the parent stays open.

### v0.44.1 - Pills That Look Like Pills (2026-09-23)

**Pillbox pills were never styled.** The stylesheet styled `.dm-pillbox-pill`, `.dm-pillbox-remove`
and `.dm-pillbox-message`; the script emits `.dm-pill`, `.dm-pill-remove` and `.dm-pillbox-empty`, the
names the showcase has always documented. Each pill arrived as bare text beside a grey browser button.

💊 **The rules now match the markup**

*   Pills, their remove button, the empty-state message and the size variants (`.dm-pillbox-small`,
    `.dm-pillbox-large` on the wrapper) are styled under the names the script produces.

*   The focus ring uses `:focus-within`; the `.focused` class it waited for was never set.

*   The options list loses its bullets, a disabled Pillbox looks disabled, and a clearable one keeps
    its last pill clear of the x.

🎨 **The colours follow the theme**

*   `--dm-pill-bg`, `--dm-pill-color`, `--dm-pill-hover-bg`, `--dm-pillbox-bg` and
    `--dm-pillbox-border` are read with their defaults as fallbacks in the rules, not declared on
    `:root`. A theme class sits on `<body>`, so a `:root` variable pointing at `--dm-surface` resolved
    against the root's colours - a dark theme would have had a white box and pale pills.

*   The pill background defaults to `--dm-primary-light`, which every theme defines, instead of a
    fixed grey none of them do. A theme that sets its own pill variables (Grayve does) still wins.

*   The dark-mode block is gone. Its selectors lacked a descendant space and never matched; had they
    matched, they would have drawn text-coloured borders.

### v0.43.0 - The Node You Never Held (2026-09-05)

**`$('#list').append($row)` did not put `$row` in the page.** It put a copy there. Every insertion
method went through one helper that returned `cloneNode(true)` of whatever it was handed, so the
node you built, held a reference to and bound handlers on was never the node the visitor saw. The
markup was right, nothing threw, and the only symptom was that your listeners stopped existing.

🧩 **One helper, five methods**

*   `_getNodes()` backed `append()`, `prepend()`, `after()`, `before()` and `replaceWith()`, and
    `appendTo()` and friends through them. An `HTMLElement` or a `DommaCollection` came back cloned,
    unconditionally, whether there was one target or twenty.

*   `cloneNode` copies attributes and descendants. It does not copy listeners, and it does not copy
    properties. So a handler bound before the insert fired on a detached node nobody could click,
    and `prop('checked', true)` was dropped on the floor while `attr('checked')` survived - the two
    quietly disagreeing depending on which one you happened to use.

*   `$el[0]` kept pointing at the original for the rest of its life, so there was no way to reach
    the element that actually landed in the document except by querying for it again.

*   An existing node is now **moved**, which is what jQuery does and what the call site assumes.

🔁 **Except when a node has to be in two places**

*   `$('.card').append($badge)` has three targets and one badge, and a node cannot be in three
    places. The extras are still clones; the original goes to the **last** target, as in jQuery.

*   Those clones carry no listeners, and cannot: Domma records delegated handlers on the element but
    not direct ones, so there is nothing to re-bind. Inserting into several targets at once still
    wants a delegated handler on a container. This is documented on the helper rather than left to
    be discovered.

*   A markup string is unaffected. It was always parsed fresh for each target, which was always
    right.

🎄 **The celebrations are their own package now**

*   The eight seasonal themes move to [domma-celebrate](https://www.npmjs.com/package/domma-celebrate),
    developed separately and consumed here, so a site with no Domma in it can use them. 14,700 lines
    leave `public/layouts/js/modules/celebrations/`. Nothing in the npm package changes.

*   The build is code-split: the engine is 31 KB and each theme is a chunk fetched only when it is
    in season, rather than all eight arriving in December and in July alike.

*   Every decoration is now individually configurable. Snow but no steam train, pumpkins but no
    witches, half as many trees: `traits: { train: false, tree: 0.5 }`, or `setTrait()` at runtime.
    Each theme publishes what it draws, so a control panel can be built from `getTraits()`.

*   `public/layouts/js/modules/celebrations/` and `templates/celebrations-toggle.html` are gone. If
    you copied the layout preset system by hand, that is the one thing to know.

**How it was found:** the celebrations demo grew per-trait checkboxes, and they ticked and did
nothing. "All on" and "All off" worked, because those are static buttons bound by id and were never
cloned - which is what made it look like a celebrations bug for as long as it did.

**Not caught by anything:** no test failed, and none of the four validators can see this. There are
nine tests now, six of which fail against the previous implementation, and 605 pass overall
including the 85-page showcase harness.

🖱️ **Context menus, and the nesting problem underneath them**

*   `E.contextMenu(selector, options)` binds a right-click menu to a container and, by delegation,
    to everything inside it. `match: 'tr[data-id]'` picks the row and hands it to your items, so one
    binding covers a whole table - including rows rendered after the menu was declared, which a
    per-element binding loses on the next repaint.

*   **Menus nest without overriding each other.** Bind one inside another and the inner one shadows
    its parent for the region it covers; everywhere else the parent still answers. By default the
    parent's items are appended beneath the child's, so an entry menu inside a page menu offers
    both. `inherit: 'prepend'` reverses the order and `inherit: false` stands alone.

*   A menu **declines** rather than swallowing a click it has nothing for: `enabled` false, an
    `exclude` match, a `match` that finds nothing, or `onBeforeOpen` returning false all continue
    the walk outward to the next menu up. Right-click a card and you get the card's menu; right-click
    the gap between cards and the page menu answers instead. Nothing claims it, and the browser's own
    menu opens untouched - as it does on Shift+right-click, which stays the escape hatch back to
    "open in new tab" and spellcheck.

*   The whole component shares **one** document listener and a registry of bound containers, and
    that is the point rather than an optimisation. An instance owning its own listener makes the
    winner depend on which script registered first, so a menu can shadow its own parent purely on
    bundle order - intermittently, and differently in dev and production. Resolution is a walk
    outward from the event target, so DOM depth decides and load order cannot. Two of the 37 tests
    assert the same nesting with the outer menu registered first and then registered last.

*   Nothing calls `stopPropagation()`. A menu that swallowed the event would silence every other
    `contextmenu` listener on the page - analytics, editors, the host application - which is the same
    bug arriving from the other direction.

*   Keyboard access is on by default, because right-click has no keyboard equivalent and a menu that
    answers only the mouse cannot be reached without one: `Shift`+`F10` and the `Menu` key open it
    against the focused element, then arrows, `Home`/`End`, typeahead, `Enter` and `Esc`. Submenus
    nest to any depth. On touch a long press opens the same menu.

*   `contextMenu.registry(el)` returns the resolution chain for an element, innermost first - the
    tool for a cascade that is not behaving.

*   **Colour, surface and motion are configurable.** `accent` (a preset key or any CSS colour),
    `surface`, `radius`, `shadow`, `opacity` and `density`, plus `transition`
    (`scale`/`fade`/`slide`/`none`), `easing` and `animationDuration`. Every one is a custom
    property with the theme token as its fallback, so a menu given no styling follows the active
    theme and only what you pass is overridden - no per-instance rules are generated, and a `render`
    panel gets the properties too.

*   Two of those carry a deliberate restriction. **The accent tints the border and the hover wash,
    never the label**, because a named colour cannot be guaranteed readable against whatever surface
    the menu lands on - the same 1.02:1 trap `--dm-danger` fell into above. And `opacity` mixes the
    *background* with transparent rather than fading the element, which would fade the text along
    with the panel and take the contrast down with it.

*   **A region can refuse to be taken over.** Depth deciding is wrong for a component that owns its
    region - a data grid with its own filter panel, an editor, a canvas - because any application
    menu bound inside it wins by being deeper. `exclusive: true` inverts the rule for that one menu:
    once it encloses the click and accepts it, nothing bound deeper is offered the gesture, and the
    menu it pre-empts never runs its `onBeforeOpen`. It is not a veto - an exclusive menu that
    declines steps aside completely. Declaring it on the menu being protected is the point: a guard
    on every menu that might collide protects nothing the first time a registration path forgets one.

*   **Found while building it:** `color: var(--dm-danger)` on `--dm-surface` is **1.02:1** on
    admin-smooth-steel, so "Delete" in red would have been invisible on every mid-tone theme.
    `validate:contrast` caught it before it shipped. Destructive items now carry a `color-mix` wash
    and keep readable label text. The showcase page also arrived with two dead classes copied from
    the dropdown page, which `validate:classes` refused; they were replaced rather than baselined.

### v0.42.0 - The Menu That Closed On The Way To Itself (2026-08-22)

**Every menu in Domma is separated from the thing that opens it.** The dropdown renders on
`document.body`, so `offset` px of page always sits between the two. The navbar's panel hangs 4px
below its toggle. That gap is the bug: leaving the trigger looks exactly like leaving for good, so
both components guessed, and both guessed wrong most of the time.

🖱️ **A gap you can only cross by accident**

*   The dropdown bridged it with a 12px transparent CSS strip above the menu. Straight down, it
    worked. Diagonally, with an `offset` above 12px, or with the menu placed above or beside its
    trigger, the pointer went round the strip and the menu shut. Whether it survived came down to
    how fast you moved - fast enough and the pointer jumped the gap between two events.

*   The pointer is now tested against three regions: the trigger, the menu, and the corridor spanning
    the gap. That is geometry rather than guesswork, so it holds for any `offset`, any angle of
    approach, and a menu that has been flipped to the other side. The pseudo-element bridge is
    deleted - while open it also blocked whatever was underneath it.

*   The navbar had the same bug one level up, in Domma CMS, which reimplemented hover-to-open with
    `mouseleave` removing `.open` on the instant. The navbar's own `appearOnHover` already held a
    grace period. That period is now an option, `hoverCloseDelay`, defaulting to 250ms.

🔒 **A click that meant nothing**

*   A navbar toggle did a plain `classList.toggle('open')`, which the next mousemove reconciled
    straight back when `appearOnHover` was on - so clicking a menu to keep it open did nothing you
    could see. A click now **pins** the dropdown: hover reconciliation and the leave timer both
    respect it. A second click, or a click anywhere outside, releases it.

*   A toggle also left its siblings open, so two navbar menus could sit on screen at once.

🧹 **Four more, found alongside**

*   The dropdown trigger called `stopPropagation()`, which killed every *other* dropdown's
    outside-click handler. Opening a second menu left the first one hanging open. Opening one now
    closes the rest.

*   `close()` nulled `_menu` but left the node live and clickable for the whole fade, so re-opening
    inside that window stacked a second node on top with its own listeners. The node is reclaimed
    now, and a closing menu leaves hit-testing at once.

*   `position: 'left-start'` and `'right-start'` silently fell through to bottom - the showcase's own
    *Left* and *Right* buttons were wrong. All eight side/alignment combinations work, and a menu
    that would open off screen flips or clamps.

*   A hover dropdown had no click path, so it could not be opened on a touch device at all.

⚠️ **One default moved**

*   `Navbar.collapseAt` was 768 while `elements.css` switches the bar to its desktop layout at 993.
    Between the two the JS believed it was on desktop while the stylesheet was already showing the
    mobile drawer: hover fired inside the drawer, and menus were positioned as if free-floating. The
    default is now 993. Pass `collapseAt` explicitly if you have restyled the breakpoint.

**Also:** `Esc` closes a dropdown, the trigger carries `aria-haspopup` and a tracked `aria-expanded`,
and per-item click listeners are no longer re-registered on every render and never released. The
showcase documented `closeOnClick`, `closeOnOutside` and `offset: 4` - none of which exist. New
options: `hoverOpenDelay`, `hoverCloseDelay`, `closeOnEscape`, `closeOthers`, `flip`.

**Not fixed:** none of this failed a test, because there were no dropdown tests. There are ten now,
plus three for the navbar; eight of the ten fail against the old implementation.

### v0.41.0 - The Brand That Was Never There (2026-08-22)

**A navbar with `variant: dark` rendered its brand at 1.00 contrast on every dark theme.** Same
colour as the bar it sat on. Not dim, not low-contrast - absent. CSS only; no API changes.

🎨 **One mistake, four rules**

*   `.navbar-dark` painted the bar from `--dm-background` and its text from `--dm-text-inverse`. In a
    dark theme both resolve to the theme's darkest slate, so the two are the same colour.
    `.navbar-light` failed the mirror way in light themes: a white bar with white text.

*   `--dm-text-inverse` means *text that contrasts against `--dm-text`*, so in a dark theme it is
    dark. It reads like the right name at the call site and is the wrong one, which is why the same
    mistake is in three more places.

*   `.card-primary .card-body` took `--dm-primary-text` - the foreground for text drawn **on** a
    primary fill. The header and footer set that fill. The body does not; it sits on the card
    surface. 1.19 on every dark theme.

*   `.navbar-link.active` took `--dm-primary` as its text colour. Primary is a mid-tone in the
    silver, charcoal and lemon families, so against the navbar surface it measured as low as **1.72**.

*   The `.navbar-dark .navbar-dropdown-*` overrides replaced the panel text with a fixed grey and the
    hover with `--dm-text-inverse` over 30% white - **2.56** and **1.00** in every light theme. They
    only ever re-stated the `--dm-surface` background the base rules already set, so they are deleted
    rather than rewritten. The divider among them was painted `--dm-surface`, the panel's own colour,
    and had been invisible since the day it was written.

🧭 **The variants are now relative to the theme, not absolute**

*   Every theme already ships the pair meant for this: `--dm-navbar-bg` and `--dm-navbar-text`. The
    variants become tint modifiers on that surface - `dark` sits a shade below the theme's navbar,
    `light` a shade above. They stay visually distinct, they follow the theme, and neither can
    collide with its own foreground.

*   Measured with computed styles in headless Chrome across 26 themes and three variants: navbar and
    card worst case **1.00 to 5.00**, dropdown worst case **1.00 to 9.57**. Everything clears the 4.5
    AA threshold.

⚠️ **Two visible changes to live sites**

*   The active link loses its pill background. A `--dm-primary` tint shifts the bar *toward* the text
    in themes where primary is light, costing about two points of contrast on the tightest
    combination - a dark theme with `.navbar-light`. The affordance is now the primary underline plus
    the weight, which means the active state can never read worse than the brand beside it.

*   Dropdown panels under a `.navbar-dark` bar follow the theme now instead of being fixed grey on a
    surface that was already correct.

**Not fixed:** `validate:theme` caught none of this. It looks for a fixed background inheriting
themed text, and cannot see two *themed* tokens that happen to resolve to the same value. The
validator that would have caught all four does not exist yet.

### v0.40.0 - Two Levels Up (2026-08-21)

**The inlined binding engine moves from 0.5.1 to 1.0.0, and brings two context names with it.** No new
Domma API of its own; nothing that already worked has changed.

🧭 **`$parents` and `$parentContext` - reaching past the immediate parent**

*   `$parent` is one step out, and until now it was the only step there was. From inside a list inside
    a list, **two levels up could not be reached at all**: a bare name is the item, `$parent` is the
    group, and the root was simply unreachable. `$parents` is the whole ancestor chain, nearest first,
    so `$parents[0]` is `$parent` and `$parents[1]` reads a grandparent with no `$data` in sight.

    It is built only if a template asks for it, by walking the chain on first read and caching the
    result. A keyed list mints a context per item per render whether or not anything mentions the
    name, so a list that never uses it pays nothing for it.

*   `$parentContext` is the enclosing **context** rather than its data - the one name here that is a
    context. It exists because ancestor data cannot answer *which row of the outer list am I in?*:
    position lives on the context, not on the item, so no amount of `$parents` reaches it.
    `$parentContext.$index` answers it, and nothing could before.

    `$parent` stays data and not a context. Making it one would mean writing `$parent.$data.name`
    everywhere, which is why it is data in the first place.

⚠️ **A list inside a list is `{{#each}}`, not a second `data-each`**

*   This was always true and never said anything. `data-each` is the `applyBindings` spelling and the
    compiler discovers lists from `{{#each}}` only - and a list's item template **is** compiled markup.
    So a `data-each` nested inside one was left exactly as written: its body rendered **once**, as
    ordinary markup, with every binding in it resolving against the **outer** item.

    It looks close enough to working to survive review, which is how it survived. Activation now warns
    once, quotes the expression back and names the form to write instead. `{{#each}}` nests to any
    depth, both new context names included.

*   Also arriving with the pin: a binding write to a **frozen** target now warns and skips instead of
    throwing. It was reachable long before either of these names existed - `data-model` against a
    frozen view model has always landed there - and a binding that throws takes the page down with it,
    which is the one thing this layer promises never to do.

📌 **Known limitation - `$parentContext.$index` does not survive a reorder**

*   Appending to the outer list is fine, and so is anything that leaves existing positions alone.
    **Moving** an outer row is not: a sort, a reverse or a prepend relocates the DOM correctly and
    leaves every inner item reading the position its group used to be in. The gate that decides
    whether an inner item needs a new context compares the parent context by its `$data` and `$root`,
    and a move changes neither, so nothing tells the inner items anything happened.

    Ancestor **data** is correct throughout - `$parent` and `$parents[n]` are unaffected. It is only
    the enclosing **position**, and only after a move. It is documented next to the feature, in the
    troubleshooting table and beside the showcase demo rather than left to be discovered, and the
    demo appends rather than reorders for exactly that reason.

📦 **Internal**

*   [domma-reactive](https://www.npmjs.com/package/domma-reactive) moves from 0.5.1 to **1.0.0** - the
    same code as 0.8.0 with a promise attached: thirty-three exported names are the public API, the
    binding spellings are settled, and a breaking change needs a major version. 961 tests there, up
    from 793, and 20 KB gzipped with no dependencies.

*   Components and slots (0.7.0 and 0.8.0) are **not** part of this. Domma has its own web-component
    factory and never imports `registerComponent`, so that half of the package is tree-shaken out of
    the bundle rather than bundled and dormant - it is not reachable through `M`, and this release
    does not pretend otherwise.

*   579 tests here, up from 577: the two new context names are pinned at the Domma seam, because a
    capability that arrives with a pin is exactly the kind that can leave with one.

### v0.39.2 - Carousels With Words In (2026-08-21)

**A carousel whose slides are text rather than pictures did not appear at all.** One CSS rule; no API
changes.

🎠 **Text-only slides have height again**

*   `.carousel-slide-content` was unconditionally `position: absolute` - it is the caption overlay for a
    slide's background image, pinned to the bottom with a dark gradient over it. That works when the
    slide carries an `<img>`. When it does not, the caption was the slide's ONLY child, so nothing was
    left in flow: the slide computed to 0px tall, the track and the carousel with it, and the component
    rendered as a gap between the paragraphs either side of it. Arrows, indicators and slide
    transitions were all present and working the whole time, on an element with no height.

    Slide content now sits in flow by default and inherits its colour, and the overlay is stated as the
    enhancement for `.carousel-slide:has(> img)` rather than the default. A browser without `:has()`
    puts an image slide's caption under the picture instead of over it - degraded, not invisible.

*   In-flow slide content is padded clear of the arrows and indicator dots, which are positioned over
    the slide and would otherwise sit on top of the words.

### v0.39.1 - Options You Can Actually Tap (2026-08-21)

**Forma's option groups get a real appearance, and the chooser stops squeezing itself onto phones.**
Two visual fixes and one spacing fix; no API changes.

🎨 **Radio and checkbox groups are styled**

*   `type: 'radio'` and `type: 'checkbox-group'` rendered bare browser controls: the inputs carried no
    class at all, and there was no CSS anywhere for `.domma-radio-group` or `.domma-checkbox-group`.
    Every other control in Forma is themed, so an option group was the one place a form fell back to
    whatever the browser felt like drawing.

    The inputs now use `.form-check-input` - the same custom control `.form-check` has always had -
    and each option is a selectable tile: the whole label is the hit area rather than a 16px box, the
    checked state tints from `--dm-primary`, and the group lays itself out with
    `repeat(auto-fit, minmax(12rem, 1fr))` so short options sit side by side and wrap when they run
    out of room. One column below 480px.

📱 **The card chooser steps down on narrow screens**

*   `.picker-options` used `repeat(var(--picker-cols, 3), 1fr)` at every width, so a three-across card
    grid stayed three-across on a 360px phone and each card was too narrow to read. The chooser now
    also sets `--picker-cols-md` and `--picker-cols-sm` when it builds, both capped at the configured
    count, and steps down at 720px and 460px. A chooser configured with one or two columns is never
    widened.

*   Dialog footers give the confirm button room to breathe: `E.confirm`'s two buttons sat a hairline
    apart, which is how a "discard" gets clicked by someone aiming at "save".

### v0.39.0 - Six Ways In (2026-08-09)

**Six new binding attributes and two new reactive powers**, all of them things you previously had to
write yourself. Nothing that already worked has changed.

✨ **New bindings**

*   **`data-options`** fills a `<select>` from a collection, with `data-options-text`,
    `data-options-value` and `data-options-caption`. A `data-each` over `<option>` produces the same
    markup - what it does not produce is the **selection**, and that is the whole difficulty:
    rebuilding a select's options resets it, and the selection lives on the select rather than on any
    option, so a keyed list has nothing to preserve it with.

    The three companions are expressions against the item rather than property names, so a label can be
    computed. Option values need not be strings: when the resolved value is an object or a number, the
    real value is kept alongside the option and `data-model` reads back **that**, not
    `"[object Object]"`. And a value the model asked for while no option carried it is remembered and
    applied by the rebuild that brings it - so attribute order does not matter, and neither does a
    collection that arrives from an `H.get()` long afterwards.

*   **`data-focus`** is two-way between a value and focus. Setting it moves the caret into the field;
    the user tabbing in sets it `true`; blurring sets it `false`. Both directions earn their place -
    the first is how a model puts focus in the field it has just revealed without reaching for a DOM
    node, the second is how it knows where the user is without a listener. Unlike `data-model`, an
    expression it cannot write through is not fatal: focus still follows the value, and only the
    write-back warns.

*   **`data-bind-style-<property>`** and **`data-bind-style`** set one CSS property or a whole object of
    them. Two spellings because a binding expression has no object literal and will not grow one -
    parsing `{…}` safely is most of the way to the `eval` that Domma's CSP story depends on avoiding.
    Ownership follows the `class` rule: only the properties this binding set last time are removed, so
    a static `style=` attribute survives. A falsy value removes the property; `0` is kept, because
    `opacity: 0` is a real value.

*   **Virtual bindings** - `<!-- dm if: x -->` … `<!-- /dm -->`, plus `each` and `text`. A binding
    attribute needs an element to sit on, and sometimes there is none to spare: a run of `<li>`s, three
    `<td>`s in a row. Wrapping them in a `<div>` to carry the attribute changes the layout, and inside
    a table it is not even valid HTML a browser will keep. They nest, and a block held out of the
    document keeps its nodes together, so a nested block that changes while its parent is closed still
    lands correctly when the parent reopens.

✨ **New in the reactive core**

*   **`M.observable(x).extend({...})`** layers behaviour onto an observable after it exists:
    `rateLimit` (both methods - quiet-time and fixed-rate), `throttle` as the older name for it, and
    `notify: 'always'`. `M.registerExtender()` opens the same registry to you, exactly as
    `M.registerBinding()` does for bindings.

    **The write is never delayed, only the announcement.** Worth stating plainly, because the obvious
    implementation of a throttle defers the write - and then every read between the write and the
    notification gives you a value that is already out of date. A rate-limited observable always reads
    back what was last written to it.

*   **`M.computed({read, write})`** - a computed you can write through, which is what lets
    `data-model="fahrenheit.value"` bind a derived value. Assigning to one with no `write` now warns and
    names it, rather than storing into the read cache where the next recompute would silently drop it.

*   **`M.observableArray()`** gains `indexOf()` (tracked, unlike `peek().indexOf()`), `replace()`, and
    `destroy()` / `destroyAll()`, which **mark** an item rather than removing it - for servers that
    delete on a flag in the payload, where the array must still carry the item at submit time while no
    longer showing it. Every render path skips a marked one.

📋 **Documented**

*   [Bindings](Bindings.md) gains sections for `data-options`, `data-focus`, style and virtual
    bindings; [Reactivity](Reactivity.md) gains Extenders and Writable computeds; [API](API.md) tracks
    both. The upstream package ships a [tutorial](https://github.com/pinpointzero73/domma-reactive/blob/main/Tutorial.md)
    building a contacts page step by step, whose every listing is under test.

🔧 **Internal**

*   [domma-reactive](https://www.npmjs.com/package/domma-reactive) moves to 0.5.1 - 793 tests there, up
    from 679. All six bindings above arrive with the pin, since the handler registry populates itself at
    import; what needed Domma code was the other two, which were reachable in the package and not
    through `M`. 577 tests here, up from 571.

### v0.38.0 - One Adapter (2026-08-06)

**No new API.** This is the seam between Domma and the binding engine, made single - plus a limitation
found by measuring rather than assuming, and now written down.

🔧 **Internal**

*   **One binding adapter, shared.** The engine resolves every expression against *one* object and
    writes back through that same object. Getting either half wrong fails **silently**, in two ways: a
    read-only snapshot swallows every `data-model` write (the control looks right, because what you see
    while typing is your own keystrokes), and an object carrying no functions resolves no `data-on-*`
    handler while every other binding on the element works.

    Both shipped, and were fixed in v0.37.0 - but the fix then existed **twice**, in
    `component-factory.js` and again in `models.js`, in two slightly different shapes. It is now once,
    in `src/binding-source.js`, with the failure modes documented where the code is rather than in two
    comment blocks that drift apart.

    The callers differ only in what can route a write: `M.applyBindings` passes a model's `tracked()`
    view, which reaches the model itself; a component passes a snapshot, which cannot, so it supplies
    an `onWrite` to tell the model.

    Mutation-tested rather than assumed - skip `onWrite`, let the fallback win over the primary, or
    drop the write to the primary, and a different existing test fails for each.

📋 **Documented**

*   **Writing to a nested path does not notify the model.** `data-model="profile.city"`, where
    `profile` is a Model field holding an object, reads correctly and the write lands - but it mutates
    that object in place, so the field's observable never fires. The model is not told, and no other
    binding on that path updates.

    Found while measuring whether `M.bind()`'s `parse` option could be retired. It cannot: `parse` is
    currently the only way to write a nested path and have the model notice, because it clones the
    field and returns a genuinely new value. Bind a top-level field where you can; where you cannot,
    `parse` is the documented idiom.

    Pinned by a test, so that fixing the behaviour fails it and forces the documentation to move with
    it. A real fix means `tracked()` returning a deep proxy, which has performance implications and is
    a separate decision.

*   `domma-reactive` moves to **0.4.2** - every published artefact now carries a version banner
    (`/*! domma-reactive v0.4.2 | MIT | … */`), kept through minification, so a bundle is no longer
    anonymous and a stale `dist/` cannot be published as a fresh one. The package also gained a
    CHANGELOG.

*   571 tests, up from 570.

### v0.37.0 - The Binding Layer, Reachable (2026-08-06)

**`domma.min.js` has inlined the whole binding engine since v0.34.0, and almost none of it was
reachable.** Domma imported ten names from `domma-reactive` and re-exported nearly none, so the
only route to a binding was a template inside `Domma.component()`. There was no way to bind
server-rendered markup and no way to register a custom binding. The evidence: across all 86
showcase pages there were **zero** live uses of `data-bind-*`, `data-model`, `data-each` or
`data-if` outside a component - because outside a component there was no way to use them.

✨ **New**

*   **`M.applyBindings(data, root, options)`** activates every binding attribute under a root on
    markup that already exists - server-rendered, hand-written, whatever - in place, with no
    build step and no second source of truth for the markup.

    ```html
    <div id="app">
        <h1 data-bind-text="title">Rendered by the server</h1>
        <input data-model="query">
        <p data-if="query">Searching…</p>
        <ul data-each="rows key=id"><li data-bind-text="name">row</li></ul>
        <button data-on-click="clear">Clear</button>
    </div>
    ```

    ```javascript
    const handle = M.applyBindings(model, '#app', {
        methods: { clear() { model.set('query', ''); } }
    });

    handle.dispose();   // on anything that outlives its markup
    ```

    Pass a **Model** and it is converted to `model.tracked()` - the read-tracked, write-through
    view - so a `data-model` write lands in the model with validation, change notification and
    persistence intact, rather than in a snapshot. A Model holds data and not behaviour, so
    handlers arrive as `options.methods` and are layered behind the data; a data field of the
    same name wins, exactly as in a component. The root accepts a selector, an element or a
    Domma collection.

*   **`M.registerBinding(name, handler)`** adds a binding kind, usable as `data-<name>` in both
    entry points. It is not a side door: all eight built-ins are registered through this same
    function, so anything a built-in can do, a custom binding can do.

*   **`M.registerHelper(name, fn)`** adds a function an expression may call. Expressions cannot
    call methods on your data - `{{total.get()}}` will not parse, deliberately - so a helper is
    the supported way to shape a value in markup: `data-bind-text="upper(name)"`.

    Both come with `unregisterBinding` / `unregisterHelper`.

*   **[docs/Bindings.md](./Bindings.md)** - the reference for both entry points, the attribute
    list, the expression grammar, the context keys (`$data`, `$index`, `$parent`, `$root`,
    `$length`) and the full handler contract. Live demos on the
    [bindings showcase](../public/showcase/models/bindings.html), which now binds real in-page
    markup alongside its components.

**Deliberately not exposed:** `compile()` and `renderTemplate()`, because Domma already has
`_.render` and the two **diverge** - publishing both would be a trap - plus the raw expression
API, the context builders and the graph internals. This is the two entry points, not the engine.

🐛 **Bug Fixes**

*   **`data-on-*` never resolved inside a component template.** `_mergeData()` returned
    `{...data, ...props, ...computed}` and methods live on the component context, so every event
    binding in every component logged *"did not resolve to a function"* and did nothing - while
    every other binding on the same element worked perfectly.

*   **`data-model` was one-way in a component.** Write-back assigns to `context.$data[key]`, and
    `$data` was a fresh plain snapshot, so the write hit a throwaway object. It looked correct
    because what you see while typing is your own keystrokes: the model never changed and
    nothing else bound to that field moved.

    Both were in the **adapter** between Domma and the engine, not in `domma-reactive`. Reads
    worked throughout, which is exactly why they survived. The engine expects one object to
    resolve expressions against **that can also be written to**; a read-only snapshot satisfies
    half that contract and fails the other half in silence.

*   **`applyBindings` warned about mustache it was about to substitute.** A `{{name}}` inside a
    `data-each` body drew *"does not interpolate `{{ }}`"* - but a list's contents are a
    *template*, lifted out and cloned per item, and the one place in already-rendered DOM where
    mustache does work. The advice told authors to replace working markup. Fixed in
    `domma-reactive` **0.4.1**; a regression test asserts it renders *and* stays quiet, so a
    downgrade of the pin fails a test.

*   **`validate-classes` read binding expressions as class names.** It matched `class="…"`
    anywhere in a tag, so `data-bind-class="isActive && 'on'"` was reported as dead CSS. It now
    requires a word boundary before the attribute.

🔧 **Internal**

*   **The showcase conventions sweep: 186 → 0.** The showcase teaches by example, and it was
    teaching vanilla JavaScript - 186 call sites across 43 pages used `document.querySelector`,
    `addEventListener`, `new Date()`, `fetch()` and `localStorage` on pages whose purpose is to
    demonstrate `$`, `.on()`, `D()`, `H` and `S`.

    Three of the five are **not** straight swaps, which is why this was done by hand: `S.set()`
    namespaces its keys, `H.get()` resolves to parsed JSON rather than a `Response`, and `D()`
    returns a wrapper rather than a `Date`.

*   **`npm run validate:conventions`** keeps it there - a ratchet like the other two, failing
    when a file gets worse or a new offender appears. `--list` prints every site, which is what
    makes a sweep a work list rather than a number. The baseline is empty.

    `$(window)` is deliberately **not** flagged: it is an empty collection, so `$(window).on(…)`
    silently attaches nothing, and a mechanical sweep would have disabled every window listener
    on the site without a word. The reason is recorded in the validator rather than left for
    someone to rediscover.

*   Every rewrite that touched behaviour was verified by dispatching a real event in jsdom. The
    harness proves a page renders and logs nothing; it cannot prove a handler still fires.

*   570 tests, up from 542. The `applyBindings` merge proxy is mutation-tested: swallow the
    write, let methods win over data, or skip `tracked()`, and a test fails for each.

### v0.36.0 - Thirteen Broken Pages (2026-08-05)

**A browser-level test harness for the showcase, and the thirteen broken pages it found on its
first run.** There was no such coverage before: the unit suite exercises `src/` modules in
isolation and cannot see a page that renders wrong, so the failure mode was invisible - no
error, no failing test, just a page that was broken for every visitor.

✨ **New**

*   **`$('#el')[0]` works.** `DommaCollection` exposed `.elements` and `.get(i)` but no numeric
    index properties, so the most-typed thing in jQuery returned `undefined` - silently, until
    something dereferenced it. The DOM showcase documents `$('.items')[0] // Same as get(0)`,
    and **65 call sites** across the repository use the form.

    ```javascript
    $('#el')[0]                 // the element - same as .get(0)
    $('.row')[1]                // second match
    Array.from($('.row'))       // array-like: length + indices
    ```

    Still not iterable: there is no `Symbol.iterator`, so spread and `for...of` do not work.
    jQuery 3 added one; doing the same here is a separate decision.

*   **Four new icons** - `alert-triangle`, `sidebar`, `window` and `gem` - all of which were
    already being used by showcase pages and silently rendering nothing. 520 icons in total.

🐛 **Bug Fixes**

*   **`Domma.init()` has never existed**, and calling it threw. On the CSS-utilities showcase it
    sat at the top of the page's only script, so everything below it died - that page's
    reference table, its main content, rendered *nothing*. Four separate documents instructed
    you to call it: the SPA scaffold's `CLAUDE.md`, the scaffold's memory file, the global JS
    conventions, and an unexecuted plan. All corrected.

    Domma self-initialises when the bundle loads - it registers its web components, manages the
    anti-FOUC cloak and defines the aliases. The only startup call a page needs is
    `Domma.icons.scan()`, plus `Domma.setup({...})` if you want declarative component or theme
    configuration.

*   **Pillbox was handed a `<select>` and a `<div>`** on the pillbox and themes showcases. It
    transforms an `<input>`; both logged a console error and rendered nothing.

*   **The timeline showcase called its own deprecated alias six times**, on a page headed
    "Component Deprecated". Its demos now use `progression({mode: 'timeline'})`, and the code
    samples and API table moved with them so nothing on the page disagrees with what runs. The
    deprecation notice stays - documenting that `timeline()` still works is the page's job.

*   **Sidebar push mode** targeted its default `.main-content`, which the sidebar showcase does
    not have, warning four times. Each demo's content element now has its own id and each
    sidebar points at it - which demonstrates `contentSelector` properly into the bargain.

*   **`theme: 'light'` is not a theme name.** The theme-roller showcase passed it to both
    `theme.init()` and `themeRoller`'s `baseTheme`, warning twice and silently falling back.
    Themes are `family-variant`; it now uses `charcoal-light`.

🔧 **Internal**

*   **`src/showcase-pages.test.js`** loads every page under `public/showcase/` into a fresh jsdom
    window against the built bundle, runs its scripts in document order, and asserts the page
    rendered and logged nothing.

    | Command | Behaviour |
    |---|---|
    | `npm test` | included, adds roughly 20 seconds |
    | `npm run validate:showcase` | ratchet against the baseline |
    | `npm run validate:showcase:strict` | every finding, baseline ignored |
    | `npm run validate:showcase:baseline` | accept the current state |

    External *classic* scripts are rewritten inline in place, which preserves the browser's
    execution order - bundle first, page code after. `type="module"` scripts are not executed,
    because jsdom cannot; every skip is recorded rather than hidden, and a page consisting only
    of module script is caught by the "rendered something" assertion rather than passing
    vacuously.

    **The baseline is empty.** All 85 pages pass in strict mode, so any finding is a failure.

*   It was built as the prerequisite for the showcase conventions sweep - 191 Domma-convention
    violations across 54 pages. Rewriting that many call sites without a harness is precisely
    how a green suite and a broken site coexist.

*   542 tests, up from 536.

### v0.35.0 - A List's Rows Can Act on the List (2026-08-05)

**One new Domma API: `M.computed().value`.** Everything else arrives through the pinned
`domma-reactive` dependency, which Rollup still inlines - `domma.min.js` remains a single
self-contained file and consumers install nothing extra.

✨ **New**

*   **`M.computed()` is readable as `.value`**, the same read as `get()`.

    ```javascript
    const total = M.computed(() => order.get('price') * order.get('qty'));

    total.value;   // 30 - identical to total.get()
    ```

    `M.observable()` has always been read through `.value`; `M.computed()` was a facade with only
    `get()`, so the two halves of the same idea disagreed about how you read them. It also made a
    computed unreadable from a template expression, where a method cannot be called - `{{total.get()}}`
    does not parse and never will, because a call inside a render is a side effect.

*   **`M.observableArray().remove()` takes a value or a test.**

    ```javascript
    rows.remove(row);              // that exact object, as before
    rows.remove(r => r.id > 2);    // everything the test accepts
    ```

    A function used to be compared against each item by identity, never matched, and removed nothing
    without a word - the failure mode you cannot see. The test is called with `(item, index)`. The one
    case this gives up is an array of bare functions removing one of its own members by passing it;
    `peek()` plus `splice()` still covers that.

🐛 **Bug Fixes** (`domma-reactive` 0.4.0)

*   **`&&` no longer breaks a binding inside a keyed block.** A keyed block's body is captured by
    serialising DOM back to HTML, which escapes every `&` it writes - so
    `data-bind-class="done && 'struck'"`, the documented idiom, came back out as `&amp;&amp;` and
    failed to parse. Attribute values are now entity-decoded where they are read as expressions, in a
    single pass so `&amp;lt;` cannot double-decode. Ordinary attributes are untouched, because there
    the entities are markup.

*   **`data-on-*` may call a method on your data.** Inside a list `$data` is the item, and a bare name
    resolves against `$data` only, so `$parent.remove($data)` was the sole way for a row to reach the
    list that owns it - and it did not parse.

    The restriction is not lifted, it is **scoped**: only the event binding may do this, and the
    evaluator still refuses to perform a method call, so `{{ }}`, `data-if` and `data-bind-*` remain
    reads with no side effects. `this` follows JavaScript - a call keeps its receiver, a reference
    does not. The method name is read through the same guard as any other property, so
    `$data.constructor()` is refused exactly as `{{ $data.constructor }}` is.

    **Note for component authors:** a component's `methods` are attached to the component context, not
    to the data returned by `data()`, so a component template has nothing for `$parent.method()` to
    resolve to. Reaching them from a template is part of the Tier 4 binding work and is not in this
    release.

🔧 **Internal**

*   `domma-reactive` moves from 0.3.0 to **0.4.0** - keyed list reconciliation, instance lifecycle and
    `applyBindings()`, plus the four fixes above. 676 tests, every new guarantee mutation-tested. Its
    README is rewritten around a complete worked application, with every runnable example executed
    against the built bundle.

*   Domma's own suite grows to **448 passing**, pinning `.value` as both a real read and a real
    dependency.

### v0.34.0 - CSP-Safe Expressions & a Binding Registry (2026-08-05)

**No Domma API changes.** Everything below arrives through the pinned `domma-reactive` dependency,
which Rollup still inlines - `domma.min.js` remains a single self-contained file and consumers install
nothing extra.

✨ **New in the reactive core** (`domma-reactive` 0.3.0)

*   **A CSP-safe expression evaluator.** Tokeniser → Pratt parser → AST → tree-walking evaluator, with
    a helper registry. It supports property paths, indexing, comparison, logical operators, ternaries,
    arithmetic, string concatenation, literals, and calls to registered helpers only.

    **There is no `eval` and no `Function` constructor anywhere in the source or in any built bundle.**
    That matters: Knockout evaluates bindings with the `Function` constructor, which fails outright
    under `script-src 'self'` without `unsafe-eval`. Domma's expressions work under a strict CSP.

    Refused by design: arbitrary and member calls (`x.foo()`), assignment, `new`, and property access
    through `__proto__`, `constructor` or `prototype` - in every form, including a computed key whose
    value is only `'__proto__'` at runtime. A malformed expression warns and yields `undefined`; it
    never throws mid-render.

*   **A binding registry with `registerBinding()`**, plus four behaviour bindings on Domma-native
    attributes:

    | Binding | Purpose |
    |---|---|
    | `data-on-*` | Events. Your arguments first, the event last, `this` is the data; returning `false` calls `preventDefault()` |
    | `data-bind-*` | Property or attribute. `class` is additive and remembers only what it applied, so static classes survive |
    | `data-model` | Two-way. Requires a settable path; refuses the prototype keys in every form |
    | `data-if` | Conditional. **Removes** the element rather than hiding it |

    The four existing mustache kinds - text, attribute, block and raw - are now registered through the
    same public `registerBinding()` the extension API uses, so a custom binding is not a second-class
    citizen.

    There is deliberately **no `data-bind-html`**: assigning `innerHTML` from data is an XSS hole, and
    `{{{triple-stache}}}` already provides a visible, greppable opt-out.

*   **The package now stands alone for templates.** `compile()` previously threw
    `renderFn is not a function` unless you supplied a template engine. It now defaults to a renderer
    built on the evaluator, so `npm install domma-reactive` gives you working `{{ }}` out of the box.
    Domma continues to pass its own renderer and behaves identically.

🐛 **Bug Fixes**

*   **Seven rules painted with variables that are defined nowhere** - `--dm-bg-secondary`, `--dm-bg`,
    `--dm-purple-50` and `--dm-purple-900`. An undefined variable makes the whole declaration invalid,
    so those backgrounds were simply absent. Repointed at `--dm-surface-secondary`,
    `--dm-background` and `--dm-info-bg`.

🔧 **Internal**

*   **Two repository validators**, wired as `npm run validate`:

    | Command | Catches |
    |---|---|
    | `validate:classes` | CSS classes used in HTML that resolve to no rule |
    | `validate:theme` | Rules painting a fixed background while inheriting a themed text colour |

    Both exist because their failure modes are **invisible** - no error, no failing test, just markup
    that renders wrong. `.form-control`, `.col-md-*` and `.table-responsive` all shipped while defined
    nowhere; eighteen rules set a background from a variable no theme redefines, which is why the
    showcase method chips were illegible in dark mode.

    Both are ratchets against a recorded baseline, so they fail on new violations rather than on the
    known backlog. `--update-baseline` accepts the current state; `--strict` reports everything.

---

### v0.33.1 - Millisecond Waits (2026-08-05)

🐛 **Bug Fixes**

*   **A `'300ms'` wait ran for five minutes.** `parseWait()` in the scribe effect tested
    `endsWith('s')` before `endsWith('ms')` - and because `'ms'` also ends with `'s'`, the millisecond
    branch was unreachable. Every millisecond-suffixed wait was multiplied by 1000, so a sequence like

    ```javascript
    Domma.effects.scribe('.headline', {
        actions: [{render: 'Hello'}, {wait: '300ms'}, {render: ' world'}]
    });
    ```

    appeared to stop after the first render. Seconds (`'2s'`) and raw numbers were unaffected, which is
    why it went unnoticed - the workaround was to pass milliseconds as a number.

    This was reported in the v0.25.2 notes as "fix queued for a future patch release" and has been
    present ever since.

🔧 **Internal**

*   `parseWait` was closure-local inside `scribe()` and therefore impossible to test. It is now a
    module-scope export, matching how `resolvePalette` is already handled in that file, and is pinned
    by tests that fail if the branch ordering is restored. It is not exposed on `Domma.effects` - the
    public surface is unchanged.

*   A non-finite number now returns `0` rather than letting `NaN` reach a timer.

---

### v0.33.0 - Working Scaffolds & a Real Reactivity Showcase (2026-08-05)

🐛 **Bug Fixes**

*   **Every scaffolded project rendered unstyled.** The kickstart templates were written in Bootstrap
    class names while Domma ships Tailwind-style utilities, so **143 class usages across 14 files
    resolved to nothing**. `d-flex`, `justify-content-center`, `align-items-center`, `flex-column`,
    `me-*`/`ms-*`, `lead`, `display-*`, `h3`-`h6`, `btn-outline-primary`, `form-control`, `col-lg-*`
    and Tailwind's `lg:grid-cols-*` are all mapped to their Domma equivalents. Anyone who ran
    `npx domma init` got a project that looked broken on first load.

*   **Two scaffolded components were dead, not merely unstyled.** The contact FAQ and docs pages used
    Bootstrap's `data-bs-toggle="collapse"` markup - and Bootstrap JS is never loaded - while
    `contact.js` and `docs.js` already called `Domma.elements.accordion()` and `.tabs()` against markup
    they could not recognise. Both work now.

✨ **New**

*   **`.list-none` and `.no-underline`** - standard utilities in the vocabulary Domma has adopted, and
    genuinely absent from it until now.

*   **Try-it panes in the showcase.** Editable code with live output, on any showcase page:

    ```html
    <div class="try-it" data-try-it="One value, no schema">
        <textarea class="try-it-editor" rows="6">
            const count = M.observable(0);
            log('doubled:', M.computed(() => count.value * 2).get());
        </textarea>
    </div>
    ```

    Panes auto-run on load so a reader sees a result before touching anything, catch errors rather
    than throwing, and render output as text so a snippet cannot inject markup.

📖 **Documentation**

*   **The Reactivity showcase is a showcase now, not a reference.** It had six sections, every one
    named after a mechanism and opening by explaining that mechanism - with no statement of the
    problem it solves, no benefit, no guidance on when *not* to use it, and no mention of
    `M.observable`, `M.observableArray` or `domma-reactive` at all.

    Now twelve sections, each named for an outcome, demonstration before explanation, opening with the
    code you stop writing. A new **"When not to reach for it"** section shows the mutation trap and the
    `Date`-field trap running live rather than describing them. Prose grew from 506 to 4,118 words;
    all 26 existing interactive demos are preserved.

🔧 **Internal**

*   **The template compiler now lives in `domma-reactive` (0.2.0).** The extraction spec's M1 called
    for moving the graph *and* the Tier 3 compiler; only the graph moved, so M1 shipped half-done. The
    compiler takes its mustache renderer as a parameter, so the package gains the anchor and binding
    machinery without gaining a template engine - which is the seam the expression evaluator plugs into
    next. Domma still inlines the package at build time; consumers install nothing extra.

---

### v0.32.0 - Observables, Badges & Readable Buttons (2026-08-04)

✨ **New**

*   **`M.observable()` and `M.observableArray()`.** The reactive primitives beneath Models are now
    reachable from Domma. Use `M.create()` when you want a schema, validation and persistence; use an
    observable when you want one tracked value and nothing else.

    ```javascript
    const price = M.observable(10);
    const qty   = M.observable(3);
    const total = M.computed(() => price.value * qty.value);

    M.effect(() => console.log('total', total.get()));
    qty.value = 4;   // effect re-runs on the next microtask
    ```

    `M.observableArray()` is the array form; its in-place mutators (`push`, `pop`, `shift`, `unshift`,
    `splice`, `sort`, `reverse`, `fill`, `copyWithin`, plus `remove` and `removeAll`) notify
    unconditionally, because an in-place mutation leaves the array deep-equal to any copy of it and the
    equality gate cannot see it. Both are the same functions published standalone as `domma-reactive`.

    Note their `equals` option defaults to **`domma-reactive`'s** `isEqual`, not Domma's `utils.isEqual`.
    The two differ for `NaN`, `Date`, class instances, `Map`/`Set`/`RegExp` and typed arrays. To get
    Domma's semantics, pass it wrapped: `{equals: (a, b) => _.isEqual(a, b)}` - passing `_.isEqual`
    bare loses its receiver and throws.

🐛 **Bug Fixes**

*   **`onUpdated()` never fired for components whose templates contain no `{{ }}` bindings.** Such a
    component rendered once and then stopped updating: the model changed and persisted correctly, but
    the DOM was never told, and nothing was thrown. This affected the todo, notes, contacts and markdown
    examples, which render their lists imperatively from `onUpdated`. Introduced by the fine-grained
    binding work in v0.30.0 and present in v0.30.0 and v0.30.1.

    The cause was that `_wireBindings()` creates one effect per compiled binding and `onUpdated` only
    fired from within those effects, so zero bindings meant zero effects. Components now also carry a
    watcher effect that tracks the whole model. **Writes made from `onUpdated` must converge** - set a
    value that will compare equal on the next pass. A value that differs every time (`Date.now()`, a
    counter) re-triggers the watcher indefinitely, and because it is a microtask chain it locks the page
    rather than throwing.

*   **Outline buttons could render unreadably.** `.btn-outline` used `background-color: transparent`
    with a `color-mix()` blend leaning 55% toward `--dm-text`, so its contrast depended on whatever sat
    behind it and the label could land on top of its own background. It now uses explicit
    `var(--dm-surface)` and `var(--dm-text)`, both of which every theme redefines. `.btn` also gained a
    base `color`, so a variant whose own colour declaration fails to resolve inherits something readable.

*   **Eighteen showcase rules set a background that never changed with the theme.** Chips such as
    `.models-method-item`, `.tables-method-item` and `.utils-method-item` used `var(--dm-gray-100)` -
    a variable no theme overrides - with no `color` at all, so their labels became unreadable under the
    dark variant. All now use themed variables with an explicit colour.

*   **`.table-responsive` was used in 14 places and defined nowhere**, so wide tables overflowed instead
    of scrolling. Added to `elements.css`.

*   **Reactivity showcase** used `.form-control`, which is not a Domma class - the correct classes are
    `.form-input` and `.form-select`, so nine inputs rendered as unstyled native controls. It also used
    `.col-md-*`, which does not exist, and omitted `grid.css` entirely.

🔧 **Internal**

*   New tests pin contracts that previously had none: that a component without an `onUpdated` hook does
    not pay for a watcher, that the hook fires after the flush that ran the binding effects, that it
    coalesces to once per flush, and that it stops after disconnect.

⚠️ **Known Issues**

*   **`onUpdated` does not fire for fields absent from `data()`**, nor at all for a component that
    declares no `data()`. Observables are created lazily, so a field that did not exist when the watcher
    collected its dependencies is not tracked, and stays untracked until some declared field changes.
    Declare every field in `data()`. Closing this properly needs a structural dependency inside `Model`.

*   **Date-valued model fields do not fire change notifications**, because `utils.isEqual` compares any
    two `Date` instances as equal. Long-standing behaviour, preserved deliberately, now pinned by a test.

---

### v0.31.0 - Reactive Core Extracted (2026-08-04)

**This is an internal restructuring. There is no API change.** Every public method behaves exactly as
it did in v0.30.1 - `M.create()`, `get`/`set`, validation, persistence, `onChange`, `onFieldChange`,
`reset`, `destroy`, `toJSON`, `validate`, `model.tracked()`, `M.computed()`, `M.effect()`,
`M.untracked()` and `M.flush()` are all untouched. Nothing to migrate.

📦 **Reactivity is now a separate package**

*   Domma's dependency-tracking core has been extracted into
    [`domma-reactive`](https://www.npmjs.com/package/domma-reactive), published separately so it can
    be used on its own. It provides `observable()`, `observableArray()`, `computed()`, `effect()`,
    `untracked()` and `flushSync()`, with no dependency on Domma.

*   **You do not need to install it.** Domma takes it as an exact-pinned build-time dependency and
    Rollup inlines it, so `domma.min.js` remains a single self-contained file. The CDN story is
    unchanged and consumers install nothing extra.

🔧 **Internal**

*   `Model` no longer stores fields in a plain object with a shared `DepMap`. Each field is now
    backed by its own observable. Domma's `utils.isEqual` is passed explicitly as the change gate, so
    change-detection semantics are byte-identical to v0.30.1 - including its existing treatment of
    Date fields (see Known Issues).

*   `src/reactive.js` has been deleted; its behaviour now lives in the package. `models.js` and
    `component-factory.js` source their reactivity from `domma-reactive`.

*   Test coverage grew from 435 to 436 tests while the reactive suite moved out to the package. The
    additions pin contracts that previously had none: that a no-op write does not fire `onChange`,
    that `toJSON()` and `validate()` do not register dependencies, that the `tracked()` view can be
    spread, that destroying a model detaches its dependents, and that `onChange` stays synchronous
    and per-field across a batch `set()`.

*   New `src/examples.test.js` loads the built bundle into jsdom and verifies all five example apps
    render without console errors, and that the calculator still computes.

⚠️ **Known Issues**

*   **Components whose templates contain no `{{ }}` bindings never fire `onUpdated()`.** Such a
    component renders once and then stops updating: the model changes and persists correctly, but the
    DOM is never told, and no error is raised. This affects the todo, notes, contacts and markdown
    examples, which render their lists imperatively from `onUpdated`.

    This is **not** new in v0.31.0 - it was introduced by the fine-grained binding work in v0.30.0 and
    is present in v0.30.0 and v0.30.1. It is recorded here because it was found while verifying this
    release. The cause is that `_wireBindings()` creates one effect per compiled binding and
    `onUpdated` only fires from within those effects, so zero bindings means zero effects. A fix is
    planned for the next release.

*   **Date-valued fields do not fire change notifications.** `utils.isEqual` compares any two `Date`
    instances as equal, because neither has own enumerable keys. This is long-standing v0.30.1
    behaviour, preserved deliberately here so the extraction changed nothing observable; it is now
    pinned by a test so that fixing it is a conscious decision rather than an accident.

---

### v0.30.1 - Wrapper Regression & Card Callbacks (2026-08-04)

🐛 **Bug Fixes**

*   **Modals, cards and badges rendered invisible after v0.30.0.** The element-identity fix in v0.30.0 copied the author element's full class list onto the Web Component that replaces it - including the legacy base class (`.modal`, `.card`, `.badge`). Those `elements.css` rules describe the hand-written, JS-free version of each component and are driven by class toggles the Web Component never performs: `.modal` sets `opacity: 0; pointer-events: none`, undone only by `.modal.active`, while `<domma-modal>` shows itself via `:host([visible])`. Because outer-document CSS overrides `:host` styling, an opened modal was fully invisible and unclickable - while `isOpen()` cheerfully reported `true`. The base class is no longer copied; `id`, `data-*` attributes and author classes still transfer as intended. **If you are on v0.30.0, upgrade.**

*   **Card option callbacks received a useless value.** `onCollapse`, `onExpand` and `onClick` were handed `e.detail`, which is never what the caller wants: the component emits through the base class's `_emit()` with a default detail of `{}`, so callbacks received an empty object - and for native events such as `click`, `detail` is the click *count*, so they received the number `1`. The intended `|| webComponent` fallback never fired, because `{}` and `1` are both truthy. Callbacks now receive the card instance, so `onCollapse: (card) => card.expand()` behaves as documented.

🧪 **Testing**

*   **The suite now loads DOMPurify.** Domma's sanitiser escapes the *entire* string when DOMPurify is absent, so `.html()` and every other sanitised write silently degraded under test - meaning the suite asserted the fallback rather than what Domma actually ships (every documented Domma page loads DOMPurify). Added as a `devDependency`; it does not enter the published bundle.
*   **New `wrapper-identity.test.js` asserts computed style, not just API state.** The v0.30.0 regression slipped through precisely because the existing check asserted `isOpen()`. These tests load the built `elements.css` and assert the component is genuinely visible. Verified to fail against the buggy build.
*   Card tests now assert the Web Component contract (host attributes, shadow-root chrome) rather than the pre-migration light-DOM classes, and HTTP error tests cover the two previously-untested fallback branches. Full suite: 435 passing, 0 failing.

---

### v0.30.0 - Dependency Tracking (2026-08-04)

✨ **Enhancements**

*   **Reactive dependency tracking (`M.computed`, `M.effect`).** Derivations now discover which fields they actually read, so a write re-runs exactly the work that depends on it. `M.computed(fn)` is lazily evaluated and cached until a tracked dependency changes; `M.effect(fn)` runs immediately to collect its dependencies then again whenever any of them move, returning a stop function. Dependencies are re-collected on every run, so a derivation stops listening to the branch it no longer takes. Also adds `M.untracked(fn)` for reads that should not subscribe, `M.flush()` to settle pending work synchronously, and `model.tracked()` - a read-tracked, write-through view of a model whose writes still validate, notify and persist. Updates are batched: a burst of `set()` calls in one tick produces a single re-run on the next microtask. See [Reactivity.md](./Reactivity.md).

*   **Components re-render surgically instead of wholesale.** Component templates now compile to fine-grained bindings - text, attribute, block (`{{#if}}`/`{{#each}}`/`{{#with}}`) and raw (`{{{...}}}`) - each with its own dependencies and its own reactive effect. Flipping a `{{#if}}` re-renders only that block, so focus, scroll position and uncommitted user input elsewhere in the component survive a structural change. Computed properties are memoised, so one shared by several readers is evaluated once per flush rather than once per reader, and the previous strategy of re-evaluating *every* computed and deep-comparing all of them on *every* change is gone. Bindings inside `{{#each}}`/`{{#with}}` are deliberately refreshed by their enclosing block rather than bound independently, because those bodies evaluate against a different data object.

*   **`$.getComponent(selector)`.** `$.setup()` kept component instances in a private map with no public accessor, so page code had no supported way to call a configured component's methods. `$.getComponent('#my-modal').open()` now works; calling it with no argument returns a Map of every configured instance.

*   **`model.onChange(field, callback)`.** The field-scoped overload is now real (see Bug Fixes).

🐛 **Bug Fixes**

*   **Model → component sync was silently dead in Autocomplete, Pillbox and Editor.** `Model.onChange` passes a **single object** - `{field, newValue, oldValue, model}` - but four call sites destructured it positionally as `(field, newVal)`, so the guard compared an object against a string and never matched. Changing the model simply did not update the component. All four now use `onFieldChange`, which is the API designed for this and removes the field-name comparison entirely. Pillbox additionally now only binds once its structure exists - `_init()` bails on a non-input element, and a subscription firing into a half-built Pillbox threw.

*   **`model.onChange('field', callback)` threw on the next `set()`.** The two-argument form is documented and used by the contacts example, but was never implemented: it added the *string* to the callback set and discarded the function, so the callback never fired and the next change threw `cb is not a function`. It is now a genuine overload, and passing a non-callable subscriber throws immediately instead of failing later at notify time.

*   **Badge, Card and Modal lost their element identity on initialisation.** These wrappers replace the author's element with a custom element via `replaceWith()`, but did not carry over its `id`, classes or `data-*` attributes. `#my-modal` therefore stopped existing the moment it was initialised, breaking every subsequent selector lookup - including the config engine's own event bindings and `$.update()` / `$.reset()`. Attributes are now preserved, without clobbering anything the options already configured.

*   **Config showcase did not honour the active theme.** `showcase/config/all-components.html` styled its demo panels with fixed palette values (`--dm-gray-100`, `--dm-gray-800`, `background: white`) which do not change between light and dark variants, leaving the panels light on dark themes. Now uses `--dm-surface-raised`, `--dm-surface-overlay`, `--dm-text` and `--dm-border`.

*   **Web Component test coverage was impossible.** `tests/setup-vitest.js` constructed its own JSDOM instance alongside the one Vitest already provides, leaving two `customElements` registries and two `HTMLElement` constructors - so custom elements could never upgrade under test. Fixing this repaired 7 pre-existing Modal, Card and backToTop failures; the element-identity fix above cleared a further 8.

📚 **Documentation**

*   New [Reactivity guide](./Reactivity.md), a Reactivity section in [API.md](./API.md) and [DommaDocumentation.md](./DommaDocumentation.md), a walkthrough in the SPA QuickStart, and an interactive [Reactivity showcase](../public/showcase/models/reactivity.html).
*   The config showcase guide previously taught `$('#sel').data('component')`, which never worked - it now documents `$.getComponent()`.

⚠️ **Upgrade Notes**

*   No API removals or signature changes. `onChange`, `onFieldChange`, `M.bind()`, validation and persistence all behave exactly as before - only tracked computations are batched onto the microtask.
*   **Badge, Card and Modal now keep their `id` and classes after initialisation.** This is the intended behaviour, but if any CSS or script relied on those attributes disappearing, it will now match where it previously did not.
*   Computeds and effects must be **synchronous** - dependency collection stops at the first `await` - and must **return new values rather than mutating existing ones**, since propagation is gated on deep equality.

---

### v0.29.2 - Tooltip Double-Wrap Fix (2026-06-30)

🐛 **Bug Fixes**

*   **Tooltips no longer disappear when two layers wire the same element.** `createTooltipWrapper` (the `E.tooltip` / `Domma.elements.tooltip` factory) physically wraps each target in a `<domma-tooltip>` element, but was **not idempotent** - calling it twice on the same element nested a second `<domma-tooltip>`, which breaks the tooltip. This regressed admin action-button tooltips after 0.29.1: `Table.render()` now re-wires tooltips on every re-render (so they survive pagination), but the admin views ALSO wire the same buttons after `T.create`, so every button got double-wrapped and showed nothing. `createTooltipWrapper` is now idempotent - it refreshes an existing wrapper instead of nesting a new one - and it **falls back to the element's `data-tooltip` / `title` for content** when no explicit `content` is given (the `<domma-tooltip>` component reads only its `content` attribute, so framework/`forms.js` tooltips wired by `data-tooltip` alone were rendering empty). Verified before/after: a double-wired action button drops from 2 nested `<domma-tooltip>` wrappers to 1, with correct content.

---

### v0.29.1 - Table Re-render Icon & Tooltip Fix (2026-06-30)

🐛 **Bug Fixes**

*   **`Table` icons & tooltips now survive re-renders:** `TableInstance.render()` rebuilds the entire table subtree (`innerHTML`) on every state change - search, sort, pagination, page-size, filter and column toggle all route through it. Consumer cell markup produced by `col.render()` (`data-icon` spans and `data-tooltip` triggers) was only processed after the *initial* render, so action-button icons and tooltip popovers vanished the moment a user paginated, searched or sorted. `render()` now re-scans icons and re-wires tooltips on the rebuilt subtree via a new `_reinitRenderedContent()` step (mirrors `Form._initTooltips`), so table content stays live across every re-render. The icon half completes the long-dormant `_restoreIconsBeforeRebuild()` path, which converted rendered SVGs back to `data-icon` spans but never re-scanned them.

---

### v0.19.7 - Card Accent Variant (2026-03-17)

✨ **Enhancements**

*   **`.card-accent` CSS Classes:** The left-border accent pattern is now a set of five first-class card variant classes instead of an inline style workaround:
    *   `.card-accent` - primary colour left border (`--dm-primary`)
    *   `.card-accent-success` - success green (`--dm-success`)
    *   `.card-accent-danger` - danger red (`--dm-danger`)
    *   `.card-accent-warning` - warning amber (`--dm-warning`)
    *   `.card-accent-info` - info sky (`--dm-info`)
*   **`--dm-card-accent` Theme Variable:** Added to all 26 theme files as a primary-colour alias, enabling per-theme accent customisation and supporting the JS `color: 'accent'` API option.
*   **Showcase:** Dedicated *Card Accent* section added to the Elements showcase; inline `border-left` style on the elements index replaced with the new class.

🧹 **Repo Hygiene**

*   Removed stale backups: `src/css/domma.css.original`, `public/showcase/css/domma.css.original`.
*   Removed stale TODO file: `public/showcase/elements/CSS_CUSTOMISATION_SECTIONS_TODO.md`.
*   Removed empty directories: `public/showcase/js/`, `public/showcase/examples/`.
*   Added `.superpowers/`, `firebase-debug.log`, and `release.json` to `.gitignore`.
*   Fixed `src/CLAUDE.md` file reference: `quick-roller.js` → `page-roller.js`.

---

### v0.19.0 - Unicorn & Dreamy Themes + Codebase Cleanup (2026-03-04)

✨ **New Themes**

*   **Unicorn Light** (`unicorn-light`) - Amethyst purple primary (`#9b59b6`), hot pink secondary (`#e91e90`), white surfaces with faint lavender tint, dark aubergine text (`#2d1b3d`), light purple borders (`#e1bee7`).
*   **Unicorn Dark** (`unicorn-dark`) - Deep purple-black backgrounds (`#1a0e24` / `#241432`), lighter purple primary (`#ce93d8`) and lighter pink secondary (`#f48fb1`) for dark-mode contrast, muted purple borders (`#4a2660`).
*   **Dreamy Light** (`dreamy-light`) - Warm brown primary (`#8d6e63`), dusty rose-brown secondary (`#a1887f`), warm cream surfaces (`#fffdf9` / `#f5f0eb`), dark chocolate text (`#3e2723`), light biscuit borders (`#d7ccc8`).
*   **Dreamy Dark** (`dreamy-dark`) - Dark espresso backgrounds (`#1c1410` / `#2a1f1a`), lighter taupe primary (`#bcaaa4`) for contrast, warm off-white text (`#efebe9`), dark brown borders (`#4e342e`).

🚀 **Enhancements**

*   **Theme Registration (all 6 surfaces):** Both themes registered in `AVAILABLE_THEMES` and `listBases()` in `src/theme.js`; added to `scripts/build-css.js` so they compile into `domma-themes.css`; added `<optgroup>` blocks to the Theme Roller dropdown; added gradient swatch CSS rules and dot buttons to `public/layouts/js/layout.js` (variant count 16 → 20); added to the Kickstart Builder theme selector.

🧹 **Housekeeping**

*   Removed 3 source backup files (`dom.js.backup-*`, `elements.js.backup-xss-*`), 3 celebration theme `.bak` files (superseded), `debug-wizard.html`, `firebase-debug.log`, `coverage/` directory, and `.playwright-mcp/` screenshot cache.

---

### v0.15.0 - Effects Motion Preference Fix (2026-02-14)

🐛 **Bug Fixes**

*   **Effects Motion Preference Override:** Fixed critical issue where `reveal()` and `ripple()` effects were being disabled by CSS media queries even when JavaScript explicitly set `respectMotionPreference: false`. Effects now properly respect the JavaScript override setting.
    *   Added `data-force-animation` attribute to elements when motion preference should be ignored
    *   Updated CSS `@media (prefers-reduced-motion: reduce)` queries to exclude elements with `data-force-animation` using `:not()` selector
    *   Fixed ripple effect to apply attribute to dynamically created ripple elements
    *   Ensures showcase demo pages work correctly regardless of user's system motion preferences

*   **Showcase Effects Pages:** Cleaned up effects showcase pages by removing references to obsolete `overrideMotionPreference` variable
    *   Updated breathe.html, shake.html, and counter.html to use `respectMotionPreference: false` consistently
    *   Fixed 14 remaining references across 3 showcase files

### v0.13.4 - Enhanced Celebrations & Particle Fixes (2026-02-08)

✨ **Features & Enhancements**

*   **Global Celebrations System:**
    *   **Resolved 'Invalid particle values' errors:** Fixed initialization issues across Halloween, Guy Fawkes, Christmas, St. Patrick's, St. George's, St. David's, and St. Andrew's themes by ensuring proper `vx`, `vy`, `static`, `x`, and `y` initializations for all particles.
    *   **Christmas Snow Rendering:** Corrected Christmas snow rendering to appear as distinct snowflakes instead of amorphous blobs.
    *   **Witch's Broomstick Orientation:** Fixed the witch's broomstick orientation in the Halloween theme.
    *   **Halloween Batman Logo:** Implemented a dynamic Batman logo appearing periodically on the moon in the Halloween theme.
    *   **Halloween Fork-Lighting:** Introduced a procedural fork-lighting effect for the Halloween theme.
    *   **Guy Fawkes Fork-Lighting:** Extended the procedural fork-lighting effect to the Guy Fawkes theme.
    *   **Guy Fawkes Catherine Wheel:** Visually overhauled the Catherine Wheel in the Guy Fawkes theme for a more realistic and dynamic effect, including detailed structure, dynamic spark emission, and pulsing glows.

### ✨ Features

*   **New Timeline Component**: Introducing a versatile, data-driven timeline component with multiple layouts (vertical, horizontal, centered), animations, and theming options.
*   **Privacy & Consent Module**: Added a new consent banner that ensures analytics tracking is performed only after obtaining user consent, enhancing user privacy.
*   **Glow CSS Utilities**: Added a new set of `glow-*` CSS utility classes to apply eye-catching text-shadow effects, including hover variants.
*   **New `help-circle` Icon**: A new `help-circle` icon has been added to the UI icon set.

### 🚀 Enhancements

*   **Analytics Update**: The analytics script now respects user privacy by checking for consent before tracking page views.
*   **Theme Improvements**: The `charcoal-light` theme has been updated with darker text for better contrast and improved primary button colors on hover/active states.
*   **Navigation**: Added a "Privacy Policy" link to the main navigation and footer.
*   **CDN Links**: The download page has been updated to use jsDelivr CDN links for artifact downloads.
