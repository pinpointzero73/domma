---
title: Sidebar Component
description: "A navigation sidebar from JSON: unlimited nesting, a mobile toggle and theme variants, for admin panels, docs and complex apps."
layout: with-sidebar
status: published
sortOrder: 50
---

[hero title="Sidebar Component" tagline="JSON-configurable navigation sidebar with unlimited depth nesting, mobile toggle, and theme variants. Perfect for admin panels, documentation sites, and applications with complex navigation." align="center"][/hero]

## Navigation and sidebar builder

[showcase-demo id="showcase/elements/sidebar/builder" title="Navigation and sidebar builder" /]

Give each sidebar link a unique `section`. Enable `favourites` to pin sections, then read their keys with `getFavourites()`. An optional `favouritesKey` stores choices locally. With `revealActive`, calling `setActive(section)` opens the selected link's parent groups. Active links in the sidebar and navbar expose `aria-current="page"`. Mobile overlays close on outside click and Escape from within the sidebar.

## Features

[showcase-demo id="showcase/sidebar/features" title="Features" /]

Add a sidebar to your page in three simple steps

### Step 1: Add HTML Container

Add an `<aside>` element to your page where you want the sidebar to appear:

```
<aside id="my-sidebar"></aside>

<main class="content">
    <!-- Your page content -->
</main>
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

### Step 3: Initialize the Sidebar

Call `Domma.elements.sidebar()` with your navigation items:

```
Domma.elements.sidebar('#my-sidebar', {
    items: [
        { text: 'Home', url: '/', icon: 'home' },
        { text: 'About', url: '/about', icon: 'info' },
        { text: 'Contact', url: '/contact', icon: 'mail' }
    ]
});
```

> **Note:** The sidebar component will automatically generate all HTML structure, styling, and interactivity. You only need to provide the empty container element and configuration options.

## Basic Example

[showcase-demo id="showcase/sidebar/basic-example" title="Basic Example" /]

## Nested Menus

[showcase-demo id="showcase/sidebar/nested-menus" title="Nested Menus" /]

## Navigation with Badges

[showcase-demo id="showcase/sidebar/navigation-with-badges" title="Navigation with Badges" /]

## Light Theme Variant

[showcase-demo id="showcase/sidebar/light-theme-variant" title="Light Theme Variant" /]

## State Persistence

[showcase-demo id="showcase/sidebar/state-persistence" title="State Persistence" /]

## API Reference

[showcase-demo id="showcase/sidebar/api-reference" title="API Reference" /]

Use `$.setup()` for declarative initialization

```
$.setup({
    '#my-sidebar': {
        component: 'sidebar',
        options: {
            variant: 'dark',
            items: [
                { text: 'Home', url: '/', icon: 'home' },
                { text: 'About', url: '/about', icon: 'info' }
            ],
            activeSection: 'home'
        }
    }
});
```
