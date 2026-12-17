---
title: Dialog
description: "Promise-based modal interactions for alerts, confirmations, and user input collection"
layout: with-sidebar
status: published
sortOrder: 50
---

[hero title="Dialog" tagline="Promise-based modal interactions for alerts, confirmations, and user input collection" align="center"][/hero]

## Dialog builder

Choose a prompt, confirmation or notice. To test a retry, enable **Fail first save**. Open **Generated JavaScript** to copy the settings.

[showcase-demo id="showcase/elements/dialog/builder" title="Build a dialog" /]

## Choosing a dialog

Use `E.alert` to acknowledge a message, `E.confirm` for a yes or no decision, and `E.prompt` to collect a single value. All three return promises. The same methods are available through `Domma.elements` and `E.dialog`.

### Basic Usage

```
// Alert
await Domma.elements.alert('Operation successful!');

// Confirm
const confirmed = await Domma.elements.confirm('Delete this item?');

// Prompt
const name = await Domma.elements.prompt('Enter your name:');
```

## Quick Start

### Simple Alert

[showcase-demo id="showcase/elements/dialog/simple-alert" title="Simple Alert" /]

```
$('#btn').on('click', async () => {
    await Domma.elements.alert('This is an alert message!');
    console.log('Alert closed');
});
```

## Protect a destructive action

Require the exact phrase before enabling the action. The user must activate Delete deliberately. Cancelling returns `false`.

[showcase-demo id="showcase/elements/dialog/tutorial" title="Typed confirmation" /]

```javascript
const confirmed = await E.confirm('Remove the sample item?', {
    title: 'Delete item',
    confirmPhrase: 'DELETE',
    danger: true,
    confirmText: 'Delete'
});
```

## Validate and save

Return a message from `validate` to keep a prompt open. A successful check runs `beforeConfirm`. While either promise is pending, the dialog disables the action buttons and ignores dismissal. Give network operations a timeout. Returning false or throwing shows the configured error text. Returning true or nothing accepts the answer.

```javascript
const name = await E.prompt('Choose a project name.', {
    inputLabel: 'Project name',
    inputRequired: true,
    validate: value => value.trim().length >= 3 || 'Use at least three characters.',
    busyText: 'Saving…',
    errorText: 'Could not save. Try again.',
    beforeConfirm: async value => {
        await saveProjectName(value.trim());
    }
});
```

## Examples

### Alert Dialog

[showcase-demo id="showcase/elements/dialog/alert-dialog" title="Alert Dialog" /]

### Confirm Dialog

[showcase-demo id="showcase/elements/dialog/confirm-dialog" title="Confirm Dialog" /]

### Prompt Dialog (Text)

[showcase-demo id="showcase/elements/dialog/prompt-dialog-text" title="Prompt Dialog (Text)" /]

### Prompt Dialog (Email)

[showcase-demo id="showcase/elements/dialog/prompt-dialog-email" title="Prompt Dialog (Email)" /]

### Custom Button Text

[showcase-demo id="showcase/elements/dialog/custom-button-text" title="Custom Button Text" /]

## Keyboard and focus

Tab cycles through the open dialog. Escape cancels by default. Enter on a focused button activates it. A dangerous confirmation starts on Cancel, and a phrase confirmation starts in its input. When two dialogs overlap, only the top dialog handles the keys. Focus returns to the opener when the dialog closes.

## API Reference

### Static Methods

[showcase-demo id="showcase/elements/dialog/static-methods" title="Static Methods" /]

### Options

[table striped="true"]
| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | String | `''` | Dialog title |
| `confirmText` | String | `'OK'` | Confirm button text |
| `cancelText` | String | `'Cancel'` | Cancel button text |
| `inputPlaceholder` | String | `''` | Prompt input placeholder |
| `inputValue` | String | `''` | Prompt input default value |
| `inputType` | String | `'text'` | Input type (text, email, etc.) |
| `inputLabel` | String | Empty | Visible prompt label |
| `inputRequired` | Boolean | False | Check for a non-blank value and a valid input type |
| `validate` | Function | None | Check the prompt value before accepting |
| `beforeConfirm` | Function | None | Receive the value, true for a confirmation or undefined for a notice |
| `busyText` | String | Working… | Label while awaiting a callback |
| `errorText` | String | Please try again. | Fallback message after a failed callback |
| `confirmPhrase` | String | Empty | Exact text required for confirmation |
| `danger` | Boolean | False | Use the danger button and guard against accidental Enter |
| `size` | String | small | small, medium, large or xl |
| `backdrop` | Boolean | True | Dim the page behind the dialog |
| `backdropClose` | Boolean | False | Allow a click outside to cancel |
| `trapFocus` | Boolean | True | Keep Tab inside |
| `returnFocus` | Boolean | True | Restore previous focus |
| `animation` | Boolean | `true` | Enable animations |
| `keyboard` | Boolean | `true` | Enable keyboard shortcuts |
[/table]

## Config Engine

Dialogs are typically called programmatically, but you can attach them to buttons:

```
$.setup({
    '#delete-btn': {
        events: {
            click: async (e, $el) => {
                const confirmed = await Domma.elements.confirm(
                    'Delete this item?',
                    { danger: true, confirmText: 'Delete', cancelText: 'Cancel' }
                );
                if (confirmed) {
                    // Perform deletion
                }
            }
        }
    }
});
```

## CSS Customisation

Override these CSS variables to customise Dialog appearance and match your design system.

[table striped="true"]
| Variable | Default | Controls |
| --- | --- | --- |
| `--dm-surface` | `var(--dm-white)` | Dialog background |
| `--dm-radius-lg` | `0.5rem` | Dialog corner radius |
| `--dm-border` | `var(--dm-slate-300)` | Dialog border |
| `--dm-primary` | `var(--dm-blue-600)` | Confirm button colour |
[/table]

### Example Override

```css
:root {
    /* Same as Modal overrides */
    --dm-surface: #1e293b;
    --dm-text: #f1f5f9;
}
```

[Full CSS Customisation Cheat-Sheet →](/showcase/elements/css-customisation)

## Related Elements

[showcase-demo id="showcase/elements/dialog/related-elements" title="Related Elements" /]
