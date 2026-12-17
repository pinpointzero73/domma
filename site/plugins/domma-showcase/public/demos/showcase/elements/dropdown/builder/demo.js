function createMenu(button, options, report) {
    return E.dropdown(button, {
        ...options,
        items: [
            {label:'Engineering', submenu:['Cloud', 'Security', 'Web development']},
            {label:'Design', submenu:['Research', 'Typography', 'Accessibility']},
            'Product news', 'Events', {label:'Private beta', disabled:true}
        ],
        onSelect: ({value, values}) => report(values ? values.join(', ') || 'No topics selected' : value)
    });
}

function settings(controls) {
    return {position:controls.position.value, searchable:controls.search.checked,
        multiple:controls.multiple.checked, closeOnSelect:!controls.stay.checked};
}

export function mount(root) {
    const find = selector => root.querySelector(selector);
    const controls = Object.fromEntries([...root.querySelectorAll('[name]')].map(el => [el.name, el]));
    const button = find('.launch');
    const code = find('code');
    const report = text => { find('.fl-result').textContent = text; };
    const controller = new AbortController();
    const {signal} = controller;
    let active;
    function build() {
        active?.destroy();
        const options = settings(controls);
        active = createMenu(button,options,report);
        report('Ready');
        code.textContent = createMenu.toString() + '\n\ncreateMenu(document.querySelector(".launch"), '
            + JSON.stringify(options,null,2) + ', console.log);';
    }
    root.addEventListener('change', build, {signal});
    find('.reset')?.addEventListener('click', () => {
        active.clearSelection();
        report('No topics selected');
    }, {signal});
    find('.copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(code.textContent); report('Copied the example.'); }
        catch { report('Select the code below to copy it.'); }
    }, {signal});
    build();
    return () => { controller.abort(); button.onclick = null; active.destroy(); };
}
