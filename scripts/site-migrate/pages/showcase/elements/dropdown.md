---
title: Dropdown
description: "Display contextual menus and option lists with smart positioning and keyboard navigation"
layout: with-sidebar
status: published
sortOrder: 50
---

[hero title="Dropdown" tagline="Display contextual menus and option lists with smart positioning and keyboard navigation" align="center"][/hero]

## Dropdown builder

Choose a position and try filtering across categories. Turn on multiple selection to compare checked choices with a single action. The builder includes the JavaScript for your settings.

[showcase-demo id="showcase/elements/dropdown/builder" title="Dropdown builder" /]

### Search and multiple selection

```js
const topics = E.dropdown('#topics', {
    searchable: true,
    multiple: true,
    selected: ['cloud'],
    items: [
        {label: 'Engineering', submenu: [
            {label: 'Cloud', value: 'cloud'},
            {label: 'Security', value: 'security'}
        ]},
        {label: 'Product news', value: 'news'}
    ],
    onSelect: ({value, values}) => console.log(value, values)
});
```

Nested choices open in the same panel. Search matches labels and their parent categories within the current level. A result keeps its original index and includes a `path` of indexes when nested. Give each choice a unique, stable `value` when updating lists. Values are strings, including numeric values supplied by the application.

With `multiple: true`, choosing an item toggles its check mark. The menu stays open unless you set `closeOnSelect: true`. The callback receives the toggled `value` and an array of current `values`. If you bind a model, its selection field receives the array. Single selection keeps the original callback shape for flat lists.

## Overview

Dropdowns display contextual menus and option lists. They're perfect for navigation menus, action lists, and settings panels. Domma's dropdown supports positioning, triggers, and dynamic content.

### Key Features

- **Multiple Triggers** - Click or hover activation
- **Smart Positioning** - Auto-adjusts to viewport edges
- **Keyboard Navigation** - Arrow keys and Enter/Escape support
- **Close on Outside Click** - Automatic dismiss behaviour

### Basic Usage

```
// Attach to a button element
const dropdown = Domma.elements.dropdown('#my-button', {
    items: [
        { text: 'Edit', value: 'edit' },
        { text: 'Delete', value: 'delete' }
    ],
    trigger: 'click',
    position: 'bottom-start',
    onSelect: (item) => console.log(item.value)
});
```

**Note:** The dropdown component creates menus programmatically from the `items` array. It doesn't use static HTML menu structures.

## Getting Started

Add a dropdown menu to your page in three simple steps

### Step 1: Add Trigger Button

Create a button that will trigger the dropdown:

```
<button id="my-dropdown" class="btn btn-primary">Actions</button>
```

### Step 2: Include Domma

Add Domma CSS and JavaScript to your page:

```
<!-- CSS -->
<link rel="stylesheet" href="dist/domma.css">
<link rel="stylesheet" href="dist/elements.css">

<!-- JavaScript -->
<script src="dist/domma.min.js"></script>
```

### Step 3: Initialize the Dropdown

Call `Domma.elements.dropdown()` with menu items:

```
Domma.elements.dropdown('#my-dropdown', {
    items: [
        { text: 'Edit', value: 'edit' },
        { text: 'Duplicate', value: 'duplicate' },
        { divider: true },  // Add separator line
        { text: 'Delete', value: 'delete', class: 'text-danger' }
    ],
    trigger: 'click',       // Show on click
    position: 'bottom-start', // Position below button
    onSelect: (item) => {
        console.log('Selected:', item.value);
    }
});
```

> **Note:** The dropdown auto-generates the menu from the items array (no HTML menu required). It handles positioning, keyboard navigation, and automatically closes when clicking outside. Use `divider: true` for separator lines.

## Quick Start

### Simple Dropdown

[showcase-demo id="showcase/elements/dropdown/simple-dropdown" title="Simple Dropdown" /]

```
<button class="btn btn-primary" id="my-dropdown">Actions</button>

<script>
Domma.elements.dropdown('#my-dropdown', {
    items: [
        { text: 'Edit', value: 'edit' },
        { text: 'Duplicate', value: 'duplicate' },
        { divider: true },
        { text: 'Delete', value: 'delete', class: 'text-danger' }
    ],
    onSelect: (item) => console.log('Selected:', item)
});
</script>
```

## Tutorial

Build a user profile dropdown with event handling.

[showcase-demo id="showcase/elements/dropdown/tutorial" title="Tutorial" /]

```
const dropdown = Domma.elements.dropdown('#user-dropdown', {
    items: [
        { header: 'Signed in as user@example.com' },
        { divider: true },
        { text: 'Profile', value: 'profile' },
        { text: 'Settings', value: 'settings' },
        { text: 'Billing', value: 'billing' },
        { divider: true },
        { text: 'Sign Out', value: 'logout' }
    ],
    onOpen: () => console.log('Dropdown opened'),
    onClose: () => console.log('Dropdown closed'),
    onSelect: (item) => {
        console.log(`Action selected: ${item.value}`);
    }
});
```

## Examples

### Hover Trigger

[showcase-demo id="showcase/elements/dropdown/hover-trigger" title="Hover Trigger" /]

### Positioning

[showcase-demo id="showcase/elements/dropdown/positioning" title="Positioning" /]

### With Dividers and Headers

[showcase-demo id="showcase/elements/dropdown/with-dividers-and-headers" title="With Dividers and Headers" /]

### Programmatic Control

[showcase-demo id="showcase/elements/dropdown/programmatic-control" title="Programmatic Control" /]

## Best Practices

### Accessibility

Use a native button for the trigger. Domma manages `aria-haspopup` and `aria-expanded`. Press Down or Up to open at the first or last available choice. Home and End jump to the ends. Type a prefix on a focused item to move to a match. Enter or Space selects an item.

Right opens a category and Left returns to its parent. In the search field, Left and Right move the caret. Down moves to the results and Enter chooses the first available result. Escape clears a search, returns one level or closes the dropdown and restores trigger focus.

### UX Guidelines

- **Clear Trigger** - Make dropdown button visually distinct with chevron icon
- **Logical Grouping** - Use dividers and headers to organise menu items
- **Close on Action** - Enable `closeOnSelect` for action menus
- **Hover Delay** - Add slight delay for hover triggers to prevent accidental opens

### Performance

- **Event Delegation** - Attach single listener to menu instead of individual items
- **Destroy When Done** - Call `destroy()` on dynamic dropdowns

## API Reference

[table striped="true"]
| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | Array | `[]` | Strings or objects with `label`, `value`, `disabled`, `submenu`, `header` or `divider` |
| `searchable` | Boolean | `false` | Show a search field |
| `searchPlaceholder` | String | Search menu | Field placeholder and accessible name |
| `multiple` | Boolean | `false` | Toggle checked choices |
| `selected` | Array | `[]` | Initial string values in multiple mode |
| `trigger` | String | `'click'` | Trigger type: 'click' or 'hover' |
| `position` | String | `'bottom-start'` | Side plus alignment: `bottom`, `top`, `left` or `right`, each with `-start` or `-end` |
| `flip` | Boolean | `true` | Flip to the opposite side, and clamp to the viewport, rather than open off screen |
| `closeOnSelect` | Boolean | `true` | Close when an item is chosen. Defaults to false in multiple mode |
| `closeOnClickOutside` | Boolean | `true` | Close when clicking outside the trigger and menu |
| `closeOnEscape` | Boolean | `true` | Close on Esc and return focus to the trigger |
| `closeOthers` | Boolean | `true` | Opening this dropdown closes any other open one |
| `hoverOpenDelay` | Number | `0` | ms to wait before a hover opens the menu - raise it to stop a menu opening when the pointer merely sweeps across the trigger |
| `hoverCloseDelay` | Number | `300` | ms of grace before a hover menu closes once the pointer has left the trigger, the menu and the space between them |
| `animation` | Boolean | `true` | Enable animations |
| `animationDuration` | Number | `150` | ms the open/close transition runs for |
| `offset` | Array | `[0, 4]` | `[x, y]` gap between trigger and menu, in px |
| `onOpen` | Function | `null` | Open callback |
| `onClose` | Function | `null` | Close callback |
| `onSelect` | Function | `null` | Receives the selection event and dropdown instance |
[/table]

### Methods

[table striped="true"]
| Method | Description |
| --- | --- |
| `open()` | Open the dropdown |
| `close()` | Close the dropdown |
| `toggle()` | Toggle dropdown state |
| `isOpen()` | Check if dropdown is open |
| `setItems(items)` | Replace the item list, re-rendering if the menu is open |
| `addItem(item)` | Append one item |
| `removeItem(index)` | Remove the item at `index` |
| `getSelected()` | The last value or null in single mode, or a fresh array in multiple mode |
| `clearSelection()` | Clear the selection and update the bound field without firing onSelect |
| `destroy()` | Remove dropdown and clean up |
[/table]

### CSS Classes

[table striped="true"]
| Class | Description |
| --- | --- |
| `.domma-dropdown-menu` | Floating menu container |
| `.domma-dropdown-item` | Menu choice |
| `.domma-dropdown-divider` | Visual separator |
| `.domma-dropdown-header` | Section header |
| `.domma-dropdown-search` | Optional search field |
| `.domma-dropdown-back` | Return to the parent category |
[/table]

## Config Engine

```
$.setup({
    '#user-menu': {
        component: 'dropdown',
        options: {
            trigger: 'click',
            position: 'bottom-end',
            closeOnClick: true,
            onOpen: () => console.log('Menu opened')
        }
    },
    '#hover-menu': {
        component: 'dropdown',
        options: {
            trigger: 'hover',
            position: 'bottom-start'
        }
    }
});
```

## CSS Customisation

Override these CSS variables to customise Dropdown appearance and match your design system.

[table striped="true"]
| Variable | Default | Controls |
| --- | --- | --- |
| `--dm-dropdown-bg` | `var(--dm-surface)` | Dropdown background |
| `--dm-dropdown-border` | `var(--dm-border)` | Dropdown border colour |
| `--dm-dropdown-item-hover` | `var(--dm-hover-bg)` | Item hover background |
| `--dm-shadow-md` | `0 4px 6px...` | Dropdown shadow |
[/table]

### Example Override

```css
:root {
    /* Highlight hover with primary */
    --dm-dropdown-item-hover: var(--dm-primary-light);
}
```

[Full CSS Customisation Cheat-Sheet →](/showcase/elements/css-customisation)

## Related Elements

[showcase-demo id="showcase/elements/dropdown/related-elements" title="Related Elements" /]
