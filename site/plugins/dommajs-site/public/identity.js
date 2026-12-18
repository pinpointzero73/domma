/* Domma JS identity: the public icon registry and native card shine. */
(function () {
    'use strict';
    const domma = window.Domma;
    if (!domma || !domma.icons) return;
    const icons = domma.icons;
    const $ = domma;
    const family = {
    "dom": "dollar-sign",
    "utils": "tool",
    "config": "settings",
    "storage": "save",
    "http": "globe",
    "router": "map",
    "integrations": "box",
    "components": "component",
    "dates": "calendar",
    "models": "database",
    "forms": "document-add",
    "tables": "grid",
    "elements": "layout",
    "icons": "image",
    "flags": "flag",
    "themes": "sun",
    "effects": "zap",
    "theme-roller": "palette",
    "page-roller": "box",
    "editor": "edit",
    "print-pdf": "download",
    "blueprints": "layers",
    "reactivity": "zap",
    "bindings": "link",
    "dot-notation": "git-branch",
    "grid": "grid",
    "opacity-translucency": "droplet",
    "accessibility-text": "type",
    "sidebar": "sidebar",
    "footer": "layout",
    "schema-builder": "tool",
    "reference": "book-open",
    "home": "home",
    "quickstart": "rocket",
    "core": "cpu",
    "data": "database",
    "ui": "layout",
    "tools": "tool",
    "download": "download",
    "about": "info",
    "docs": "book-open",
    "blog": "file-text",
    "contact": "mail",
    "github": "github",
    "support": "message-circle",
    "code": "code",
    "spa": "window",
    "mpa": "layers",
    "kickstart-builder": "package",
    "i18n": "chat-alt",
    "alarm": "bell",
    "back-to-top": "arrow-up",
    "cookie-consent": "shield-check",
    "desktop-notification": "notification",
    "loader": "spinner",
    "skeleton": "list",
    "timer": "stopwatch",
    "toast": "message-square",
    "accordion": "chevrons-down",
    "autocomplete": "search",
    "card": "square",
    "modal": "window",
    "navbar": "menu",
    "tabs": "folder",
    "dropdown": "chevron-down",
    "slideover": "panel-right",
    "treeview": "tree",
    "avatar": "user",
    "badge": "badge",
    "breadcrumbs": "chevrons-right",
    "button-group": "sliders",
    "carousel": "images",
    "chooser": "check-square",
    "command-palette": "search",
    "context-menu": "mouse-pointer",
    "dialog": "message-circle",
    "dropzone": "upload",
    "focus-trap": "lock",
    "hero": "panel-top",
    "list-group": "list-bullet",
    "pillbox": "tags",
    "popover": "chat",
    "progression": "trending-up",
    "range-slider": "sliders",
    "signature": "feather",
    "sortable": "grip-vertical",
    "split-pane": "columns",
    "timeline": "git-branch",
    "tooltip": "info",
    "virtual-list": "list",
    "animations": "play-circle",
    "glow": "sun",
    "gradients": "droplets",
    "shadows": "moon",
    "reveal": "eye",
    "counter": "hash",
    "scribe": "edit-3",
    "ambient": "cloud",
    "celebrations": "party-popper",
    "filters": "filter",
    "fireworks": "party-popper",
    "javascript": "code",
    "breathe": "activity",
    "pulse": "heartbeat",
    "ripple": "droplet",
    "scramble": "type",
    "shake": "move",
    "twinkle": "star",
    "ticker-tape": "gift",
    "butterflies": "feather",
    "strobe": "lightning",
    "form-generation": "document-add",
    "print-to-pdf": "printer",
    "api-reference": "book-open",
    "domma-cms": "external-link",
    "what-s-new": "bell",
    "resources": "book",
    "about-us": "info",
    "faqs": "help-circle",
    "privacy-policy": "shield",
    "overview": "compass"
};
    for (const [name, base] of Object.entries(family)) {
        const original = icons.get(base) || icons.get('box');
        icons.register('djs-' + name, {
            viewBox: '-5 -5 34 34',
            paths: [
                'M2-3H21Q27-3 27 3V21Q27 27 21 27H3Q-3 27-3 21V3Q-3-3 2-3Z',
                'M23-3a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
                ...(original.paths || [original.path])
            ].filter(Boolean),
            stroke: 'currentColor', fill: 'none', strokeWidth: 1.7,
            strokeLinecap: 'round', strokeLinejoin: 'round'
        });
    }
    $(function () {
        $('.djs-feature, .djs-module-card, .module-tile, .djs-cms-stat, .djs-welcome, .page-body .card').each(function (index, element) {
            const card = $(element);
            if (card.closest('.showcase-demo').length) return;
            card.addClass('dm-card-shine dm-card-shine--hover');
            if (!card.children('.dm-card-shine-band').length) {
                card.append('<span class="dm-card-shine-band" aria-hidden="true"></span>');
            }
        });
        $('#site-navbar .navbar-brand-logo').on('load', function () {
            $(window).trigger('resize');
        });
        const wordmark = function () {
            const light = domma.theme.isLight();
            $('#site-navbar .navbar-brand-logo').attr('src', '/media/dommajs-brand/wordmark' + (light ? '' : '-dark') + '.svg');
        };
        if (domma.theme) {
            wordmark();
            domma.theme.onChange(wordmark);
        }
    });
}());
