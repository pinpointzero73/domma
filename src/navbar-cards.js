/** Card layout for Navbar. Keep the original links so data-path and delegated events survive. */
const palette = ['#f26b3a', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#84cc16'];

function part(parent, tag, name, text = '') {
    const node = document.createElement(tag);
    node.className = 'dm-nc-' + name;
    node.textContent = text;
    parent.appendChild(node);
    return node;
}

function safeLink(link) {
    if (!link?.text || typeof link.url !== 'string') return false;
    try {
        return ['https:', 'http:', 'mailto:'].includes(new URL(link.url, 'https://example.org/').protocol);
    } catch { return false; }
}

function action(parent, name, link) {
    const a = part(parent, 'a', name, link.text);
    a.href = link.url;
    const arrow = part(a, 'span', 'arrow');
    arrow.dataset.icon = 'arrow-right';
    arrow.dataset.iconSize = '14';
}

function entry(link, item, index, tiles) {
    const icon = link.querySelector(':scope > svg, :scope > [data-icon]');
    icon?.remove();
    const children = [...link.childNodes];
    const body = part(link, 'span', 'body');
    part(body, 'span', 'title').append(...children);
    if (item.description) part(body, 'span', 'desc', item.description);
    link.classList.add('dm-nc-link');
    if (!icon) return;
    if (item.tiled ?? tiles !== 'none') {
        const tone = tiles === 'neutral' ? 'var(--dm-text-secondary)'
            : tiles === 'rainbow' ? palette[index % palette.length] : 'var(--dm-primary)';
        link.style.setProperty('--dm-nc-tone', /^#([\da-f]{3}|[\da-f]{6})$/i.test(item.tile) ? item.tile : tone);
        const tile = part(link, 'span', 'tile');
        tile.setAttribute('aria-hidden', 'true');
        tile.append(icon);
        link.prepend(tile);
    } else {
        icon.classList.add('dm-nc-icon');
        link.prepend(icon);
    }
}

function featureBox(menu, feature, rows) {
    if (!feature) return;
    const points = Array.isArray(feature.points) ? feature.points.filter(Boolean).slice(0, 6) : [];
    const button = safeLink(feature.button);
    if (!feature.title && !points.length && !button) return;
    const tone = ['accent', 'light'].includes(feature.tone) ? feature.tone : 'dark';
    const cell = part(menu, 'li', 'feature dm-nc-feature--' + tone);
    cell.style.setProperty('--dm-nc-rows', String(Math.max(1, rows)));
    menu.classList.add('dm-nc-has-feature');
    const box = part(cell, 'div', 'feature-box');
    if (feature.eyebrow) part(box, 'span', 'feature-eyebrow', feature.eyebrow);
    if (feature.title) part(box, 'strong', 'feature-title', feature.title);
    if (points.length) {
        const list = part(box, 'div', 'points');
        for (const text of points) {
            const point = part(list, 'div', 'point');
            part(point, 'span', 'point-tick').setAttribute('aria-hidden', 'true');
            point.append(String(text));
        }
    }
    if (button) action(box, 'feature-btn', feature.button);
}

function buildCard(menu, item, {tiles = 'rainbow', renderEntry = entry}) {
    const panel = item.panel || {};
    menu.classList.add('dm-nc-card');
    const entries = [], chips = [];
    let index = 0;
    // A divider consumes a path index. Resolve children by their paths, not visual order.
    const child = (parent, link) => parent.items[Number(link.dataset.path.split('.').pop())];
    for (const li of [...menu.children]) {
        const link = li.querySelector(':scope > .navbar-dropdown-item');
        const toggle = li.querySelector(':scope > .navbar-submenu-toggle');
        if (link) {
            const data = child(item, link);
            if (data.chip) {
                chips.push(link);
                li.remove();
                continue;
            }
            renderEntry(link, data, index++, tiles);
            li.classList.add('dm-nc-entry');
        } else if (toggle) {
            const group = child(item, toggle);
            li.classList.add('dm-nc-group');
            li.querySelectorAll(':scope > ul > li > .navbar-dropdown-item').forEach(a => {
                renderEntry(a, child(group, a), index++, tiles);
            });
        } else {
            li.classList.add('dm-nc-skip');
            continue;
        }
        entries.push(li);
    }

    const count = entries.length;
    const cols = Math.min(Math.max(1, count), [1, 2, 3, 4].includes(panel.columns) ? panel.columns : count <= 4 ? 2 : 3);
    menu.style.setProperty('--dm-nc-cols', String(cols));
    const more = safeLink(panel.link);
    const offset = panel.heading || more ? 1 : 0;
    if (offset) {
        const head = part(menu, 'li', 'head');
        menu.prepend(head);
        part(head, 'span', 'eyebrow', panel.heading || '');
        if (more) action(head, 'more', panel.link);
    }
    entries.forEach((li, i) => {
        li.style.setProperty('--dm-nc-r', String(offset + Math.floor(i / cols) + 1));
        li.style.setProperty('--dm-nc-c', String(i % cols + 1));
    });
    const rows = offset + Math.ceil(count / cols);
    featureBox(menu, panel.feature, rows);
    if (chips.length) {
        const strip = part(menu, 'li', 'chips');
        strip.style.setProperty('--dm-nc-r', String(rows + 1));
        if (panel.chipsLabel) part(strip, 'span', 'chips-label', panel.chipsLabel);
        const row = part(strip, 'span', 'chips-row');
        for (const link of chips) {
            link.classList.add('dm-nc-chip');
            row.append(link);
        }
    }
}

// Use real buttons so both Space and Enter work, without following a link or opening a new tab.
function makeChoices(menu, item, selection) {
    menu.parentElement.classList.add('dm-nc-multiple');
    for (const link of menu.querySelectorAll('a.navbar-dropdown-item')) {
        const path = link.dataset.path;
        const data = path.split('.').slice(1).reduce((parent, index) => parent.items[index], item);
        if (!selection.has(path)) selection.set(path, {item: data, checked: data.selected === true});
        const button = document.createElement('button');
        button.type = 'button';
        button.className = link.className;
        button.dataset.path = path;
        button.style.cssText = link.style.cssText;
        button.setAttribute('role', 'checkbox');
        button.setAttribute('aria-checked', String(selection.get(path).checked));
        button.append(...link.childNodes);
        link.replaceWith(button);
    }
}

export function buildNavbarCards(nav, items, options, selection) {
    nav.classList.add('dm-nav-cards');
    nav.querySelectorAll('.navbar-nav > .navbar-dropdown').forEach(dd => {
        const toggle = dd.querySelector(':scope > .navbar-dropdown-toggle');
        const menu = dd.querySelector(':scope > .navbar-dropdown-menu');
        const item = items[Number(toggle?.dataset.path)];
        if (!menu || !item || menu.classList.contains('dm-nc-card')) return;
        buildCard(menu, item, options);
        if (item.multiSelect ?? options.multiSelect) makeChoices(menu, item, selection);
    });
}

export function placeNavbarCard(menu, from = null) {
    const toggle = menu.previousElementSibling;
    const bounds = toggle.getBoundingClientRect();
    const {width, top} = menu.getBoundingClientRect();
    if (!width) return;
    const centre = bounds.left + bounds.width / 2;
    const want = centre - width / 2;
    const left = Math.max(16, Math.min(document.documentElement.clientWidth - 16 - width, want));
    const shift = Math.round(left - want);
    menu.style.setProperty('--dm-nc-shift', shift + 'px');
    menu.style.setProperty('--dm-nc-caret', Math.round(centre - left) + 'px');
    // Split actions may be fixed near the bottom edge. Measure from the trigger
    // so a resize can also move an open panel back below it.
    const split = !!menu.closest('.btn-split');
    const below = window.innerHeight - (split ? bounds.bottom + 12 : top) - 16;
    const above = bounds.top - 28;
    const flip = split && menu.scrollHeight > below && above > below;
    const available = Math.max(100, flip ? above : below);
    menu.classList.toggle('dm-nc-above', flip);
    menu.style.setProperty('--dm-nc-available', available + 'px');
    menu.classList.toggle('dm-nc-scroll', menu.scrollHeight > available);
    if (!from || !menu.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        || document.documentElement.classList.contains('dm-reduced-motion')) return;
    menu.dataset.ncMorph = '1';
    const rect = menu.getBoundingClientRect();
    const right = Math.max(0, rect.width - from.width), bottom = Math.max(0, rect.height - from.height);
    menu.animate([
        {transform: `translateX(calc(-50% + ${shift + from.left - rect.left}px))`, clipPath: `inset(0 ${right}px ${bottom}px 0 round 18px)`},
        {transform: `translateX(calc(-50% + ${shift}px))`, clipPath: 'inset(-20px -20px -40px -20px round 18px)'}
    ], {duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)'});
}
