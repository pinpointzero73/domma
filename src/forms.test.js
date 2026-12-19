// src/forms.test.js
//
// The form layout contract, which is the part of Forma that fails silently.
//
// A form whose grid is not applied still renders: every field is present, every
// label is right, every value round-trips. It just stacks. There is no error to
// see and no assertion that a normal test would trip, which is how Domma CMS
// shipped three renderers that forwarded `layout` and `columns` to F.render for
// a single-step form and to nothing at all for a wizard - a multi-step form
// quietly ignored the grid it was configured with, in the admin preview as well
// as on the page, so the preview agreed with the bug.
//
// F.wizard spreads its options into the Forma it builds per step, so the route
// was always there. These tests are what says so out loud.

import {beforeEach, describe, expect, it} from 'vitest';
import Domma from './index.js';

const F = Domma.forms;
const T = Domma.models.types;

let host;

beforeEach(() => {
    document.body.replaceChildren();
    host = document.createElement('div');
    document.body.appendChild(host);
});

/** The rendered <form>, whatever wrapped it. */
const form = () => host.querySelector('form');

/** A field's wrapper, which is what carries the span class. */
const wrapper = (name) => form().querySelector(`[name="${name}"]`).closest('[data-field]');

// Mirrors the shape a CMS form arrives in: two single-column fields followed by
// ones the author marked full-width. `span` is already resolved to a number by
// the time it reaches Forma - 'full' is a CMS spelling, not one of Forma's.
const STEP_FIELDS = {
    forename: {type: T.string, label: 'Forename'},
    surname: {type: T.string, label: 'Surname'},
    email: {type: T.string, label: 'Email', formConfig: {span: 2}}
};

describe('grid layout on a single-step form', () => {
    it('puts the grid classes on the form and spans the fields that asked', () => {
        F.render(host, STEP_FIELDS, {}, {layout: 'grid', columns: 2});

        expect(form().className).toContain('grid');
        expect(form().className).toContain('grid-cols-2');
        expect(wrapper('email').className).toContain('col-span-2');
        expect(wrapper('forename').className).not.toContain('col-span-2');
    });

    it('stacks when no layout is asked for', () => {
        F.render(host, STEP_FIELDS, {}, {});
        expect(form().className).not.toContain('grid-cols-2');
    });
});

describe('grid layout through a wizard', () => {
    const steps = [{title: 'Step 1', fields: STEP_FIELDS}];

    // The regression. A wizard builds a Forma per step, and the step has to be
    // told what the form was configured with or it falls back to 'stacked'.
    it('reaches the step, exactly as it reaches a single-step form', () => {
        F.wizard(host, {schema: {steps}, layout: 'grid', columns: 2});

        expect(form().className).toContain('grid');
        expect(form().className).toContain('grid-cols-2');
        expect(wrapper('email').className).toContain('col-span-2');
        expect(wrapper('forename').className).not.toContain('col-span-2');
    });

    it('still stacks when the caller passes nothing, as it always did', () => {
        F.wizard(host, {schema: {steps}});
        expect(form().className).not.toContain('grid-cols-2');
    });

    // Documented on the option and worth pinning: a step can override the
    // wizard, so one step of a grid form can be a stacked one.
    it('lets a step override the wizard-wide layout', () => {
        F.wizard(host, {
            schema: {steps: [{title: 'Only', fields: STEP_FIELDS, layout: 'stacked'}]},
            layout: 'grid',
            columns: 2
        });

        expect(form().className).not.toContain('grid-cols-2');
    });
});

// ── A form with a date in it can be submitted ────────────────────────────────
//
// The regression this file exists to stop repeating: `{type: 'date'}` renders
// <input type="date">, which writes a STRING, while the model's type check
// accepted only a real Date. validate() therefore returned false on every
// submit with "Expected type date", and because the only symptom was a field
// error nobody had asked for, the button simply appeared to do nothing.

describe('a date field', () => {
    const FIELDS = {
        title: {type: 'string', label: 'Title', required: true},
        when:  {type: 'date',   label: 'Date received', required: true},
        until: {type: 'date',   label: 'Until'}
    };

    /** Type into a field the way a user does, so the model sees the write. */
    const type = (name, value) => {
        const el = form().querySelector(`[name="${name}"]`);
        el.value = value;
        el.dispatchEvent(new Event('change', {bubbles: true}));
    };

    it('renders as a date input', () => {
        F.render(host, FIELDS, {}, {});
        expect(form().querySelector('[name="when"]').type).toBe('date');
    });

    it('validates what that input writes back', () => {
        const instance = F.create(FIELDS, {}, {});
        instance.renderTo(host);

        type('title', 'Deposit');
        type('when', '2026-09-20');

        expect(instance.validate()).toBe(true);
        expect(instance.getData().when).toBe('2026-09-20');
    });

    it('lets an OPTIONAL date be left blank', () => {
        const instance = F.create(FIELDS, {}, {});
        instance.renderTo(host);

        type('title', 'Deposit');
        type('when', '2026-09-20');
        type('until', '');          // cleared, which writes '' and not null

        expect(instance.validate()).toBe(true);
    });

    it('still refuses a required date left blank', () => {
        const instance = F.create(FIELDS, {}, {});
        instance.renderTo(host);

        type('title', 'Deposit');

        expect(instance.validate()).toBe(false);
    });

    it('reaches onSubmit with the date in it', () => {
        let submitted = null;
        const instance = F.create(FIELDS, {}, {onSubmit: (data) => { submitted = data; }});
        instance.renderTo(host);

        type('title', 'Deposit');
        type('when', '2026-09-20');
        form().dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));

        expect(submitted).not.toBeNull();
        expect(submitted.when).toBe('2026-09-20');
    });
});

describe('required select with no value', () => {
    const SCHEMA = {
        status: {type: 'select', label: 'Status', required: true, options: [{value: 'a', label: 'A'}, {value: 'b', label: 'B'}]}
    };

    it('starts on a placeholder, not the first option', () => {
        F.render(host, SCHEMA, {}, {});
        const select = form().querySelector('[name="status"]');
        expect(select.value).toBe('');
        const first = select.options[0];
        expect(first.value).toBe('');
        expect(first.disabled).toBe(true);
    });

    it('is refused until something is picked', () => {
        const f = F.create(SCHEMA, {}, {});
        f.renderTo(host);
        expect(f.validate()).toBe(false);
    });

    it('shows a value it was given, with no placeholder', () => {
        F.render(host, SCHEMA, {status: 'b'}, {});
        const select = form().querySelector('[name="status"]');
        expect(select.value).toBe('b');
        expect([...select.options].some(o => o.value === '')).toBe(false);
    });
});

// ── The wizard and the component field types ─────────────────────────────────
//
// A wizard step used to read its values off the raw inputs, so a two-thumb
// slider collapsed to its last input and a dropzone's files became "" - and the
// step's Forma (and its components) was never destroyed, so each step left a
// dropzone's document drag guard behind.

describe('wizard with slider and dropzone fields', () => {
    const steps = () => [
        {title: 'One', fields: {
            p: {type: 'slider', min: 0, max: 100, default: [10, 90], formConfig: {range: true}},
            f: {type: 'dropzone'}
        }},
        {title: 'Two', fields: {note: {type: T.string, label: 'Note'}}}
    ];
    const E = Domma.elements;

    it('submits the pair and the files the components hold', async () => {
        let submitted = null;
        F.wizard(host, {schema: {steps: [steps()[0]]}, onSubmit: (data) => { submitted = data; }});
        const zone = host.querySelector('[data-dropzone-field="f"]');
        const pdf = new File(['x'], 'a.pdf');
        E.get(zone, 'dropzone').addFiles([pdf]);
        host.querySelector('.wizard-submit').click();
        await Promise.resolve();
        expect(submitted.p).toEqual([10, 90]);
        expect(submitted.f).toEqual([pdf]);
    });

    it('destroys a step\'s components when the step is left and when the wizard is destroyed', async () => {
        const {_guardState} = await import('./components/dropzone.js');
        const before = _guardState().zones;
        const wiz = F.wizard(host, {schema: {steps: steps()}});
        const zone = host.querySelector('[data-dropzone-field="f"]');
        const dz = E.get(zone, 'dropzone');
        expect(_guardState().zones).toBe(before + 1);
        host.querySelector('.wizard-next').click();
        expect(wiz.getCurrentStep()).toBe(1);
        expect(_guardState().zones).toBe(before);
        expect(E._instances.has(zone)).toBe(false);
        expect(dz._entries).toBeNull();
        expect(wiz.getStepData().p).toEqual([10, 90]);
        wiz.prevStep();
        expect(_guardState().zones).toBe(before + 1);
        wiz.destroy();
        expect(_guardState().zones).toBe(before);
        expect(host.querySelector('.wizard')).toBeNull();
    });
});

describe('wizard Previous keeps what was typed', () => {
    const steps = [
        {title: 'One', fields: {name: {type: T.string, label: 'Name'}}},
        {title: 'Two', fields: {note: {type: T.string, label: 'Note', required: true}}}
    ];
    const type = (name, value) => {
        const input = host.querySelector(`[name="${name}"]`);
        input.value = value;
        input.dispatchEvent(new Event('input', {bubbles: true}));
    };

    it('the Previous button saves the step being left, even unfinished', () => {
        const wiz = F.wizard(host, {schema: {steps}});
        type('name', 'Ann');
        host.querySelector('.wizard-next').click();
        type('note', 'half a thought');
        host.querySelector('.wizard-prev').click();
        expect(wiz.getCurrentStep()).toBe(0);
        expect(wiz.getStepData().note).toBe('half a thought');
        host.querySelector('.wizard-next').click();
        expect(host.querySelector('[name="note"]').value).toBe('half a thought');
    });

    it('prevStep() and goToStep() save it too', () => {
        const wiz = F.wizard(host, {schema: {steps}});
        wiz.goToStep(1);
        type('note', 'from code');
        wiz.prevStep();
        expect(wiz.getStepData().note).toBe('from code');
        type('name', 'Bo');
        wiz.goToStep(1);
        expect(wiz.getStepData().name).toBe('Bo');
    });
});

describe('Forma reset()', () => {
    it('a [data-action="reset"] button puts the fields back to their starting values', () => {
        const f = F.create({
            name: {type: T.string, label: 'Name', default: 'Ann'},
            vol: {type: 'slider', min: 0, max: 10, default: 4}
        }, {}, {});
        f.renderTo(host);
        const input = form().querySelector('[name="name"]');
        input.value = 'Bob';
        input.dispatchEvent(new Event('change', {bubbles: true}));
        Domma.elements.get(form().querySelector('[data-slider-field="vol"]'), 'range-slider').setValue(9);
        expect(f.getData()).toMatchObject({name: 'Bob', vol: 9});
        const btn = document.createElement('button');
        btn.setAttribute('data-action', 'reset');
        form().appendChild(btn);
        expect(() => btn.click()).not.toThrow();
        expect(f.getData()).toMatchObject({name: 'Ann', vol: 4});
        expect(input.value).toBe('Ann');
        expect(f._getFieldValueByName('vol')).toBe(4);
    });
});

describe('Navbar Card Dropdowns in forms', () => {
    const choices = [{value:0,label:'Zero'}, {value:2,label:'Two'}, {value:3,label:'Three', disabled:true}];
    const click = i => host.querySelectorAll('.navbar-dropdown-item')[i].click();
    const toggle = () => host.querySelector('.navbar-dropdown-toggle');

    it('uses a typed single key, including zero, and supports reset and replacement', () => {
        const f = F.create({role:{type:'card-dropdown',options:choices,required:true}});
        f.renderTo(host);
        expect(f.validate()).toBe(false);
        toggle().click();
        click(1);
        expect(f.getData().role).toBe(0);
        expect(f.validate()).toBe(true);
        expect(toggle().textContent).toContain('Zero');
        expect(new FormData(form()).get('role')).toBe('0');
        f.setData({role:2});
        expect(toggle().textContent).toContain('Two');
        f.reset();
        expect(f.validate()).toBe(false);
        f.destroy();
    });

    it('keeps multiple choices open until the bar is clicked and submits repeated keys', () => {
        const f = F.create({skills:{type:'multiselect',options:choices,required:true,formConfig:{dropdown:'cards'}}});
        f.renderTo(host);
        expect(f.validate()).toBe(false);
        toggle().click();
        click(0);
        click(1);
        click(2);
        expect(toggle().getAttribute('aria-expanded')).toBe('true');
        expect(f.handleSubmit().data.skills).toEqual([0,2]);
        expect(new FormData(form()).getAll('skills')).toEqual(['0','2']);
        toggle().click();
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
        f.setData({skills:[2]});
        expect(host.querySelectorAll('[aria-checked=true]')).toHaveLength(1);
        f.destroy();
    });

    it('does not interpret option labels as HTML or allow disabled controls', () => {
        const f = F.create({role:{type:'select',options:['<img src=x>'],formConfig:{dropdown:'cards',disabled:true}}});
        f.renderTo(host);
        expect(toggle().disabled).toBe(true);
        expect(host.querySelector('img')).toBeNull();
        expect(host.querySelectorAll('.dm-nc-title')[1].textContent).toBe('<img src=x>');
        f.destroy();
    });

    it('keeps multiple selections when navigating a wizard and rejects invalid next steps', () => {
        const w = F.wizard(host,{schema:{steps:[
            {title:'One',fields:{skills:{type:'card-dropdown',multiple:true,required:true,options:choices}}},
            {title:'Two',fields:{title:{type:'string',required:true}}}
        ]}});
        host.querySelector('.wizard-next').click();
        expect(host.querySelector('.wizard-next')).not.toBeNull();
        toggle().click();
        click(0);
        click(1);
        host.querySelector('.wizard-next').click();
        expect(w.getStepData().skills).toEqual([0,2]);
        host.querySelector('.wizard-prev').click();
        expect(host.querySelectorAll('[aria-checked=true]')).toHaveLength(2);
        w.destroy();
    });
});

describe('Form values and lifecycle', () => {
    it('isolates same-name forms, errors, focus and conditional controls', () => {
        const fields = {
            contact:{type:'boolean'},
            email:{type:'email',required:true,formConfig:{visibleWhen: values => values.contact}}
        };
        F.render(host,fields);
        const other = document.createElement('div');
        document.body.append(other);
        const f = F.create(fields,{}, {errorSummary:true});
        f.renderTo(other);
        expect(f.handleSubmit().data).not.toHaveProperty('email');
        other.querySelector('input').click();
        expect(f.handleSubmit().isValid).toBe(false);
        expect(host.querySelector('.has-error')).toBeNull();
        other.querySelector('[data-error-summary] button').click();
        expect(document.activeElement).toBe(other.querySelector('[name=email]'));
        expect(document.activeElement.getAttribute('aria-invalid')).toBe('true');
        other.querySelector('input').click();
        expect(f.validate()).toBe(true);
        expect(new FormData(f.formElement).has('email')).toBe(false);
    });

    it('retains explicit false and zero and updates native multiselect and checkbox groups', () => {
        const f = F.create({count:{type:'number',default:7}, flag:{type:'boolean',default:true},
            teams:{type:'multiselect',options:['a','b']}, codes:{type:'checkbox-group',options:['x','y']}},
        {count:0,flag:false});
        f.renderTo(host);
        f.setData({teams:['a','b'],codes:['x','y']});
        expect(f.handleSubmit().data).toEqual({count:0,flag:false,teams:['a','b'],codes:['x','y']});
        host.querySelector('[value=x]').click();
        expect(f.getData().codes).toEqual(['y']);
    });

    it('validates cross-field rules against current values without a change event', () => {
        const f = F.create({a:{}, b:{validate:(v,data) => v === data.a || 'Must match'}});
        f.renderTo(host);
        host.querySelector('[name=a]').value = 'a';
        host.querySelector('[name=b]').value = 'b';
        expect(f.validate()).toBe(false);
        host.querySelector('[name=b]').value = 'a';
        expect(f.handleSubmit()).toMatchObject({isValid:true,data:{a:'a',b:'a'}});
    });

    it('formats digits, checks completeness and updates the password meter', () => {
        const f = F.create({phone:{type:'tel',formConfig:{mask:'### ###'}},
            password:{type:'password',formConfig:{strength:true,reveal:true}}}, {}, {labelPosition:'floating'});
        f.renderTo(host);
        const phone = host.querySelector('[name=phone]');
        phone.value = '12x34';
        phone.dispatchEvent(new Event('input',{bubbles:true}));
        expect(phone.value).toBe('123 4');
        expect(f.validate()).toBe(false);
        f.setData({phone:'123456',password:'abcdefgh12345678'});
        expect(f.handleSubmit().data.phone).toBe('123 456');
        expect(host.querySelector('meter').value).toBe(4);
        f.reset();
        expect(host.querySelector('meter').value).toBe(0);
    });

    it('unbinds listeners when the same host is rendered again', () => {
        let submits = 0;
        const f = F.create({name:{}},{},{onSubmit:()=>submits++});
        f.renderTo(host);
        const old = form();
        f.renderTo(host);
        old.dispatchEvent(new Event('submit',{cancelable:true}));
        form().dispatchEvent(new Event('submit',{cancelable:true}));
        expect(submits).toBe(1);
    });
});

describe('Form reset and validation timing', () => {
    it('synchronises cards after native reset and discards a pending edit', async () => {
        const f = F.create({plan:{type:'card-dropdown',options:['free','pro'],required:true}});
        f.renderTo(host);
        f.setData({plan:'pro'});
        form().reset();
        await Promise.resolve();
        expect(f.validate()).toBe(false);
        expect(host.querySelector('.navbar-dropdown-toggle').textContent).toContain('Choose');
        f.destroy();
    });

    it('leaves submit-only errors hidden until submit and clears invalid fields on reset', () => {
        const f = F.create({email:{type:'email',required:true}},{},{validationMode:'submit',errorSummary:true});
        f.renderTo(host);
        const input = host.querySelector('input');
        input.value = 'bad';
        input.dispatchEvent(new Event('change',{bubbles:true}));
        input.dispatchEvent(new Event('blur'));
        expect(f.errors).toEqual({});
        expect(f.handleSubmit().isValid).toBe(false);
        f.reset();
        expect(f.errors).toEqual({});
        expect(f.getData().email).toBeNull();
    });

    it('keeps an error stable between pressing and releasing submit', () => {
        const f = F.create({name:{required:true}}, {}, {errorSummary:true});
        f.renderTo(host);
        f.validate();
        const button = host.querySelector('[type=submit]');
        const input = host.querySelector('input');
        input.value = 'Lee';
        button.dispatchEvent(new Event('pointerdown',{bubbles:true}));
        input.dispatchEvent(new Event('change',{bubbles:true}));
        input.dispatchEvent(new Event('blur'));
        expect(f.errors.name).toBeTruthy();
        button.dispatchEvent(new Event('pointerup',{bubbles:true}));
        button.click();
        expect(f.errors).toEqual({});
    });
});

it('round trips ratings and repeated text through a wizard step', () => {
    const fields = {guests:{type:'repeater', required:true}, score:{type:'rating',required:true}};
    const api = F.wizard(host, {schema:{steps:[{fields},{fields:STEP_FIELDS}]}});
    expect(api.validate()).toBe(false);
    host.querySelector('[data-repeat] input[type=text]').value = 'Ada';
    host.querySelector('[data-repeat] > button').click();
    host.querySelectorAll('[data-repeat] input[type=text]')[1].value = 'Jo';
    host.querySelector('[name=score][value="4"]').click();
    host.querySelector('.wizard-next').click();
    expect(api.getStepData()).toMatchObject({guests:['Ada','Jo'],score:'4'});
    host.querySelector('.wizard-prev').click();
    expect(host.querySelectorAll('[data-repeat] input[type=text]')[1].value).toBe('Jo');
    api.destroy();
});

describe('Blueprint fixes in forms', () => {
    const setVal = (name, value) => {
        const el = form().querySelector(`[name="${name}"]`);
        el.value = value;
        el.dispatchEvent(new Event('change', {bubbles: true}));
    };

    it('reads a null limit as no limit', () => {
        const f = F.create({n: {type: 'number', min: null, max: null}});
        f.renderTo(host);
        expect(form().querySelector('[name=n]').hasAttribute('min')).toBe(false);
        setVal('n', '5');
        expect(f.validate()).toBe(true);
    });

    it('accepts a string pattern, also beside a two-argument validator', () => {
        const f = F.create({code: {type: 'string', pattern: '^[A-Z]+$', validate: (v, all) => true}});
        f.renderTo(host);
        setVal('code', 'ABC');
        expect(f.validate()).toBe(true);
        setVal('code', 'abc');
        expect(f.validate()).toBe(false);
    });

    it('refuses an unticked required boolean', () => {
        const f = F.create({agree: {type: 'boolean', required: true, label: 'I agree'}});
        f.renderTo(host);
        expect(f.validate()).toBe(false);
        form().querySelector('[name=agree]').click();
        expect(f.validate()).toBe(true);
    });

    it('fails a validator only on false or a string, as the model does', () => {
        const f = F.create({
            a: {type: 'string', validate: () => undefined},
            b: {type: 'string', validate: () => 'too short'},
            c: {type: 'string', validate: () => false}
        }, {a: 'x', b: 'x', c: 'x'});
        f.renderTo(host);
        expect(f.validate()).toBe(false);
        expect(f.errors).toEqual({b: 'too short', c: 'Validation failed'});
    });

    it('refuses blank text for required and a fraction for an integer', () => {
        const f = F.create({n: {type: 'string', required: true}, q: {type: 'integer'}});
        f.renderTo(host);
        setVal('n', '   ');
        setVal('q', '1.5');
        expect(f.validate()).toBe(false);
        expect(Object.keys(f.errors)).toEqual(['n', 'q']);
    });

    it('keeps a numeric option selected when a wizard step is rendered again', () => {
        const options = [{value: 1, label: 'One'}, {value: 2, label: 'Two'}];
        const api = F.wizard(host, {schema: {steps: [
            {fields: {plan: {type: 'radio', options}, size: {type: 'select', options}, extras: {type: 'checkbox-group', options}}},
            {fields: STEP_FIELDS}
        ]}});
        host.querySelector('input[type=radio][value="2"]').click();
        setVal('size', '2');
        host.querySelector('input[type=checkbox][value="1"]').click();
        host.querySelector('.wizard-next').click();
        host.querySelector('.wizard-prev').click();
        expect(host.querySelector('input[type=radio]:checked').value).toBe('2');
        expect(host.querySelector('select').value).toBe('2');
        expect(host.querySelector('input[type=checkbox]:checked').value).toBe('1');
        api.destroy();
    });

    it('handles a field named after an Object.prototype member', () => {
        const f = F.create({valueOf: {type: 'string', required: true}});
        f.renderTo(host);
        expect(form().querySelector('[name=valueOf]').value).toBe('');
        setVal('valueOf', 'typed');
        expect(f.getData().valueOf).toBe('typed');
        expect(f.validate()).toBe(true);
    });

    it('reads top-level placeholder, help and disabled', () => {
        const f = F.create({name: {type: 'string', placeholder: 'Enter your name', help: 'Your legal name', disabled: true}});
        f.renderTo(host);
        const input = form().querySelector('[name=name]');
        expect(input.placeholder).toBe('Enter your name');
        expect(input.disabled).toBe(true);
        expect(form().querySelector('.form-helper-text').textContent).toBe('Your legal name');
    });

    it('getData() follows a required field that was cleared', () => {
        const f = F.create({name: {type: 'string', required: true}}, {name: 'Bob'});
        f.renderTo(host);
        setVal('name', '');
        expect(f.getData().name).toBe('');
    });

    it('Finish goes to a step that nextStep() skipped instead of submitting', async () => {
        let submitted = null;
        const api = F.wizard(host, {
            schema: {steps: [{fields: {name: {type: 'string', required: true}}}, {fields: {note: {type: 'string'}}}]},
            onSubmit: (data) => { submitted = data; }
        });
        api.nextStep();
        host.querySelector('.wizard-submit').click();
        await Promise.resolve();
        expect(submitted).toBeNull();
        expect(api.getCurrentStep()).toBe(0);
        expect(host.querySelector('.has-error [name=name]')).not.toBeNull();

        setVal('name', 'Ada');
        host.querySelector('.wizard-next').click();
        host.querySelector('.wizard-submit').click();
        await Promise.resolve();
        expect(submitted).toMatchObject({name: 'Ada'});
        api.destroy();
    });
});

describe('F.crud row buttons', () => {
    it('answer once, in their own table, and from the icon inside', async () => {
        const original = {http: Domma.http, confirm: Domma.elements.confirm};
        const asked = [];
        Domma.http = {get: async () => ({success: true, data: [{id: 1, name: 'row'}]})};
        Domma.elements.confirm = async (message) => { asked.push(message); return false; };
        try {
            host.innerHTML = '<div id="crud-a"></div><div id="crud-b"></div>';
            const a = F.crud({schema: {name: {}}, endpoint: '/a', tableSelector: '#crud-a'});
            const b = F.crud({schema: {name: {}}, endpoint: '/b', tableSelector: '#crud-b'});
            await a.loadData();
            await b.loadData();
            a.bindEvents();
            b.bindEvents();
            host.querySelector('#crud-a').innerHTML = '<button class="crud-delete-btn" data-id="1"><svg></svg>Delete</button>';
            host.querySelector('#crud-a svg').dispatchEvent(new Event('click', {bubbles: true}));
            await new Promise(resolve => setTimeout(resolve));
            expect(asked).toHaveLength(1);
        } finally {
            Domma.http = original.http;
            Domma.elements.confirm = original.confirm;
        }
    });
});
