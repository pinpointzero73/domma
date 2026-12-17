---
title: Form Generation
description: "Build forms with Card Dropdowns, conditional fields, validation, modals and multi-step wizards."
layout: with-sidebar
status: published
sortOrder: 50
---

[hero title="Form Generation" tagline="Build forms with Card Dropdowns, conditional fields, validation, modals and multi-step wizards." align="center"][/hero]

## Form builder

Choose a field style, layout and validation mode. The example uses local sample data. Open **Generated JavaScript** to copy a complete blueprint for your page.

[showcase-demo id="showcase/forms/builder" title="Build a profile form" /]

## Ratings and repeatable text

Pick a score using the mouse or arrow keys. Add a row for each suggestion and remove rows you no longer need. The score is a string from 1 to 5. Suggestions are an array of trimmed strings. Blank rows are ignored. Each repeater allows up to 20 rows of 500 characters.

[showcase-demo id="showcase/forms/feedback" title="Rate an event" /]

## Navbar Card Dropdowns

Choose **Hybrid** to reveal a required office city. Switch to **Remote** and the city drops out of the submitted values. The second dropdown stays open as you tick several contract types. Click the bar again or press Escape to close it.

[showcase-demo id="showcase/forms/card-dropdowns" title="Job alert preferences" /]

```javascript
const preferences = Domma.forms.create({
    role: {
        type: 'card-dropdown', label: 'Role', required: true,
        options: [
            {value: 0, label: 'Developer', icon: 'code', description: 'Build products'},
            {value: 1, label: 'Designer', icon: 'edit', description: 'Design interfaces'}
        ],
        formConfig: {placeholder: 'Choose a role', tiles: 'rainbow'}
    },
    locations: {
        type: 'multiselect', label: 'Locations', required: true,
        options: ['Leeds', 'Manchester', 'London'],
        formConfig: {dropdown: 'cards'}
    },
    portfolio: {
        type: 'url', label: 'Portfolio', required: true,
        formConfig: {visibleWhen: values => values.role === 1}
    }
}, {}, {
    errorSummary: true,
    onSubmit: values => console.log(values)
});
preferences.renderTo('#preferences');
```

- Use `type: 'card-dropdown'` for a single value or add `multiple: true` for an array. Existing `select` and `multiselect` fields can opt in with `formConfig.dropdown: 'cards'`. Other selects keep their native appearance.
- Options can be strings or objects with a unique value, label, icon, description and disabled flag. Reserve the empty string for no selection. Configure `columns` on the field and `tiles` in `formConfig` (neutral, rainbow or none).
- Arrow keys move between items. Home and End jump to the first and last available choices. Enter selects. The backing select supports native FormData, including repeated keys for multiple values. Domma keeps typed option values, including numeric zero.
- `form.setData({role: 0, locations: ['Leeds']})` updates the model and controls. `form.reset()` restores the original values and clears errors. Call `form.destroy()` when removing a mounted form.
- `form.getData()` reads the model. `form.getSubmitData()` reads the current controls including unfinished edits. `visibleWhen` is a synchronous predicate over current values. Hidden answers are retained for re-entry and excluded from validation and submission.

## Field helpers and validation

Set `labelPosition` to `'floating'`, `'left'` or `'top'`. Floating labels apply to text-like fields without prefix, suffix or hint. Beside labels stack on small screens. The [input addons guide](/showcase/forms/input-addons) covers clear buttons, password reveal, counters and number steppers.

```javascript
const fields = {
    phone: {type: 'tel', formConfig: {mask: '##### ### ###', clear: true}},
    password: {type: 'password', minLength: 12, formConfig: {strength: true, reveal: true}},
    repeat: {type: 'password', required: true,
        validate: (value, values) => value === values.password || 'Passwords must match'}
};
```

Masks use `#` for each digit and punctuation or spaces for separators. Form values include the formatting. A partially filled mask fails validation. The password indicator gives feedback on length and character variety. Set validation rules separately.

Choose `validationMode: 'blur'`, `'change'` or `'submit'`. Use `errorSummary: true` to show a list of problems with buttons that focus the affected controls. The form validates again on submit.

## Basic Form Generation

Generate forms automatically from blueprint definitions with built-in validation and type mapping.

```javascript
// Define a blueprint
const userBlueprint = {
    name: {
        type: 'string',
        label: 'Full Name',
        required: true,
        minLength: 2
    },
    email: {
        type: 'email',
        label: 'Email Address',
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    age: {
        type: 'number',
        label: 'Age',
        min: 18,
        max: 120
    },
    role: {
        type: 'select',
        label: 'Role',
        options: [
            { value: 'user', label: 'User' },
            { value: 'admin', label: 'Administrator' }
        ]
    },
    newsletter: {
        type: 'boolean',
        label: 'Subscribe to Newsletter'
    }
};

// Create form
const form = Domma.forms.create(userBlueprint, {}, {
    onSubmit: (data, formInstance) => {
        console.log('Form submitted:', data);
    }
});

// Render to DOM
form.renderTo('#form-container');
```

[showcase-demo id="showcase/forms/basic-form" title="Basic Form" /]

## Form Layouts

Support for different layout styles: stacked, grid, and inline layouts with customizable sections.

```javascript
// Grid layout with sections
const profileForm = Domma.forms.create(blueprint, data, {
    layout: 'grid',
    columns: 2,
    sections: [
        {
            title: 'Personal Information',
            fields: ['name', 'email', 'phone']
        },
        {
            title: 'Account Settings', 
            fields: ['role', 'newsletter', 'notifications']
        }
    ]
});
```

[showcase-demo id="showcase/forms/layout-styles" title="Layout Styles" /]

## Chooser - Visual Option-Picker

A blueprint-driven option picker that replaces native radio/checkbox controls when the choice deserves visual weight. `type: 'chooser'` covers all four *variant × multiple* combinations from one config and integrates with the same validation, model binding, and submission pipeline as every other field type.

```javascript
// Card-style single-select with rich per-option metadata
const planBlueprint = {
    plan: {
        type: 'chooser',
        variant: 'card',           // 'card' | 'chip'
        multiple: false,           // false = radio, true = checkbox semantics
        density: 'comfortable',    // 'comfortable' | 'compact'
        columns: 3,                // grid columns (cards only - chips wrap)
        required: true,
        label: 'Choose your plan',
        accent: 'primary',                       // semantic name OR '#hex'
        accentStyle: 'border',                    // 'border' | 'solid' | 'glow' | 'overlay' | 'underline'
        options: [
            { value: 'starter', label: 'Starter', icon: 'rocket',
              description: 'For solo builders.' },
            { value: 'pro',     label: 'Pro',     icon: 'zap',
              description: 'Teams up to 10.', recommended: true,
              badge: { text: 'POPULAR', type: 'success' } },
            { value: 'ent',     label: 'Enterprise', icon: 'briefcase',
              description: 'Custom limits + SSO.' }
        ]
    }
};

// Chip-style multi-select tag picker
const tagsBlueprint = {
    tags: {
        type: 'chooser',
        variant: 'chip',
        multiple: true,
        label: 'Pick your tags',
        options: [
            { value: 'js',   label: 'JavaScript', icon: 'code' },
            { value: 'css',  label: 'CSS',        icon: 'palette' },
            { value: 'a11y', label: 'A11y',       icon: 'eye' },
            { value: 'perf', label: 'Performance', icon: 'zap' }
        ]
    }
};
```

[showcase-demo id="showcase/forms/live-demo-card-single-select-with-required-valid" title="Live demo - card single-select with required validation" /]

[showcase-demo id="showcase/forms/field-reference" title="Field reference" /]

## Modal Forms

Create professional modal forms with automatic event handling and error management.

```javascript
// Modal form
const modal = Domma.forms.modal(userBlueprint, userData, {
    title: 'Edit User Profile',
    size: 'medium',
    saveText: 'Update Profile',
    onSave: async (formData, formInstance) => {
        // Handle form submission
        await updateUserProfile(formData);
    },
    onError: (error, formData, formInstance) => {
        console.error('Form error:', error);
    }
});

modal.open();
```

[showcase-demo id="showcase/forms/modal-forms" title="Modal Forms" /]

## Multi-Step Wizard

Pass a container and a schema with keyed fields for each step. Next and Finish validate the current step. Previous keeps unfinished answers. Use the sample wizard below to test a password match without sending any data.

```javascript
// Multi-step wizard
const steps = [
    {title: 'Plan', fields: {
        plan: {type: 'card-dropdown', options: ['starter', 'team'], required: true}
    }},
    {title: 'Contact', fields: {
        email: {type: 'email', required: true}
    }}
];
const wizard = Domma.forms.wizard('#wizard-container', {
    schema: {steps},
    errorSummary: true,
    onSubmit: data => console.log(data)
});
```

[showcase-demo id="showcase/forms/registration-wizard" title="Registration Wizard" /]

## Complete CRUD Operations

Zero-configuration CRUD interfaces with automatic table generation and form modals.

```javascript
// Complete CRUD setup
const userCrud = Domma.forms.crud({
    schema: userBlueprint,
    endpoint: '/api/users',
    tableSelector: '#users-table',
    title: 'Manage Users',
    primaryKey: 'id',
    displayField: 'name',
    onSuccess: (message) => console.log(message),
    onError: (error) => console.error(error)
});

// Initialize CRUD interface
await userCrud.init();
```

[showcase-demo id="showcase/forms/crud-operations-mock-data" title="CRUD Operations (Mock Data)" /]

## Validation & Error Handling

Built-in and custom validators with real-time feedback and comprehensive error handling.

```javascript
// Blueprint with various validation rules
const validationBlueprint = {
    username: {
        type: 'string',
        required: true,
        minLength: 3,
        maxLength: 20,
        pattern: /^[a-zA-Z0-9_]+$/,
        formConfig: {
            hint: 'Only letters, numbers, and underscores'
        }
    },
    password: {
        type: 'password',
        required: true,
        minLength: 8,
        validate: (value) => {
            if (!/[A-Z]/.test(value)) return 'Must contain uppercase letter';
            if (!/[0-9]/.test(value)) return 'Must contain number';
            return true;
        }
    },
    confirmPassword: {
        type: 'password',
        required: true,
        validate: (value, allData) => {
            return value === allData.password || 'Passwords do not match';
        }
    },
    age: {
        type: 'number',
        min: 13,
        max: 120,
        validate: (value) => {
            if (value < 18) return 'Must be 18 or older for full access';
            return true;
        }
    }
};
```

[showcase-demo id="showcase/forms/form-validation" title="Form Validation" /]

## Integration with Domma Models

Seamless integration with Domma's reactive model system for two-way data binding and persistence.

```javascript
// Create model with persistence
const userModel = M.create(userBlueprint, initialData, {
    persist: 'user-profile'  // Auto-save to localStorage
});

// Form automatically binds to model
const form = Domma.forms.create(userBlueprint, userModel.get(), {
    model: userModel,  // Two-way binding
    onSubmit: (data, formInstance) => {
        userModel.set(data);  // Updates model and saves to storage
    }
});

// Listen for model changes
userModel.onChange((changes) => {
    console.log('Model updated:', changes);
});
```

[showcase-demo id="showcase/forms/model-integration" title="Model Integration" /]

## Complete Forms Reference

[showcase-demo id="showcase/forms/domma-forms-reference" title="Domma Forms Reference" /]

[showcase-demo id="showcase/forms/domma-forms-reference-2" title="Domma Forms Reference" /]

### [icon name="edit" /] Basic Form

[showcase-demo id="showcase/forms/basic-form-2" title="Basic Form" /]

```javascript
const form = Domma.forms.create({
  name: { type: 'string', required: true },
  email: { type: 'email', required: true }
}, {}, {
  onSubmit: (data) => console.log(data)
});
form.renderTo('#container');
```

### [icon name="external-link" /] Modal Form

[showcase-demo id="showcase/forms/modal-form" title="Modal Form" /]

```javascript
const modal = Domma.forms.modal(blueprint, data, {
  title: 'Edit User',
  onSave: async (data) => await api.save(data)
});
modal.open();
```

### [icon name="star" /] Wizard

[showcase-demo id="showcase/forms/wizard" title="Wizard" /]

```javascript
const steps = [
    {title: 'Plan', fields: {
        plan: {type: 'card-dropdown', options: ['starter', 'team'], required: true}
    }},
    {title: 'Contact', fields: {
        email: {type: 'email', required: true}
    }}
];
const wizard = Domma.forms.wizard('#wizard-container', {
    schema: {steps},
    errorSummary: true,
    onSubmit: data => console.log(data)
});
```

### [icon name="database" /] CRUD Interface

[showcase-demo id="showcase/forms/crud-interface" title="CRUD Interface" /]

```javascript
const crud = Domma.forms.crud({
  schema: userBlueprint,
  endpoint: '/api/users',
  tableSelector: '#users-table'
});
await crud.init();
```
