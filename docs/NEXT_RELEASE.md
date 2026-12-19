# Reactive security and binding fixes

🔒 **domma-reactive 1.3.4**

*   Security: data shown through a `{{> partial}}` or `{{{triple}}}` is no longer read again as template, so it cannot emit another field unescaped. Plain paths refuse `__proto__`, `constructor` and `prototype`.
*   Number inputs bound with `data-model` keep decimals such as `1.05`.
*   An effect that writes what it reads stops after 100 flushes with a warning instead of freezing the page.
*   `{{x}}` inside `<textarea>`, `<option>` and after a bare `<` now updates. Entities such as `&eacute;` in bound attributes stay decoded.
*   `data-bind-class` accepts an object or an array. `computed(fn, {onNotify})` now fires, so a model's `onChange` runs once per changed flush.
*   See the [domma-reactive 1.3.4 notes](https://github.com/pinpointzero73/domma-reactive/blob/v1.3.4/CHANGELOG.md).

<!-- website -->

<p>Domma is now built against domma-reactive 1.3.4, a security and bug-fix release. Data shown through partials can no longer be re-read as template, number inputs keep decimals, runaway effects stop with a warning, and textarea, option and class bindings behave as documented.</p>
