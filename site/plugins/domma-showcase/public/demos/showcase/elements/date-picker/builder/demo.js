function example(root, options, report) {
    const [dates, time] = root.querySelectorAll('input');
    const labels = {
        'fr-FR':{today:"Aujourd’hui", clear:'Effacer', month:'Mois', year:'Année',
            previous:'Mois précédent', next:'Mois suivant', choose:'Choisir une date'},
        'de-DE':{today:'Heute', clear:'Löschen', month:'Monat', year:'Jahr',
            previous:'Vorheriger Monat', next:'Nächster Monat', choose:'Datum auswählen'}
    };
    const start = new Date();
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const iso = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'),
        String(date.getDate()).padStart(2,'0')].join('-');
    const picker = E.datePicker(dates, {range:options.range, locale:options.locale,
        labels:labels[options.locale], presets:options.presets && options.range ?
            [{label:({'en-GB':'7 days','fr-FR':'7 jours','de-DE':'7 Tage'})[options.locale], start:iso(start), end:iso(end)}] : [],
        onChange:() => report(dates.value || 'Cleared')});
    const clock = E.timePicker(time, {step:Number(options.step)*60, min:'08:00', max:'18:00',
        value:'09:00', presets:options.presets ? ['09:00','12:00','15:00'] : [],
        onChange:value => report('Local time ' + value)});
    return () => { picker.destroy(); clock.destroy(); };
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
