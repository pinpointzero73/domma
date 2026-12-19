# Blueprint fixes

🔒 **Security**

*   Schema Builder: an imported blueprint's type, limits and preview errors are shown as text, not markup.
*   Table CSV export: text starting with `=`, `+`, `-`, `@`, tab or carriage return gets a leading `'`, so a spreadsheet does not run it as a formula. Numbers are unchanged.

🐛 **Models and forms**

*   `min`, `max`, `minLength` and `maxLength` set to `null` mean no limit.
*   `pattern` may be a string as well as a RegExp. A pattern with the `g` or `y` flag validates the same every time. An invalid pattern fails with "Invalid pattern".
*   `required` refuses blank text, an empty array and an unticked `boolean` checkbox.
*   `integer` refuses fractions. `number` refuses `Infinity`.
*   A form's `validate` now follows the model: only `false` or a string fails. Validators are synchronous; the Blueprints guide no longer shows `async` ones.
*   `Model.reset()` restores the starting values without validating them. Array and object defaults are copied per model.
*   Fields named after `Object.prototype` members (`valueOf`, `constructor`) work. `model.set({...})` takes own keys only and ignores `__proto__`.
*   Select, radio and checkbox options with numeric values stay selected when a form is rendered again.
*   Top-level `placeholder`, `help` and `disabled` are read, as documented.
*   `form.getData()` follows a field the model refused, such as a cleared required field.
*   A wizard's Finish validates every step and opens the first invalid one.
*   `F.crud` edit and delete buttons answer once, inside their own table, including a click on the icon.

🛠 **Schema Builder**

*   Date and Date & Time fields store `date` and `datetime`. Test Submit reports a pass. String options can be edited. Listeners no longer pile up.

<!-- website -->

<p>Blueprint fixes: safer Schema Builder and CSV export, steadier validation in models and forms, and wizards that check every step.</p>
