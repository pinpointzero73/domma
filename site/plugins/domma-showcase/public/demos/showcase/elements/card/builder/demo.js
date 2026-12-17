function example(root, options, report) {
    const panels = [...root.children].map((host, i) => {
        let version = 1;
        const name = ['Open projects','Recent activity'][i];
        return E.card(host, {...options, title:name, content:'Snapshot 1',
            actions:[{label:'Refresh', onClick:card => {
                card.setContent('Snapshot ' + (++version));
                report(name + ' updated.');
            }}]});
    });
    return () => panels.forEach(panel => panel.destroy());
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
