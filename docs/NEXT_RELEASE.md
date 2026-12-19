# Reactive template upgrades

✨ **domma-reactive 1.4.0**

*   Expressions understand optional chaining (`a?.b`) and nullish defaults (`a ?? 'none'`).
*   `{{#each}}`, `{{#unless}}` and `{{#with}}` take an `{{else}}` block for the empty case.
*   Compiled templates read unquoted attribute values the way HTML does. Mixed text inside `<textarea>` and `<option>` stays live.
*   Keyed lists move only the rows that must, so focus and scroll survive a reorder.
*   `isReactive` is exported, with types. Key enumeration on tracked objects is now reactive.
*   See the [domma-reactive 1.4.0 notes](https://github.com/pinpointzero73/domma-reactive/blob/v1.4.0/CHANGELOG.md).

<!-- website -->

<p>Domma is now built against domma-reactive 1.4.0. Templates gain optional chaining, nullish defaults and else blocks, unquoted attributes work as in HTML, and keyed lists reorder with fewer DOM moves.</p>
