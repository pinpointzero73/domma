function createMenu(button, options, report) {
    const menu = E.contextMenu(button, {
        ...options,
        items: [
            {label:'Preview'},
            {label:'Export', submenu:[
                {label:'PDF'},
                {label:'Image', submenu:[{label:'PNG'}, {label:'JPEG'}, {label:'WebP'}]}
            ]},
            {type:'divider'}, {label:'Duplicate'}, {label:'Archive', disabled:true}
        ],
        onSelect: item => report('Selected ' + item.label)
    });
    button.onclick = () => {
        const rect = button.getBoundingClientRect();
        menu.open(rect.left, rect.bottom, button);
    };
    return menu;
}

function settings(controls) {
    return {density:controls.compact.checked ? 'compact' : 'comfortable',
        closeOnSelect:!controls.stay.checked, flip:controls.flip.checked, typeahead:controls.typeahead.checked};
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
