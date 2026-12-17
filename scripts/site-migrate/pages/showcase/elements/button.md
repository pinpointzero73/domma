---
title: Buttons
description: "Build and try Domma buttons, copy HTML and JavaScript, and combine actions with card menus."
layout: with-sidebar
status: published
sortOrder: 49
---

[hero title="Buttons" tagline="Try a style, test an action and copy the code." align="center"][/hero]

## Button builder

Choose a colour, style and size. Try the button before copying the example. The theme selector affects the preview only. Floating buttons stay inside the preview here and sit at the edge of the viewport in an application.

[showcase-demo id="showcase/elements/button/builder" title="Build a button" /]

## CSS buttons

A native button works with just the stylesheets. Use type="button" inside forms unless the button should submit the form. Give icon-only buttons a meaningful accessible name.

```html
<button type="button" class="btn btn-primary">Save</button>
<button type="button" class="btn btn-danger btn-outline">Remove</button>
<button type="button" class="btn btn-success btn-soft btn-pill">Approve</button>
<button type="button" class="btn btn-ghost btn-icon" aria-label="Download">
    <span data-icon="download" aria-hidden="true"></span>
</button>
```

[table striped="true"]
| Property | Classes |
| --- | --- |
| Colour | `btn-primary`, `btn-secondary`, `btn-success`, `btn-warning`, `btn-danger`, `btn-info` |
| Style | `btn-solid` (default), `btn-outline`, `btn-soft`, `btn-ghost`, `btn-link`, `btn-raised` |
| Size | `btn-xs`, `btn-sm`, `btn-md` (default), `btn-lg`, `btn-xl` |
| Layout | `btn-pill`, `btn-icon`, `btn-block`, `btn-floating` |
[/table]

## Actions and feedback

Pass a function to `action` to handle the click and prevent normal form submission. A promise shows the loading state until it resolves or rejects. Return the actual operation so the button can track it. Use `onError` to show details when an operation fails.

```js
const save = Domma.elements.button('#save', {
    variant: 'primary',
    icon: 'save',
    loadingText: 'Saving…',
    successText: 'Saved',
    action: () => saveDocument(),
    onError: error => Domma.elements.toast(error.message)
});
```

### Button options

- `variant`, `appearance` and `size` take the colour, style and size without the `btn-` prefix.
- `icon` takes a Domma icon name. Set `iconPosition` to `start` or `end`. Set `badge` to text or a count.
- `toggle: true` maintains `aria-pressed`. Set `pressed` for the initial value and use `onChange(pressed)` to react.
- `confirm` is the label for a second click. Escape, losing focus or waiting five seconds cancels the prompt.
- `preventDoubleClick` defaults to true for actions. A 350 ms guard catches rapid repeats. A running promise keeps the control disabled.
- `loadingText`, `successText`, `errorText` and `feedbackMs` control feedback. The default reset delay is 1800 ms. Use zero for manual reset.

### Button methods

[table striped="true"]
| Method | Effect |
| --- | --- |
| `loading(text)` | Disable activation and show a spinner. Text is optional. |
| `progress(percent)` | Show a percentage from 0 to 100. Call success when finished. |
| `success(text)` / `error(text)` | Display temporary feedback with optional text. |
| `countdown(seconds, label)` | Disable until the countdown expires. The label is optional. |
| `toggle(pressed)` | Set or invert the pressed state. |
| `badge(value)` | Update the badge or pass null to remove it. |
| `reset()` | Restore the previous content and disabled state. This does not cancel the underlying request. |
| `destroy()` | Remove listeners, timers, menu and generated decorations. |
[/table]

## Split actions and toolbars

Use a split button for a frequent action with related alternatives. Export selects CSV in this example. The arrow opens a card with PDF and JSON. This demo reports the choice without downloading a file.

[showcase-demo id="showcase/elements/button/toolbar" title="Choose a view and export format" /]

Pass `menu` an array of actions with `text`, `value`, optional `icon` and `description`. Give the arrow a `menuLabel`. The main button calls `action` and the card calls `onSelect(value)`. Press Down on the arrow to focus the first action and Escape to dismiss the card.

Use `btn-toolbar` for wrapping controls and `btn-group-segmented` for related choices. See [Button Group](/showcase/elements/button-group) for named values, multiple selection and keyboard controls.
