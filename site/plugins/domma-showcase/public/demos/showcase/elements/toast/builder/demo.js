function example(root, options, report) {
    const active = new Set();
    const settings = {maxToasts:2, queue:options.queue, position:options.position,
        duration:options.sticky ? 0 : 5000, onClose: toast => active.delete(toast)};
    const [upload, archive] = root.querySelectorAll('button');
    let timer;
    upload.onclick = () => {
        clearInterval(timer);
        let progress = 0;
        const task = E.toast('Uploading', {...settings, progress, duration:0});
        active.add(task);
        timer = setInterval(() => {
            task.setProgress(progress += 20);
            if (progress === 100) {
                clearInterval(timer);
                task.close();
                for (let i = 1; i <= 4; i++) {
                    active.add(E.toast.success('File ' + i + ' saved', {...settings,
                        groupKey:options.group ? 'sample-uploads' : undefined}));
                }
                report('Four files saved.');
            }
        }, 200);
    };
    archive.onclick = () => {
        archive.disabled = true;
        report('Draft archived.');
        active.add(E.toast('Draft archived', {...settings,
            action:{label:'Undo', onClick:() => report('Draft restored.')},
            onClose:toast => { active.delete(toast); archive.disabled = false; }}));
    };
    return () => { clearInterval(timer); active.forEach(t => t.destroy()); };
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
