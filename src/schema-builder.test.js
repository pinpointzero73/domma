// The schema builder writes blueprint values into its own markup and hands the
// blueprint to F.create for the live preview.
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import Domma from './index.js';
import {SchemaBuilder} from './schema-builder.js';

let host, builder;
const build = (options = {}) => (builder = new SchemaBuilder(host, {autoSave: false, ...options}));

beforeEach(() => {
    localStorage.clear();
    document.body.replaceChildren();
    host = document.createElement('div');
    document.body.appendChild(host);
});

afterEach(() => builder?.destroy());

describe('Schema builder markup', () => {
    it('escapes an imported type and limits', () => {
        const attack = '"><img src=x onerror=alert(1)>';
        build({showPreview: false}).importBlueprint({
            a: {type: '<img src=x onerror=alert(1)>'},
            b: {type: 'string', minLength: attack, maxLength: attack},
            c: {type: 'number', min: attack, max: attack, step: attack},
            d: {type: 'date', min: attack, max: attack}
        });
        expect(host.querySelector('.sb-canvas img')).toBeNull();
        for (const index of [1, 2, 3]) {
            builder._selectField(index);
            expect(host.querySelector('.sb-editor img')).toBeNull();
        }
    });

    it('escapes a preview error', () => {
        const forms = Domma.forms.create;
        Domma.forms.create = () => { throw new Error('<img src=x onerror=alert(1)>'); };
        vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            build().addField('string', 0);
            expect(host.querySelector('.sb-preview-form img')).toBeNull();
            expect(host.querySelector('.sb-preview-form').textContent).toContain('<img');
        } finally {
            Domma.forms.create = forms;
            vi.restoreAllMocks();
        }
    });
});

describe('Schema builder fields', () => {
    it('stores date and datetime types the form renders as date inputs', () => {
        build().addField('date', 0).addField('datetime', 1);
        const blueprint = builder.getBlueprint();
        expect([blueprint.field0.type, blueprint.field1.type]).toEqual(['date', 'datetime']);
        const inputs = host.querySelectorAll('.sb-preview-form input');
        expect([inputs[0].type, inputs[1].type]).toEqual(['date', 'datetime-local']);
    });

    it('Test Submit reports a pass for a valid form', async () => {
        const alert = vi.spyOn(Domma.elements, 'alert').mockResolvedValue();
        build().addField('boolean', 0);
        builder._previewForm.handleSubmit();
        await Promise.resolve();
        expect(alert.mock.calls[0][0]).toContain('Validation Passed');
        alert.mockRestore();
    });

    it('edits an imported string option and adds one option per click', () => {
        build().importBlueprint({c: {type: 'select', options: ['red', 'green']}});
        builder._selectField(0);
        builder._selectField(0);
        const value = host.querySelector('.sb-option-value');
        expect(value.value).toBe('red');
        value.value = 'blue';
        value.dispatchEvent(new Event('input', {bubbles: true}));
        expect(builder.getFields()[0].options[0]).toEqual({value: 'blue', label: 'red'});
        host.querySelector('[data-action="add-option"]').click();
        expect(builder.getFields()[0].options).toHaveLength(3);
    });

    it('removes its Escape listener on destroy', () => {
        build();
        const toggle = vi.spyOn(builder, '_togglePreview');
        builder.destroy();
        document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
        expect(toggle).not.toHaveBeenCalled();
    });
});
