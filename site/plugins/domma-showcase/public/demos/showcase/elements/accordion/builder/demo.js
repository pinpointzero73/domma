function project(root, options, lazy, fail, report) {
    function section(key, title, body) {
        const item = document.createElement('div');
        item.className = 'accordion-item';
        const header = document.createElement('button');
        header.type = 'button';
        header.className = 'accordion-header';
        header.dataset.accordionKey = key;
        const icon = document.createElement('span');
        icon.className = 'accordion-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = '⌄';
        header.append(title, icon);
        const panel = document.createElement('div');
        panel.className = 'accordion-body';
        const content = document.createElement('div');
        content.className = 'accordion-content';
        content.append(body);
        panel.append(content);
        item.append(header, panel);
        return item;
    }
    const access = document.createElement('div');
    access.className = 'accordion';
    access.append(
        section('editors', 'Editors', 'Maya and Joel can make changes.'),
        section('guests', 'Guests', 'Guests can view shared pages for seven days.')
    );
    const activity = 'Maya approved the cover. Joel uploaded the final proof.';
    const titles = ['Project brief', 'Access', 'Activity'];
    root.className = 'project accordion';
    root.replaceChildren(
        section('brief', titles[0], 'Prepare the autumn catalogue for print. The final proof is due on Friday.'),
        section('access', titles[1], access),
        section('activity', titles[2], lazy ? '' : activity)
    );
    const nested = E.accordion(access, {animation:options.animation, animationDuration:options.animationDuration});
    const outer = E.accordion(root, {
        ...options,
        load: lazy ? async ({index, signal}) => {
            if (index !== 2) return;
            await new Promise((resolve, reject) => {
                const timer = setTimeout(resolve, 750);
                signal.addEventListener('abort', () => {
                    clearTimeout(timer);
                    reject(signal.reason);
                }, {once:true});
            });
            if (fail) { fail = false; throw Error('Sample failure'); }
            return activity;
        } : undefined
    });
    function update() {
        const names = outer.getOpen().map(i => titles[i]);
        report(names.length ? 'Open sections · ' + names.join(', ') : 'All sections closed');
    }
    root.addEventListener('click', update);
    outer.on('change', update);
    update();
    return () => {
        root.removeEventListener('click', update);
        nested.destroy();
        outer.destroy();
    };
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
        fields.fail.disabled = !fields.lazy.checked;
        const options = {
            activeIndex:0,
            allowMultiple:fields.mode.value === 'multi',
            animation:fields.speed.value !== '0',
            animationDuration:Number(fields.speed.value),
            controls:fields.controls.checked,
            storageKey:fields.remember.checked ? 'domma:showcase:accordion' : undefined
        };
        const args = [options, fields.lazy.checked, fields.fail.checked];
        dispose = project(find('.project'), ...args, report);
        find('code').textContent = project.toString() + '\n\nproject(document.querySelector(".project"), '
            + args.map(v => JSON.stringify(v,null,2)).join(', ') + ', console.log);';
    }
    find('.fl-options').addEventListener('change', build, {signal});
    find('.rebuild').addEventListener('click', build, {signal});
    find('.copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(find('code').textContent); report('Copied the example.'); }
        catch { report('Select the code below to copy it.'); }
    }, {signal});
    build();
    return () => { controller.abort(); dispose(); };
}
