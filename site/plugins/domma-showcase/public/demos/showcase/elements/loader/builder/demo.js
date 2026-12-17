function example(root, options, report) {
    const [button, host, results] = root.children;
    const loader = E.loader(host, {type:options.type, visible:false, text:'Preparing report'});
    let placeholder;
    let disposed = false;
    button.onclick = async () => {
        button.disabled = true;
        if (options.skeleton) placeholder = E.skeleton(results, {type:'list', count:2});
        async function prepare() {
            for (let n = 0; n <= 100 && !disposed; n += 20) {
                if (options.progress) loader.setProgress(n);
                await new Promise(resolve => setTimeout(resolve, 220));
            }
            if (options.fail) throw Error('Try loading the report again.');
        }
        try {
            await loader.track(prepare());
            if (disposed) return;
            placeholder?.remove();
            results.textContent = 'Report ready. 24 projects reviewed.';
            report('Complete.');
        } catch (error) {
            if (disposed) return;
            placeholder?.remove();
            report(error.message);
        } finally { button.disabled = false; }
    };
    return () => { disposed = true; placeholder?.remove(); loader.destroy(); };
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
