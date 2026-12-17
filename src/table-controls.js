import ContextMenu from './context-menu.js';
import {escapeHtml} from './escape.js';

function node(parent, tag, className = '', text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text != null) el.textContent = text;
    parent.append(el);
    return el;
}

function button(parent, text, click, style = 'outline') {
    const btn = node(parent, 'button', 'btn btn-sm btn-' + style, text);
    btn.type = 'button';
    btn.addEventListener('click', click);
    return btn;
}

function field(parent, label, type, value) {
    const el = node(parent, 'input', 'form-input');
    el.type = type;
    el.setAttribute('aria-label', label);
    el.placeholder = label;
    el.value = value ?? '';
    return el;
}

function filterMenu(t, tools, col) {
    const filter = t._filters.find(f => f.column === col.key);
    const group = node(tools, 'div', 'dm-table-filter');
    if (['date', 'number'].includes(col.editor)) {
        const panel = node(group, 'details');
        node(panel, 'summary', 'btn btn-sm btn-outline', col.title);
        const box = node(panel, 'div', 'dm-table-range');
        const inputs = ['From', 'To'].map((title, i) => {
            const label = node(box, 'label', '', title);
            return field(label, title + ' ' + col.title, col.editor, filter?.value?.[i]);
        });
        button(box, 'Apply', () => {
            const range = inputs.map(el => el.value);
            t.filter(col.key, range.some(Boolean) ? range : null, 'range');
        }, 'primary');
        return;
    }
    const values = col.filterOptions || (col.editor === 'checkbox' ? [true, false] : []);
    if (!values.length) { group.remove(); return; }
    const picked = filter?.operator === 'in' ? filter.value : [];
    const submit = chosen => t.filter(col.key, chosen.length ? chosen : null, 'in');
    const elements = window.Domma?.elements;
    if (!elements?.navbar) {
        const select = node(group, 'select', 'form-select');
        select.multiple = true;
        select.setAttribute('aria-label', col.title);
        values.forEach((value, i) => select.add(new Option(String(value), String(i), false, picked.includes(value))));
        select.onchange = () => submit(Array.from(select.selectedOptions, opt => values[opt.index]));
        return;
    }
    group.classList.add('btn-split');
    const host = node(group, 'div');
    elements.navbar(host, {
        collapsible: false, dropdown: 'cards', multiSelect: true, tiles: 'none',
        items: [{text: escapeHtml(col.title), panel: {columns: 1}, items: values.map((value, i) => ({
            text: escapeHtml(String(value)), value: String(i), selected: picked.includes(value)
        }))}],
        onSelectionChange(items, changed) {
            t._openFilter = {column: col.key, index: Number(changed.value)};
            submit(items.map(item => values[Number(item.value)]));
        }
    });
    t._controls.push({destroy: () => elements.destroy(host)});
    const toggle = host.querySelector('.navbar-dropdown-toggle');
    toggle.classList.add('btn', 'btn-sm', 'btn-outline');
    if (t._openFilter?.column === col.key) {
        const index = t._openFilter.index;
        t._openFilter = null;
        queueMicrotask(() => {
            if (!host.isConnected) return;
            toggle.click();
            host.querySelectorAll('[role=checkbox]')[index]?.focus({preventScroll: true});
        });
    }
}

export function tableTools(t, toolbar) {
    const opts = t.options;
    if (opts.filterPanel && opts.filterable) {
        for (const col of t._columns.filter(c => c.filterable)) filterMenu(t, toolbar, col);
    }
    if (opts.savedViews) {
        const saved = node(toolbar, 'div', 'btn-toolbar');
        const select = node(saved, 'select', 'form-select');
        select.setAttribute('aria-label', 'Saved views');
        select.add(new Option('Saved views', ''));
        for (const name of t.getViews()) select.add(new Option(name, name));
        select.onchange = () => {
            t._viewName = select.value;
            if (select.value) t.loadView(select.value);
        };
        select.value = t._viewName || '';
        const name = field(saved, 'View name', 'text', t._viewName);
        button(saved, 'Save view', () => t.saveView(name.value));
        button(saved, 'Forget', () => t.deleteView(name.value.trim())).title = 'Enter a view name to remove it';
    }
    if (opts.printable) button(toolbar, 'Print', () => t.print());
    if (opts.editable && t._history.length) button(toolbar, 'Undo', () => t.undo());
    if (opts.filterPanel && (t._searchQuery || t._filters.length || t._customFilter)) {
        const chips = node(toolbar, 'div', 'btn-toolbar dm-table-chips');
        if (t._searchQuery) button(chips, t._searchQuery + ' ×', () => t.search(''), 'soft');
        for (const f of t._filters) {
            const col = t._columns.find(c => c.key === f.column);
            const value = Array.isArray(f.value) ? f.value.join(f.operator === 'range' ? ' to ' : ', ') : f.value;
            button(chips, (col?.title || f.column) + ' · ' + value + ' ×', () => t.filter(f.column, null), 'soft');
        }
        button(chips, 'Clear all', () => t.clearFilters(), 'ghost');
    }
    if (opts.bulkActions?.length && t._selected.size) {
        const bar = node(toolbar, 'div', 'btn-toolbar dm-table-bulk');
        const rows = t.getSelected();
        node(bar, 'strong', '', rows.length + ' selected' + (t._selected.size > rows.length ? ' in results' : ''));
        for (const item of opts.bulkActions) button(bar, item.label, () => item.action(rows, t), 'primary').disabled = !rows.length;
        button(bar, 'Deselect all', () => t.deselectAll());
    }
}

export function decorateHeader(t, th, col) {
    th.scope = 'col';
    th.dataset.column = col.key;
    if (col.pinned) th.classList.add('dm-table-pin');
    if (t.options.reorderable) {
        th.draggable = true;
        th.ondragstart = e => { t._moving = col.key; e.dataTransfer.setData('text/plain', col.key); };
        th.ondragover = e => e.preventDefault();
        th.ondragend = () => { t._moving = null; };
        th.ondrop = e => {
            e.preventDefault();
            if (t._moving) t.moveColumn(t._moving, t._columns.indexOf(col));
            t._moving = null;
        };
    }
    if (!t.options.resizable) return;
    const grip = node(th, 'span', 'dm-resizer');
    grip.tabIndex = 0;
    grip.setAttribute('role', 'separator');
    grip.setAttribute('aria-label', 'Resize ' + col.title);
    grip.setAttribute('aria-orientation', 'vertical');
    grip.setAttribute('aria-valuemin', '48');
    grip.setAttribute('aria-valuemax', '1600');
    grip.setAttribute('aria-valuenow', String(parseInt(col.width, 10) || 120));
    const clamp = value => Math.max(48, Math.min(1600, value));
    grip.onkeydown = e => {
        e.stopPropagation();
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        t.resizeColumn(col.key, clamp(th.offsetWidth + (e.key === 'ArrowLeft' ? -12 : 12)));
    };
    grip.ondragstart = e => e.preventDefault();
    grip.onpointerdown = e => {
        e.preventDefault();
        const width = th.offsetWidth, start = e.clientX;
        grip.setPointerCapture(e.pointerId);
        grip.onpointermove = move => { th.style.width = clamp(width + move.clientX - start) + 'px'; };
        grip.onpointerup = up => {
            grip.onpointermove = null;
            t.resizeColumn(col.key, clamp(width + up.clientX - start));
        };
        grip.onpointercancel = () => { grip.onpointermove = null; th.style.width = width + 'px'; };
    };
}

function aggregate(rows, col) {
    if (col.aggregate === 'count') return rows.length;
    const numbers = rows.map(r => r[col.key]).filter(v => v != null && v !== '').map(Number).filter(Number.isFinite);
    if (!numbers.length) return '';
    if (col.aggregate === 'min') return numbers.reduce((a,b) => Math.min(a,b));
    if (col.aggregate === 'max') return numbers.reduce((a,b) => Math.max(a,b));
    const sum = numbers.reduce((a,b) => a + b, 0);
    return col.aggregate === 'avg' ? Number((sum / numbers.length).toFixed(2)) : sum;
}

function summaryRow(parent, columns, rows, title, offset, actions) {
    const tr = node(parent, 'tr', 'dm-table-summary');
    if (offset) node(tr, 'td');
    columns.forEach((col, i) => {
        const el = node(tr, i ? 'td' : 'th');
        el.dataset.label = col.title;
        if (!i) el.textContent = title + ' ';
        if (col.aggregate) el.append(String(aggregate(rows, col)));
    });
    if (actions) node(tr, 'td');
}

function markText(td, value, query) {
    const text = String(value ?? '');
    const at = text.toLowerCase().indexOf(query.toLowerCase());
    if (at < 0 || !query) { td.textContent = text; return; }
    td.append(text.slice(0, at));
    node(td, 'mark', '', text.slice(at, at + query.length));
    td.append(text.slice(at + query.length));
}

function decorateRow(t, tr, row, index, columns) {
    const opts = t.options;
    tr.dataset.row = String(index);
    if (opts.editable && t._dirty.has(row)) tr.classList.add('dm-table-dirty');
    for (const [i, col] of columns.entries()) {
        const td = tr.insertCell();
        td.className = opts.classes.cell;
        td.dataset.label = col.title;
        td.dataset.cell = String(i);
        td.tabIndex = index === 0 && !i ? 0 : -1;
        if (col.pinned) td.classList.add('dm-table-pin');
        if (t._editingCell?.row === row && t._editingCell.col === col) {
            t._editor(td, row, col);
        } else {
            if (col.render) td.innerHTML = col.render(row[col.key], row, index);
            else markText(td, row[col.key], opts.highlight && !t._searchIsRegex ? t._searchQuery : '');
            if (opts.editable && col.editable) {
                td.classList.add('dm-table-editable');
                td.ondblclick = () => t.editCell(index, col.key);
            }
        }
        td.onkeydown = e => {
            if (e.target !== td) return;
            const dirs = {ArrowUp: [-1,0], ArrowDown: [1,0], ArrowLeft: [0,-1], ArrowRight: [0,1]};
            if (Object.hasOwn(dirs, e.key)) {
                e.preventDefault();
                const [y, x] = dirs[e.key];
                const next = tr.parentElement.querySelector(`tr[data-row="${index+y}"] [data-cell="${i+x}"]`);
                if (next) {
                    tr.parentElement.querySelector('[data-cell][tabindex="0"]')?.setAttribute('tabindex','-1');
                    next.tabIndex = 0;
                    next.focus();
                }
            } else if (e.key === 'Enter' && opts.editable && col.editable) {
                e.preventDefault();
                t.editCell(index, col.key);
            } else if (opts.selectable && (e.key === ' ' || e.key === 'Enter')) {
                e.preventDefault();
                t.toggleSelect(row);
            }
        };
    }
    if (opts.detail || opts.rowActions?.length) {
        const cell = tr.insertCell();
        cell.className = 'dm-row-actions';
        if (opts.detail) {
            const key = t._id(row);
            const open = t._expanded.has(key);
            const toggle = button(cell, open ? 'Hide' : 'Details', () => {
                if (open) t._expanded.delete(key);
                else t._expanded.add(key);
                t.render();
            });
            toggle.setAttribute('aria-expanded', String(open));
            if (open) {
                const detail = node(tr.parentElement, 'tr', 'dm-row-detail').insertCell();
                detail.colSpan = tr.cells.length;
                detail.append(opts.detail(row));
            }
        }
        if (opts.rowActions?.length) {
            const trigger = button(cell, 'Actions ▾', () => {
                const rect = trigger.getBoundingClientRect();
                t._rowMenu.toggle(rect.left, rect.bottom, trigger);
            });
            trigger.classList.add('dm-action-trigger');
            trigger.setAttribute('aria-haspopup', 'menu');
        }
    }
}

export function captureFocus(t) {
    const active = document.activeElement;
    if (!t.element.contains(active)) return null;
    const cell = active.closest('[data-cell]');
    const index = [...t.element.querySelectorAll('button,input,select,th[tabindex],.dm-resizer')].indexOf(active);
    return {cell: cell?.dataset.cell, row: cell?.closest('[data-row]')?.dataset.row, index,
        start: active.selectionStart, end: active.selectionEnd, tag: active.tagName, type: active.type};
}

export function restoreFocus(t, focus) {
    if (!focus || t._editingCell) return;
    const el = focus.cell != null
        ? t.element.querySelector(`[data-row="${focus.row}"] [data-cell="${focus.cell}"]`)
        : t.element.querySelectorAll('button,input,select,th[tabindex],.dm-resizer')[focus.index];
    if (!el || (focus.cell == null && (el.tagName !== focus.tag || el.type !== focus.type))) return;
    if (el.hasAttribute('data-cell')) {
        t.element.querySelector('[data-cell][tabindex="0"]')?.setAttribute('tabindex','-1');
        el.tabIndex = 0;
    }
    el.focus({preventScroll: true});
    if (focus.start != null) el.setSelectionRange(focus.start, focus.end);
}

export function mountViewport(t, wrapper, table, tbody, columns, rows, header) {
    const opts = t.options;
    const viewport = node(wrapper, 'div', 'dm-table-viewport');
    viewport.append(table);
    const virtual = t._virtual && !t._printing;
    const multiple = opts.selectable && opts.selectionMode === 'multiple';
    const actions = opts.rowActions?.length || opts.detail;
    const totals = columns.some(c => c.aggregate);
    const height = Math.max(100, Number(opts.height) || 400);
    const size = Math.max(32, Number(opts.rowHeight) || 44);
    if (virtual || opts.stickyHeader) {
        viewport.style.maxHeight = height + 'px';
        viewport.classList.add('dm-table-sticky');
    }
    if (opts.mobileCards && !t._printing) viewport.classList.add('dm-table-cards');
    viewport.setAttribute('aria-busy', String(t._loading));
    const status = node(wrapper, 'div', 'dm-table-status');
    status.setAttribute('role', 'status');
    const empty = t._searchQuery || t._filters.length || t._customFilter ? 'No matching rows' : opts.emptyText || 'No data';
    queueMicrotask(() => {
        if (!viewport.isConnected) return;
        viewport.scrollLeft = t._scrollLeft || 0;
        viewport.scrollTop = t._scrollTop;
        syncPins();
        if (pins.length && typeof ResizeObserver !== 'undefined') {
            const observer = new ResizeObserver(syncPins);
            pins.forEach(th => observer.observe(th));
            t._controls.push({destroy: () => observer.disconnect()});
        }
        status.textContent = t._loading ? 'Loading' : t._error ? 'Unable to load rows' :
            rows.length ? t.pageInfo().totalRows + ' rows, ' + t._selected.size + ' selected' : empty;
    });
    const pins = header.querySelectorAll('.dm-table-pin');
    function syncPins() {
        let left = 0;
        for (const th of pins) {
            viewport.style.setProperty('--pin-' + th.cellIndex, left + 'px');
            th.style.left = 'var(--pin-' + th.cellIndex + ')';
            left += th.offsetWidth;
        }
    }
    if (t._loading) return;
    if (t._error || !rows.length) {
        const cell = node(tbody.insertRow(), 'td', 'dm-table-message', t._error ? 'Unable to load rows ' : empty);
        cell.colSpan = header.cells.length;
        if (t._error) button(cell, 'Retry', () => t._query());
        return;
    }
    if (opts.rowActions?.length) {
        t._rowMenu = new ContextMenu(viewport, {
            match: opts.contextMenu ? 'tr[data-row]' : '.dm-action-trigger', inherit: false,
            items: target => opts.rowActions.map(item => ({
                label: item.label,
                action: () => item.action([rows[Number(target.closest('tr[data-row]').dataset.row)]], t)
            }))
        });
        t._controls.push(t._rowMenu);
    }
    function spacer(count) {
        if (!count) return;
        const tr = node(tbody, 'tr', 'dm-table-spacer');
        tr.setAttribute('aria-hidden', 'true');
        const cell = tr.insertCell();
        cell.colSpan = header.cells.length;
        cell.style.height = count * size + 'px';
    }
    function draw(start, end) {
        tbody.replaceChildren();
        spacer(start);
        let groupStart = start;
        for (let index = start; index < end; index++) {
            const row = rows[index];
            const group = row[opts.groupBy];
            if (opts.groupBy && index === groupStart) {
                const label = node(tbody.insertRow(), 'th', 'dm-table-group', String(group ?? 'Other'));
                label.colSpan = header.cells.length;
            }
            const tr = node(tbody, 'tr', opts.classes.row);
            const colors = t._getRowColors(index);
            tr.style.background = colors.background;
            if (opts.hover && colors.hover) tr.style.setProperty('--row-hover', colors.hover);
            if (opts.selectable) {
                const selected = t._selected.has(t._id(row));
                tr.setAttribute('aria-selected', String(selected));
                if (selected) {
                    tr.classList.add(opts.classes.selected);
                    tr.style.background = 'var(--dm-primary-light, #e3f2fd)';
                }
                if (multiple) {
                    const checkbox = node(tr.insertCell(), 'input');
                    checkbox.type = 'checkbox';
                    checkbox.checked = selected;
                    checkbox.setAttribute('aria-label', 'Select row ' + (index + 1));
                    checkbox.onchange = () => t.toggleSelect(row);
                } else {
                    tr.style.cursor = 'pointer';
                    tr.onclick = e => {
                        if (!e.target.closest('button,input,textarea,select,a,[contenteditable]')) t.toggleSelect(row);
                    };
                }
            }
            decorateRow(t, tr, row, index, columns);
            for (const cell of tr.querySelectorAll('.dm-table-pin')) cell.style.left = 'var(--pin-' + cell.cellIndex + ')';
            if (opts.groupBy && (index + 1 === end || rows[index + 1][opts.groupBy] !== group)) {
                if (totals) summaryRow(tbody, columns, rows.slice(groupStart, index + 1), 'Subtotal', multiple, actions);
                groupStart = index + 1;
            }
        }
        spacer(rows.length - end);
    }
    if (totals) summaryRow(table.createTFoot(), columns, t._filteredData, opts.dataSource ? 'Page total' : 'Total', multiple, actions);
    if (!virtual) {
        viewport.onscroll = () => { t._scrollTop = viewport.scrollTop; };
        return draw(0, rows.length);
    }
    viewport.classList.add('dm-table-virtual');
    viewport.style.setProperty('--row-height', size + 'px');
    table.setAttribute('aria-rowcount', String(rows.length + 1));
    let last = -1;
    function paint(top) {
        const start = Math.max(0, Math.min(rows.length - 1, Math.floor(top / size)) - 6);
        if (start === last) return;
        const active = document.activeElement;
        const index = tbody.contains(active) ? active.closest('[data-row]')?.dataset.row : null;
        const cell = active?.dataset.cell;
        t._rebuilding = true;
        draw(start, Math.min(rows.length, start + Math.ceil(height / size) + 14));
        t._rebuilding = false;
        const entry = tbody.querySelector('[data-cell]');
        if (entry) entry.tabIndex = 0;
        for (const tr of tbody.querySelectorAll('[data-row]')) tr.setAttribute('aria-rowindex', String(Number(tr.dataset.row) + 2));
        if (last >= 0) {
            t._reinitRenderedContent();
            if (cell != null && index != null) restoreFocus(t, {cell, row:index});
        }
        last = start;
    }
    paint(t._scrollTop);
    viewport.onscroll = () => {
        t._scrollTop = viewport.scrollTop;
        paint(t._scrollTop);
    };
}
