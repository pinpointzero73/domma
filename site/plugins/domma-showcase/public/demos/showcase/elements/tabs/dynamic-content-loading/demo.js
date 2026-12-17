export function mount(root) {
    const tabs = E.tabs(root.querySelector('#dynamic-tabs'), {
        load: async ({index, signal}) => {
            if (index === 0) return;
            await new Promise((resolve, reject) => {
                const timer = setTimeout(resolve, 800);
                signal.addEventListener('abort', () => {
                    clearTimeout(timer);
                    reject(signal.reason);
                }, {once:true});
            });
            return 'Content for tab ' + (index + 1) + ', loaded on first visit at ' + D().format('HH:mm:ss');
        }
    });
    return () => tabs.destroy();
}
