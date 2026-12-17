function workspace(root, options, pills, lazy, fail, report) {
    const sections = [
        ['Overview', 'The autumn release is ready for review. Two tasks are still open.'],
        ['Activity', 'Maya added a proof and Joel approved the updated copy.'],
        ['Team members', 'Three editors and one reviewer have access.'],
        ['Billing', 'Only the workspace owner can view invoices.'],
        ['Notifications', 'Daily summaries arrive at 09:00 on weekdays.'],
        ['Integrations', 'Calendar and file sharing are connected.'],
        ['Access control', 'Guest links expire after seven days.'],
        ['Version history', 'The latest snapshot includes the new landing page.']
    ];
    root.className = 'workspace tabs' + (pills ? ' tabs-pills' : '');
    const list = document.createElement('div');
    list.className = 'tab-list';
    list.setAttribute('aria-label', 'Workspace');
    const content = document.createElement('div');
    content.className = 'tab-content';
    root.replaceChildren(list, content);
    sections.forEach(([name, text]) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'tab-item';
        tab.dataset.tab = name;
        tab.disabled = name === 'Billing';
        tab.textContent = name;
        list.append(tab);
        const panel = document.createElement('div');
        panel.className = 'tab-panel';
        if (!lazy) panel.textContent = text;
        content.append(panel);
    });
    const describe = index => report('Viewing ' + sections[index][0]);
    const tabs = E.tabs(root, {
        ...options,
        onChange: ({index}) => describe(index),
        load: lazy ? async ({index, signal}) => {
            await new Promise((resolve, reject) => {
                const timer = setTimeout(resolve, 450);
                signal.addEventListener('abort', () => {
                    clearTimeout(timer);
                    reject(signal.reason);
                }, {once:true});
            });
            if (fail) { fail = false; throw Error('Sample failure'); }
            return sections[index][1];
        } : undefined
    });
    describe(tabs.getActive());
    return tabs;
}

export function mount(root) {
    const find = selector => root.querySelector(selector);
    const fields = Object.fromEntries([...root.querySelectorAll('[name]')].map(el => [el.name,el]));
    const report = text => { find('.fl-result').textContent = text; };
    const controller = new AbortController();
    const {signal} = controller;
    let tabs;
    function build() {
        tabs?.destroy();
        fields.fail.disabled = !fields.lazy.checked;
        const layout = fields.layout.value;
        const options = {
            overflow:layout === 'wrap' ? 'wrap' : 'scroll',
            orientation:layout === 'vertical' ? 'vertical' : 'horizontal',
            activation:fields.activation.value,
            storageKey:fields.remember.checked ? 'domma:showcase:tabs' : undefined
        };
        const args = [options, fields.pills.checked, fields.lazy.checked, fields.fail.checked];
        tabs = workspace(find('.workspace'), ...args, report);
        find('code').textContent = workspace.toString() + '\n\nworkspace(document.querySelector(".workspace"), '
            + args.map(v => JSON.stringify(v,null,2)).join(', ') + ', console.log);';
    }
    find('.fl-options').addEventListener('change', build, {signal});
    find('.rebuild').addEventListener('click', build, {signal});
    find('.next').addEventListener('click', () => tabs.next(), {signal});
    find('.prev').addEventListener('click', () => tabs.prev(), {signal});
    find('.copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(find('code').textContent); report('Copied the example.'); }
        catch { report('Select the code below to copy it.'); }
    }, {signal});
    build();
    return () => { controller.abort(); tabs.destroy(); };
}
