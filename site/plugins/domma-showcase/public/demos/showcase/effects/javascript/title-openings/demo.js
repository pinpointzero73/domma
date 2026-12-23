export function mount(root) {
    const stage = root.querySelector('.opening-preview');
    const input = root.querySelector('input');
    const status = root.querySelector('[role=status]');
    const buttons = root.querySelectorAll('[data-style]');
    let effect;
    function play(event) {
        const button = event.currentTarget;
        effect?.destroy();
        for (const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button));
        const text = input.value.trim() || 'Dearly Told';
        stage.querySelector('span').textContent = text;
        status.textContent = button.textContent;
        effect = Domma.effects.opening(stage, {
            style: button.dataset.style,
            text,
            onComplete() {
                status.textContent = window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'Reduced motion is on. The title is shown without animation.'
                    : 'Choose any opening to play again.';
            }
        });
    }
    for (const button of buttons) button.addEventListener('click', play);
    return () => {
        effect?.destroy();
        for (const button of buttons) button.removeEventListener('click', play);
    };
}
