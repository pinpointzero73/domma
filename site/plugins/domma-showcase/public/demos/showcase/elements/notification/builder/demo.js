function example(root, options, report) {
    const [preview, send, close] = root.querySelectorAll('button');
    const title = 'Export ready';
    const body = 'Your report is ready to download.';
    let current;
    close.onclick = () => { current?.close(); report('Closed.'); };
    preview.onclick = () => {
        current?.close();
        current = E.toast(body, {title, duration:options.requireInteraction ? 0 : 5000});
        report('In-page preview.');
    };
    send.onclick = () => {
        current?.close();
        current = E.notify(title, {...options, body, requestPermission:false,
            onShow:() => report('Desktop notification shown.'),
            onError:() => report(options.fallback ? 'Using the in-page fallback.' : 'Desktop unavailable.')});
    };
    return () => current?.close();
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
