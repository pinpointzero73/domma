function example(button, options, fail, report) {
    const hint = E.tooltip(button, {
        ...options,
        loadingText:'Checking delivery…',
        errorText:'Estimate unavailable. Reopen to retry.',
        load: async ({signal}) => {
            await new Promise(resolve => setTimeout(resolve, 450));
            if (signal.aborted) return '';
            if (fail) { fail = false; throw Error('Sample failure'); }
            return 'Standard delivery takes 2 to 3 working days.';
        },
        onShow: () => report('Estimate open'),
        onHide: () => report('Estimate closed')
    });
    return () => hint.destroy();
}

function settings(fields) {
    return [{position:fields.position.value, trigger:fields.trigger.value,
        touch:fields.touch.checked && fields.trigger.value === 'hover',
        delay:{show:Number(fields.show.value), hide:Number(fields.hide.value)}}, fields.fail.checked];
}

export function mount(root) {
    const find = selector => root.querySelector(selector);
    const fields = Object.fromEntries([...root.querySelectorAll('[name]')].map(el => [el.name,el]));
    const report = text => { find('.fl-result').textContent = text; };
    const controller = new AbortController();
    const {signal} = controller;
    let dispose;
    function build() {
        dispose?.();
        if (fields.touch) fields.touch.disabled = fields.trigger.value !== 'hover';
        const args = settings(fields);
        dispose = example(find('.launch'), ...args, report);
        report('Ready');
        find('code').textContent = example.toString() + '\n\nexample(document.querySelector(".launch"), '
            + args.map(v => JSON.stringify(v,null,2)).join(', ') + ', console.log);';
    }
    find('.fl-options').addEventListener('change', build, {signal});
    find('.copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(find('code').textContent); report('Copied the example.'); }
        catch { report('Select the code below to copy it.'); }
    }, {signal});
    build();
    return () => { controller.abort(); dispose(); };
}
