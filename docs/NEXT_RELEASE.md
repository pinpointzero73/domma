# Standard Theme Picker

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

🔁 **domma-reactive 1.3.3**

*   Domma is now built against domma-reactive 1.3.3 - see [its release notes](https://github.com/pinpointzero73/domma-reactive/blob/v1.3.3/CHANGELOG.md).

<!-- website -->

<p>New <code>E.themePicker()</code>: the standard appearance picker with palette previews, Light/Dark/All filters, optional Follow system and saved choices.</p>
