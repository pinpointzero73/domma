function example(root, options, report) {
    const links = [{text:'Overview',section:'overview',url:'#overview'},
        {text:'Reports',section:'reports',url:'#reports'}];
    const side = E.sidebar(root.lastElementChild, {fixed:false, collapsible:false,
        variant:options.variant, favourites:options.favourites, revealActive:options.revealActive,
        favouritesKey:options.remember ? 'sample-sections' : null,
        items:[{text:'Project',items:links},{text:'Settings',section:'settings',url:'#settings'}],
        activeSection:'overview'});
    const nav = E.navbar(root.firstElementChild, {items:links.map(link => ({...link})), fixed:false});
    function select(event) {
        const link = event.target.closest('a');
        if (!link) return;
        event.preventDefault();
        const key = link.hash.slice(1);
        side.setActive(key);
        nav.setActive(links.findIndex(item => item.section === key));
        report('Current section is ' + key + '.');
    }
    root.addEventListener('click', select);
    return () => { root.removeEventListener('click', select); side.destroy(); nav.destroy(); };
}

export function mount(root) {
    const find = selector => root.querySelector(selector);
    const report = text => { find('.fl-result').textContent = text; };
    const controller = new AbortController();
    const {signal} = controller;
    const template = find('.sample').cloneNode(true);
    let dispose;
    function build() {
        dispose?.();
        find('.sample').replaceWith(template.cloneNode(true));
        const options = Object.fromEntries([...root.querySelectorAll('.fl-options [name]')].map(field =>
            [field.name, field.type === 'checkbox' ? field.checked : field.value]));
        report('');
        dispose = example(find('.sample'), options, report);
        find('code').textContent = template.outerHTML + '\n<script>\n' + example.toString()
            + '\nexample(document.querySelector(".sample"), ' + JSON.stringify(options, null, 2) + ', console.log);\n</script>';
    }
    find('.fl-options').addEventListener('change', build, {signal});
    find('.copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(find('code').textContent); report('Copied the example.'); }
        catch { report('Select the code below to copy it.'); }
    }, {signal});
    build();
    return () => { controller.abort(); dispose?.(); };
}
