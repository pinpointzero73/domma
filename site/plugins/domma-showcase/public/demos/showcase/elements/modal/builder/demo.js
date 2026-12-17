function editWorkspace(options, fail, guard, report) {
    const label = document.createElement('label');
    label.textContent = 'Workspace name';
    const name = document.createElement('input');
    name.className = 'form-input';
    name.value = 'North Pier';
    name.maxLength = 60;
    label.append(name);
    let initial = name.value;
    const modal = E.modal({
        ...options, title:'Edit workspace', content:label,
        onBeforeClose: () => !guard || name.value === initial || E.confirm('Discard your changes?', {
            title:'Unsaved changes', danger:true, confirmText:'Discard', cancelText:'Keep editing'
        }),
        errorText:'The sample save failed. Your edits are still here. Try again.',
        buttons:[
            {text:'Cancel'},
            {text:'Save', variant:'primary', busyText:'Saving…', action:async () => {
                const value = name.value.trim();
                if (!value) {
                    name.setCustomValidity('Enter a workspace name.');
                    name.reportValidity();
                    name.oninput = () => name.setCustomValidity('');
                    return false;
                }
                name.readOnly = true;
                try {
                    await new Promise(resolve => setTimeout(resolve, 850));
                    if (fail) { fail = false; throw Error('Simulated failure'); }
                    initial = name.value;
                    report('Saved ' + value);
                } finally { name.readOnly = false; }
            }}
        ],
        onClosed: panel => panel.destroy()
    });
    return modal.open();
}

export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const control = key => find('[name="' + key + '"]');
    const report = text => { find('.fl-result').textContent = text; };
    let active;
    const code = find('code');
    function build() {
        const options = {size:control('width').value, animation:control('animation').value,
            resizable:control('resize').checked, backdropClose:control('outside').checked};
        const args = [options,control('fail').checked,control('guard').checked];
        code.textContent = editWorkspace.toString() + '\n\neditWorkspace(' + args.map(v => JSON.stringify(v,null,2)).join(', ') + ', console.log);';
        return args;
    }
    const controller = new AbortController();
    const {signal} = controller;
    root.addEventListener('change', build, {signal});
    find('.launch').addEventListener('click', () => {
        if (active?.isOpen()) return;
        report('');
        active = editWorkspace(...build(),report);
    }, {signal});
    find('.copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(code.textContent); report('Copied the example.'); }
        catch { report('Select the code below to copy it.'); }
    }, {signal});
    build();
    return () => { controller.abort(); active?.destroy(); };
}
