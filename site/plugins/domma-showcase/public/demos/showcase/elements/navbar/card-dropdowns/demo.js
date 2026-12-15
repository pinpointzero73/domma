/** Explore components, then choose several topics without leaving the page. */
export function mount(root) {
    const output = root.querySelector('.catalogue-topics');
    const show = items => { output.textContent = items.map(item => item.text).join(', ') || 'None'; };
    const nav = Domma.elements.navbar(root.querySelector('.catalogue-nav'), {
        brand: {text: 'Domma JS'},
        dropdown: 'cards',
        morph: true,
        items: [
            {
                text: 'Explore',
                panel: {
                    heading: 'Components',
                    columns: 2,
                    chipsLabel: 'Quick links',
                    feature: {
                        eyebrow: 'In focus',
                        title: 'Build a command palette',
                        points: ['Search actions', 'Navigate by keyboard'],
                        button: {text: 'Try the demo', url: '/showcase/elements/command-palette'}
                    }
                },
                items: [
                    {text: 'Cards', icon: 'layout', description: 'Group related content', url: '/showcase/elements/card'},
                    {text: 'Forms', icon: 'sliders', description: 'Collect user input', url: '/showcase/elements/forms'},
                    {text: 'Dialogs', icon: 'layers', description: 'Confirm a decision', url: '/showcase/elements/dialog'},
                    {text: 'Avatars', icon: 'user', description: 'Represent people', url: '/showcase/elements/avatar'},
                    {text: 'Tabs', chip: true, url: '/showcase/elements/tabs'},
                    {text: 'Badges', chip: true, url: '/showcase/elements/badge'}
                ]
            },
            {
                text: 'Topics',
                multiSelect: true,
                panel: {heading: 'Choose any topics', columns: 2},
                items: [
                    {text: 'Layout', value: 'layout', icon: 'grid', selected: true},
                    {text: 'Forms', value: 'forms', icon: 'sliders'},
                    {text: 'Navigation', value: 'nav', icon: 'map'},
                    {text: 'Themes', value: 'themes', icon: 'palette'}
                ]
            }
        ],
        onSelectionChange: show
    });
    show(nav.getSelectedItems());
    return () => nav.destroy();
}
