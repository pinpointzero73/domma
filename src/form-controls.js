import {escapeHtml} from './escape.js';

// The native select remains the successful form control, including for FormData.
// Map by option position so typed keys such as 0 and false survive a round trip.
export function cardField(select, def, elements) {
    const host = document.createElement('div');
    host.className = 'dm-form-menu btn-split';
    select.after(host);
    const mount = document.createElement('div');
    host.append(mount);
    const choices = Array.from(select.options);
    const offset = choices.length - def.options.length;
    const source = i => def.options[i - offset];
    const value = i => typeof source(i) === 'object' ? source(i).value : source(i) ?? '';
    const selected = () => choices.filter(o => o.selected && o.index >= offset);
    const placeholder = def.formConfig?.placeholder || 'Choose an option';
    const items = () => [{
        text: escapeHtml(placeholder),
        panel: {columns: def.columns || 1},
        items: choices.map((o, i) => ({
            text: escapeHtml(i < offset ? placeholder : o.text),
            value: i, selected: o.selected, description: source(i)?.description,
            icon: /^[a-z0-9-]+$/i.test(source(i)?.icon || '') ? source(i).icon : undefined
        }))
    }];
    const name = def.label || select.name;
    const id = select.id;
    select.removeAttribute('id');
    select.hidden = true;
    const caption = document.createElement('span');
    function update() {
        const labels = selected().map(o => o.text);
        caption.textContent = labels.join(', ') || placeholder;
        const toggle = mount.querySelector('.navbar-dropdown-toggle');
        toggle.setAttribute('aria-label', name + ', ' + caption.textContent);
        toggle.classList.toggle('is-empty', !labels.length);
        if (!select.multiple) {
            mount.querySelectorAll('.navbar-dropdown-item').forEach((el, i) => {
                el.setAttribute('aria-current', String(choices[i].selected));
            });
        }
    }
    function commit() {
        update();
        select.dispatchEvent(new Event('input', {bubbles:true}));
        select.dispatchEvent(new Event('change', {bubbles:true}));
    }
    const nav = elements.navbar(mount, {
        collapsible:false, dropdown:'cards', multiSelect:select.multiple,
        tiles:def.formConfig?.tiles || 'neutral', items:items(),
        onSelectionChange(items) {
            const indices = new Set(items.map(item => item.value));
            choices.forEach((o, i) => { o.selected = indices.has(i); });
            commit();
        },
        onItemClick(item) {
            select.selectedIndex = item.value;
            commit();
            mount.querySelector('.navbar-dropdown-toggle').focus();
        }
    });
    function decorate() {
        mount.setAttribute('role', 'group');
        mount.setAttribute('aria-label', name);
        const toggle = mount.querySelector('.navbar-dropdown-toggle');
        toggle.id = id;
        toggle.disabled = select.disabled;
        toggle.firstChild.replaceWith(caption);
        if (select.required) mount.setAttribute('aria-label', name + ' (required)');
        mount.querySelectorAll('.navbar-dropdown-item').forEach((el, i) => {
            if (choices[i].disabled) {
                el.setAttribute('aria-disabled','true');
                el.tabIndex = -1;
                el.onclick = e => { e.preventDefault(); e.stopPropagation(); };
            }
        });
        update();
    }
    decorate();
    host.onkeydown = e => {
        if (e.key === 'Escape' && e.target.closest('.navbar')) e.stopPropagation();
        if (!['ArrowDown','ArrowUp','Home','End'].includes(e.key)) return;
        e.preventDefault();
        const toggle = mount.querySelector('.navbar-dropdown-toggle');
        if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
        const links = [...mount.querySelectorAll('.navbar-dropdown-item:not([aria-disabled])')];
        const i = links.indexOf(e.target);
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 :
            e.key === 'ArrowDown' ? (i + 1) % links.length : i <= 0 ? links.length - 1 : i - 1;
        links[next]?.focus();
    };
    return {
        getValue: () => select.multiple ? selected().map(o => value(o.index)) : value(select.selectedIndex),
        setValue(v) {
            const values = Array.isArray(v) ? v : [v];
            if (select.multiple) choices.forEach((o,i) => { o.selected = values.includes(value(i)); });
            else select.selectedIndex = Math.max(0, choices.findIndex((o,i) => values.includes(value(i))));
            nav.setItems(items());
            decorate();
        },
        destroy() {
            elements.destroy(mount);
            host.remove();
            select.hidden = false;
            select.id = id;
        }
    };
}

function masked(text, pattern) {
    const digits = text.replace(/\D/g,'');
    let index = 0, result = '';
    for (const token of pattern) {
        if (index >= digits.length) break;
        result += token === '#' ? digits[index++] : token;
    }
    return result;
}

export function enhanceInput(input, def, signal) {
    const group = input.closest('[data-field]');
    const config = def.formConfig || {};
    const mask = config.mask;
    if (mask && /^(text|tel)$/.test(input.type) && mask.includes('#') && !/\d/.test(mask)) {
        input.inputMode = 'numeric';
        const format = () => {
            const before = input.value.slice(0, input.selectionStart);
            const formatted = masked(input.value, mask);
            if (formatted === input.value) return;
            input.value = formatted;
            const pos = masked(before, mask).length;
            input.setSelectionRange(pos, pos);
        };
        input.addEventListener('input', e => { if (!e.isComposing) format(); }, {signal});
        input.addEventListener('compositionend', format, {signal});
        format();
    }
    if (input.type === 'password' && config.strength) {
        const box = document.createElement('div');
        box.className = 'dm-form-strength';
        const meter = document.createElement('meter');
        meter.max = 4;
        meter.setAttribute('aria-label','Password strength estimate');
        const text = document.createElement('span');
        text.setAttribute('aria-live','polite');
        box.append(meter, text);
        group.append(box);
        const update = () => {
            const v = input.value;
            const score = v.length < 8 ? 1 : 2 + Number(v.length >= 12) + Number(v.length >= 16 && new Set(v).size >= 8);
            meter.value = v ? score : 0;
            text.textContent = ['Enter a password','Short','Fair','Good length','Long and varied'][meter.value];
        };
        input.addEventListener('input',update,{signal});
        signal.addEventListener('abort',()=>box.remove(),{once:true});
        update();
    }
}

export function errorSummary(form) {
    const box = form.formElement?.querySelector('[data-error-summary]');
    if (!box) return;
    box.replaceChildren();
    box.hidden = !Object.keys(form.errors).length;
    if (box.hidden) return;
    const title = document.createElement('strong');
    title.textContent = 'Check the following fields';
    box.append(title);
    for (const [key, message] of Object.entries(form.errors)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = (form.schema[key]?.label || key) + ' - ' + message;
        button.onclick = () => form._focusControl(key)?.focus();
        box.append(button);
    }
}

// Keep an ordinary named input for native form readers. Forma returns the rows as an array.
export function repeatText(box, initial, signal) {
  const hidden = box.querySelector('input');
  const rows = box.querySelector('div');
  const add = box.querySelector('button');
  const inputs = () => Array.from(rows.querySelectorAll('input'));
  const getValue = () => inputs().map(input => input.value.trim()).filter(Boolean);
  function sync(notify = true) {
    hidden.value = getValue().join('\n');
    add.disabled = hidden.disabled || rows.childElementCount >= 20;
    inputs().forEach((input, i) => input.setAttribute('aria-label', box.getAttribute('aria-label') + ' ' + (i + 1)));
    if (notify) hidden.dispatchEvent(new Event('change', {bubbles:true}));
  }
  function append(value) {
    const row = document.createElement('div');
    row.className = 'dm-repeat-row';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = hidden.className;
    input.disabled = hidden.disabled;
    input.maxLength = 500;
    input.value = value;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn btn-secondary';
    remove.disabled = hidden.disabled;
    remove.textContent = 'Remove';
    remove.dataset.removeRow = '';
    row.append(input, remove);
    rows.append(row);
    return input;
  }
  function setValue(value) {
    rows.replaceChildren();
    const list = Array.isArray(value) ? value : String(value ?? '').split('\n');
    (list.length ? list : ['']).slice(0,20).forEach(append);
    sync(false);
  }
  setValue(initial);
  rows.addEventListener('click', event => {
    const remove = event.target.closest('[data-remove-row]');
    if (!remove) return;
    remove.parentElement.remove();
    sync();
    add.focus();
  }, {signal});
  rows.addEventListener('input', () => sync(), {signal});
  add.addEventListener('click', () => {
    append('').focus();
    sync();
  }, {signal});
  return {getValue, setValue};
}
