# Domma JS site identity and figures

This plugin supplies the Domma JS site's hero, module cards, appearance picker and public identity. The site content seeds live in `scripts/site-migrate/`.

## Dex and icons

Dex is the amber-and-forest interface-builder companion. Editable SVG artwork, light and dark wordmarks, and the brand manifest are under `scripts/site-migrate/media/dommajs-brand/`.

`public/identity.js` registers the `djs-*` icon family through Domma's icon registry before the site navigation is drawn. The module seed entries and main menu use those names. The family extends the framework's glyphs with connected component frames and amber connection points.

The home hero uses Dex in its logo position. The `dommajs-dex` content block introduces the character and links to QuickStart and the showcase. The navbar wordmark follows the selected light/dark theme.

The site's own hero tiles, module cards, CMS statistic cards, Dex panel and other authored cards use native hover shine. The hero and CMS band sit outside `.page-body`, so `identity.css` extends the native sheen styling to those two wrappers. Operating-system and site reduced-motion choices disable the animation. Showcase demos keep their own behaviour.

## Audited figures

The homepage uses the `dommajs-cms-summary` content block with explicit numbers. `public/site-facts.json` records the checked CMS version, tag names, theme IDs, catalogue date and tier counts.

- **Shortcodes** counts unique built-in tag names, including nested tags, aliases, effects and named celebrations.
- **Themes** counts the shipped selectors shown by the CMS appearance picker, including admin presets. The framework's `core-light` base is separate from that picker.
- **Plugins** counts unique plugins in the manager's served catalogue. Free and paid are shown separately in the supporting text.
- **Utilities** uses the conservative label `200+`, checked against the live framework's 202 public utility functions.
- **Build steps** remains zero for a page using the published browser bundles.

Check the source figures without changing the catalogue or the CMS:

```sh
node site/plugins/dommajs-site/check-facts.mjs /path/to/cms-site /path/to/catalogue.json
```

When the sources change, update the fact snapshot and the homepage's `dommajs-cms-summary` parameters together. Update the module and QuickStart copy if their claims also changed. Preserve live collection entries and site configuration when applying content seeds; do not run a broad reseed to update branding.

Changes to these public CSS/JS assets and content blocks need a page-cache refresh. They do not require a CMS server restart. Changes to `plugin.js` itself are loaded at boot.
