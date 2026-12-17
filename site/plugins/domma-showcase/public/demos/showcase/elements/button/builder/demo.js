/** Build the preview and the copyable example from the same settings. */
export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const themes = 'ocean charcoal corporate forest sunset royal lemon silver christmas dreamy grayve mint unicorn wedding'
        .split(' ').flatMap(name => [name + '-light', name + '-dark']);
    const menus = {
        variant: 'primary secondary success warning danger info',
        appearance: 'solid outline soft ghost link raised',
        size: 'xs sm md lg xl',
        shape: 'standard pill icon-only full-width floating',
        icon: 'save none check download send star heart trash-2 plus settings',
        iconPosition: 'start end',
        behaviour: 'loading plain success error confirm toggle progress countdown split',
        theme: themes.join(' ')
    };
    for (const [key, values] of Object.entries(menus)) {
        const input = find(`[name="${key}"]`);
        for (const value of values.split(' ')) {
            const text = value.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
            input.add(new Option(key === 'size' ? value.toUpperCase() : text, value));
        }
    }
    find('[name=size]').value = 'md';
    const target = find('.bl-target');
    const status = find('.bl-status');
    const code = find('.bl-source code');
    const copy = find('.bl-copy');
    const controls = find('.bl-controls');
    const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
    let button, copyTimer;
    const actions = {
        loading: async () => { await new Promise(resolve => setTimeout(resolve, 1200)); },
        success: (event, btn) => { btn.success(); },
        error: (event, btn) => { btn.error(); },
        confirm: (event, btn) => { btn.success('Confirmed'); },
        countdown: (event, btn) => { btn.countdown(5); },
        progress: async (event, btn) => {
            for (let i = 0; i <= 100; i += 5) {
                if (!btn.element.isConnected) return;
                btn.progress(i);
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        },
        split: (event, btn) => { btn.success(); }
    };
    function render() {
        button?.destroy();
        const fields = Object.fromEntries([...controls.querySelectorAll('input,select')].map(el => [el.name, el.value]));
        const {variant, appearance, shape, size, icon, iconPosition, behaviour, badge, theme} = fields;
        const label = fields.label.trim() || 'Save changes';
        find('.bl-stage').className = 'bl-stage dm-theme-' + theme;
        const only = shape === 'icon-only';
        const shapeClass = {pill: 'btn-pill', 'icon-only': 'btn-icon', 'full-width': 'btn-block', floating: 'btn-floating'}[shape];
        const classes = ['btn', 'btn-' + variant, 'btn-' + appearance, 'btn-' + size, shapeClass].filter(Boolean).join(' ');
        const markup = `<button id="my-action" type="button" class="${classes}"${only ? ' aria-label="' + escape(label) + '"' : ''}>${only ? '' : escape(label)}</button>`;
        const el = document.createElement('button');
        el.type = 'button';
        el.className = classes;
        if (only) el.setAttribute('aria-label', label);
        else el.textContent = label;
        target.replaceChildren(el);
        const options = {};
        if (icon !== 'none' || only) {
            options.icon = icon === 'none' ? 'save' : icon;
            if (iconPosition === 'end') options.iconPosition = 'end';
        }
        if (badge) options.badge = badge;
        if (behaviour === 'confirm') options.confirm = 'Click again to confirm';
        if (behaviour === 'toggle') options.toggle = true;
        if (behaviour === 'split') {
            options.menu = [{text: 'Save a copy', value: 'copy', icon: 'copy'}, {text: 'Export', value: 'export', icon: 'download'}];
            options.onSelect = value => console.log(value);
        }
        if (actions[behaviour]) options.action = actions[behaviour];
        const pairs = Object.entries(options).map(([k, v]) =>
            '  ' + k + ': ' + (typeof v === 'function' ? v.toString() : JSON.stringify(v).replaceAll('<', '\\u003c')));
        code.textContent = markup + (pairs.length ? '\n<script>\nDomma.elements.button("#my-action", {\n' + pairs.join(',\n') + '\n});\n</script>' : '');
        status.textContent = behaviour === 'split' ? 'Try the arrow for more actions.' : 'Click the button to try it.';
        button = Domma.elements.button(el, {...options,
            onSelect: value => { status.textContent = value === 'copy' ? 'Save a copy selected' : 'Export selected'; },
            onChange: pressed => { status.textContent = pressed ? 'Pressed' : 'Released'; }
        });
        copy.textContent = 'Copy code';
    }
    const copyCode = async () => {
        try {
            if (!await Domma.utils.copyToClipboard(code.textContent)) throw new Error("Copy unavailable");
            copy.textContent = 'Copied';
        } catch {
            const range = document.createRange();
            range.selectNodeContents(code);
            window.getSelection().removeAllRanges();
            window.getSelection().addRange(range);
            copy.textContent = 'Copy the selection';
        }
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => { copy.textContent = 'Copy code'; }, 2000);
    };
    $(controls).on('input', render);
    $(copy).on('click', copyCode);
    render();
    return () => {
        clearTimeout(copyTimer);
        $(controls).off('input', render);
        $(copy).off('click', copyCode);
        button.destroy();
    };
}
