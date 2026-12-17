export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const control = key => find('[name="' + key + '"]');
    const status = find('.fl-result');
    const sample = find('code');
    const examples = {
        prompt: {
            title:'Rename project', message:'Choose a name your team will recognise.',
            confirmText:'Save name', inputLabel:'Project name', inputRequired:true,
            inputValue:'North Pier', busyText:'Saving…',
            validate: value => value.trim().length >= 3 || 'Use at least three characters.'
        },
        confirm: {
            title:'Remove North Pier?', message:'This example only removes a sample project.',
            danger:true, confirmText:'Remove', confirmPhrase:'North Pier', busyText:'Removing…'
        },
        alert: {title:'Export ready', message:'The sample report includes all three projects.', confirmText:'Done'}
    };
    function build() {
        const mode = control('mode').value;
        const fail = mode !== 'alert' && control('fail').checked;
        control('fail').disabled = mode === 'alert';
        const options = {...examples[mode], size:control('size').value, backdrop:control('backdrop').checked,
            backdropClose:control('close').checked, animation:control('motion').checked};
        const parts = Object.entries(options).map(([key,v]) => '    ' + key + ': ' + (typeof v === 'function'
            ? "value => value.trim().length >= 3 || 'Use at least three characters.'" : JSON.stringify(v)));
        if (mode !== 'alert') {
            let first = fail;
            options.beforeConfirm = async () => {
                await new Promise(resolve => setTimeout(resolve, 900));
                if (first) {
                    first = false;
                    return 'The first save failed. Try again.';
                }
            };
            parts.push('    beforeConfirm: async () => {\n        await new Promise(resolve => setTimeout(resolve, 900));' +
                (fail ? "\n        if (first) { first = false; return 'The first save failed. Try again.'; }" : '') + '\n    }');
        }
        find('.dialog-help').textContent = {
            prompt:'Try a two-letter name to see inline validation. Then enter a longer name to save.',
            confirm:'Type North Pier exactly to enable Remove. No data will be deleted.',
            alert:'Try Escape or the Done button and compare the returned values.'
        }[mode];
        sample.textContent = (fail ? 'let first = true;\n' : '') + 'const answer = await E.' + mode + '({\n' + parts.join(',\n') + '\n});';
        return {mode,options};
    }
    const controller = new AbortController();
    const {signal} = controller;
    root.addEventListener('change', () => { status.textContent = ''; build(); }, {signal});
    find('.dialog-open').addEventListener('click', async () => {
        const {mode,options} = build();
        const value = await E[mode](options);
        if (!signal.aborted) status.textContent = 'Returned ' + (JSON.stringify(value) ?? 'undefined');
    }, {signal});
    find('.dialog-copy').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(sample.textContent);
            status.textContent = 'Copied the example.';
        } catch { status.textContent = 'Select the code below to copy it.'; }
    }, {signal});
    build();
    return () => controller.abort();
}
