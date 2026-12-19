/**
 * Domma Forms Module
 * Schema-driven form generation with automatic validation and binding
 */

import {repeatText, cardField, enhanceInput, errorSummary} from './form-controls.js';
import {utils} from './utils.js';
import {models} from './models.js';
import {elements} from './elements.js';
import InputGroup from './input-group.js';
import {cssString, escapeHtml} from './escape.js';
import {cleanInline} from './inline-html.js';

/**
 * One active form per render target.
 */
const mounted = new WeakMap();
let fieldSequence = 0;

/**
 * Field types a form can render. Anything not listed renders as a text input.
 * `boolean`/`checkbox` are one checkbox; `select`/`radio`/`checkbox-group`/`multiselect`/`chooser` take `options`;
 * `slider` is an E.rangeSlider (as is `range` with `formConfig.slider`); `dropzone` is an E.dropzone (value: File[]);
 * `signature` is an E.signature pad (value: base64 PNG).
 * `rating` returns a string from 1 to 5. `repeater` returns up to 20 text rows.
 * @typedef {'string'|'email'|'password'|'number'|'integer'|'float'|'boolean'|'checkbox'|'date'|'datetime'|'time'|'url'|'tel'|'color'|'range'|'file'|'hidden'|'signature'|'select'|'multiselect'|'rating'|'repeater'|'card-dropdown'|'textarea'|'radio'|'checkbox-group'|'chooser'|'slider'|'dropzone'|(string & {})} FormFieldType
 */

/**
 * A choice for select / radio / checkbox-group / multiselect / chooser fields. A plain string is both the
 * value and (capitalised) the label. Chooser options also read icon, description, badge, tooltip, etc.
 * @typedef {string|{value: any, label: string, [key: string]: any}} FormOption
 */

/**
 * An input-group addon for `formConfig.prefix` / `formConfig.suffix`: `{icon}` draws a Domma icon,
 * `{text}` escaped text, `{html}` raw HTML (the caller's responsibility); a string is shorthand for `{text}`.
 * @typedef {string|{icon: string}|{text: string|number}|{html: string}} FormAddon
 */

/**
 * How a field is presented (`fieldDef.formConfig`). Slider fields pass range/ticks/tickLabels/labels/format/
 * tooltip/marks/minDistance/orientation/rtl/names/ariaLabels/className to E.rangeSlider; dropzone fields pass
 * accept/multiple/maxFiles/maxSize/minSize/previews/upload/autoUpload/retry/labels/list/className to E.dropzone.
 * @typedef {object} FormFieldConfig
 * @property {'cards'} [dropdown] - Enhance a select or multiselect with Navbar cards
 * @property {'neutral'|'rainbow'|'none'} [tiles]
 * @property {string} [mask] - Digit slots (#) with punctuation, for text and tel
 * @property {boolean} [strength] - Password length and variety indicator
 * @property {(values:Record<string,any>)=>boolean} [visibleWhen] - Exclude a hidden field from validation and submission
 * @property {string} [placeholder]
 * @property {string} [hint] - Small text beside the label; also the message when `pattern` fails
 * @property {string} [helperText] - Text under the control (HTML)
 * @property {string} [tooltip] - Tooltip on the label (a slider field also passes it to E.rangeSlider)
 * @property {number} [span] - Columns the field spans in a grid layout
 * @property {boolean} [disabled]
 * @property {number} [rows] - textarea rows (default 3)
 * @property {number|'any'} [step] - Used when the field definition has no `step`
 * @property {string} [autocomplete]
 * @property {FormAddon} [prefix]
 * @property {FormAddon} [suffix]
 * @property {boolean} [reveal] - password: show / hide toggle
 * @property {boolean} [clear] - text-like inputs and textareas: a clear button
 * @property {boolean} [stepper] - number / integer / float: - and + buttons
 * @property {boolean|number} [counter] - text-like inputs and textareas: a character counter; true reads `maxLength`
 * @property {Record<string, string>|((value: number, where: 'tick'|'mark'|'tooltip'|'aria') => string)} [labels] - Text for the input extras or the dropzone; a slider's value formatter
 * @property {string|string[]} [accept] - file / dropzone
 * @property {boolean} [multiple] - file / dropzone (a dropzone allows several unless false)
 * @property {boolean} [slider] - Render a `range` field as E.rangeSlider
 * @property {boolean} [range] - slider: two thumbs, value [low, high]
 * @property {import('./components/range-slider.js').RangeSliderOptions['ticks']} [ticks]
 * @property {boolean} [tickLabels]
 * @property {import('./components/range-slider.js').RangeSliderOptions['format']} [format]
 * @property {import('./components/range-slider.js').RangeSliderOptions['marks']} [marks]
 * @property {number} [minDistance]
 * @property {'horizontal'|'vertical'} [orientation]
 * @property {boolean|null} [rtl]
 * @property {[string, string]|null} [names]
 * @property {[string, string]|null} [ariaLabels]
 * @property {string} [className]
 * @property {number|null} [maxFiles]
 * @property {number|null} [maxSize] - Bytes
 * @property {number|null} [minSize] - Bytes
 * @property {boolean} [previews]
 * @property {import('./components/dropzone.js').DropzoneOptions['upload']} [upload]
 * @property {boolean} [autoUpload]
 * @property {number} [retry]
 * @property {boolean|string|HTMLElement} [list]
 */

/**
 * One field of a form blueprint. The same object also feeds `M.create` (the form builds its model from the
 * blueprint), so model keys such as `default`, `required` and `validate` apply to both.
 * @typedef {object} FormFieldDefinition
 * @property {FormFieldType} [type] - default 'string'
 * @property {string} [label] - default: the capitalised field name
 * @property {any} [default]
 * @property {boolean} [required]
 * @property {boolean} [readonly] - Renders the control disabled
 * @property {number} [min]
 * @property {number} [max]
 * @property {number|'any'} [step]
 * @property {number} [minLength]
 * @property {number} [maxLength]
 * @property {RegExp} [pattern]
 * @property {(value: any, data: Record<string, any>) => boolean|string} [validate] - true passes; a string (or anything else) fails with that message
 * @property {FormOption[]} [options] - Choices for select / radio / checkbox-group / multiselect / chooser
 * @property {FormFieldConfig} [formConfig]
 * @property {(value: any, row: Record<string, any>, index: number) => string} [tableRender] - `F.crud` table cell renderer
 * @property {'card'|'chip'} [variant] - chooser (default 'card')
 * @property {boolean} [multiple] - Card Dropdown or chooser with several choices (array)
 * @property {'comfortable'|'compact'} [density] - chooser
 * @property {number} [columns] - Card Dropdown (default 1) or chooser (default 3)
 * @property {string} [accent] - chooser: semantic name or CSS colour (default 'primary')
 * @property {'border'|'solid'|'glow'|'overlay'|'underline'} [accentStyle] - chooser
 * @property {boolean} [glow] - chooser
 * @property {string|null} [glowColour] - chooser
 * @property {string} [shadow] - chooser (default 'none')
 * @property {string|null} [shadowColour] - chooser
 */

/**
 * A form blueprint: field name -> definition. Fields render in key order unless `options.sections` says otherwise.
 * @typedef {{[field: string]: FormFieldDefinition}} FormBlueprint
 */

/**
 * A group of fields (`options.sections`); with a title it is a fieldset with a legend.
 * @typedef {object} FormSection
 * @property {string} [title]
 * @property {string[]} [fields] - Blueprint keys, in order
 * @property {'grid'|'stacked'} [layout]
 * @property {number} [columns] - grid columns (default 2)
 */

/**
 * @typedef {object} FormOptions
 * @property {boolean} [errorSummary] - List errors with links to their controls
 * @property {'stacked'|'grid'|'inline'} [layout] - default 'stacked'
 * @property {2|3|number} [columns] - grid layout columns (2 or 3, default 2)
 * @property {'top'|'left'|'floating'} [labelPosition] - default 'top'
 * @property {boolean} [showLabels] - default true
 * @property {boolean} [showHelperText] - default true
 * @property {boolean} [showHints] - default true
 * @property {'blur'|'change'|'submit'} [validationMode] - default 'blur'
 * @property {'domma'|'bootstrap'|'tailwind'} [cssFramework] - default 'domma'
 * @property {string} [className] - default 'domma-form'
 * @property {string} [fieldClassName] - default 'domma-form-field'
 * @property {string} [labelClassName] - default 'form-label'
 * @property {string} [inputClassName] - default 'form-input'
 * @property {string} [errorClassName] - default 'form-error'
 * @property {string} [helperClassName] - default 'form-helper-text'
 * @property {string} [hintClassName] - default 'form-hint'
 * @property {boolean} [cardWrapper] - Wrap the form in a card (default false)
 * @property {FormSection[]} [sections]
 * @property {boolean} [showSubmitButton] - default true
 * @property {string} [submitText] - default 'Submit'
 * @property {string} [resetText] - Adds a reset button with this text
 * @property {'left'|'center'|'right'} [buttonAlignment] - default 'right'
 * @property {(data: Record<string, any>, form: FormInstance) => void} [onSubmit] - A valid submit
 * @property {(errors: Record<string, string>, form: FormInstance) => void} [onValidationError] - An invalid submit
 * @property {string} [persist] - Passed to the model: a storage key to keep the values under
 * @property {boolean} [autoSave] - Passed to the model
 */

/**
 * What `handleSubmit()` returns.
 * @typedef {object} FormSubmitResult
 * @property {boolean} isValid
 * @property {Record<string, any>} data
 * @property {Record<string, string>} errors - field name -> message
 */

/**
 * One step of `F.wizard`.
 * @typedef {object} FormWizardStep
 * @property {string} [title] - default 'Step <n>'
 * @property {string} [description]
 * @property {FormBlueprint} fields - The step's blueprint
 * @property {'stacked'|'grid'|'inline'} [layout]
 */

/**
 * `F.wizard` options; the rest are FormOptions applied to every step.
 * @typedef {FormOptions & {
 *   schema: {steps: FormWizardStep[]},
 *   data?: Record<string, any>,
 *   prevText?: string,
 *   nextText?: string,
 *   finishText?: string,
 *   onStepChange?: (stepIndex: number, data: Record<string, any>) => void,
 *   onValidation?: (isValid: boolean, errors: Record<string, string>, stepIndex: number) => void,
 *   onSubmit?: (data: Record<string, any>, form: FormInstance) => void|Promise<void>,
 *   onError?: (error: any, data: Record<string, any>, form: FormInstance) => void
 * }} FormWizardOptions
 */

/**
 * The control object `F.wizard` returns.
 * @typedef {object} FormWizard
 * @property {() => void} nextStep
 * @property {() => void} prevStep
 * @property {(stepIndex: number) => void} goToStep
 * @property {() => number} getCurrentStep - 0-based
 * @property {() => Record<string, any>} getStepData - The values gathered so far (a copy)
 * @property {(data: Record<string, any>) => void} setStepData - Merge values in and re-render the step
 * @property {() => boolean} validate - Validate the current step
 * @property {() => HTMLElement|null} getElement
 * @property {() => void} destroy - Tear down the current step's controls and remove the wizard
 */

/**
 * `F.modal` options; the rest are FormOptions (`onSubmit` and `showSubmitButton` are set by the modal).
 * @typedef {FormOptions & {
 *   title?: string,
 *   saveText?: string,
 *   closeOnSave?: boolean,
 *   size?: string,
 *   onSave?: (data: Record<string, any>, form: FormInstance) => void|Promise<void>,
 *   onError?: (error: any, data: Record<string, any>, form: FormInstance) => void
 * }} FormModalOptions
 */

/**
 * The control object `F.modal` returns. `close()` removes the modal from the page.
 * @typedef {object} FormModal
 * @property {() => void} open
 * @property {() => void} close
 * @property {() => boolean} isOpen
 */

/**
 * `F.crud` configuration.
 * @typedef {object} FormCrudConfig
 * @property {FormBlueprint} schema
 * @property {string} endpoint - REST endpoint (GET list, POST create, PUT/DELETE `<endpoint>/<id>`); responses are `{success, data, message}`
 * @property {string|HTMLElement} [tableSelector] - Where the table goes
 * @property {string} [title] - default 'Manage Items'
 * @property {string} [primaryKey] - default 'id'
 * @property {string} [displayField] - default 'name'
 * @property {Record<string, string>} [headers]
 * @property {(error: any) => void} [onError]
 * @property {(message: string) => void} [onSuccess]
 */

/**
 * The object `F.crud` returns. Call `init()` to load the data and build the table.
 * @typedef {object} FormCrud
 * @property {() => Promise<void>} init
 * @property {() => Promise<void>} loadData
 * @property {() => void} createTable
 * @property {() => void} initializeTableIcons
 * @property {() => void} bindEvents
 * @property {() => Promise<void>} create - Open the create modal
 * @property {(id: string|number) => Promise<void>} edit - Open the edit modal for an item
 * @property {(id: string|number) => Promise<void>} delete - Confirm, then delete an item
 * @property {() => Promise<void>} refresh
 * @property {() => Record<string, any>[]} getData
 * @property {() => import('./tables.js').TableInstance|null} getTable
 * @property {(item: Record<string, any>) => void} addItem
 * @property {(id: string|number, updates: Record<string, any>) => void} updateItem
 * @property {(id: string|number) => void} removeItem
 */

/** @typedef {Forma} FormInstance */

/**
 * Forma Class - Generates forms from Model schemas
 */
export class Forma {
  static defaults = {
    layout: 'stacked',     // 'stacked', 'grid', 'inline'
    columns: 2,            // For grid layout
    labelPosition: 'top',  // 'top', 'left', 'floating'
    showLabels: true,
    showHelperText: true,
    showHints: true,
    validationMode: 'blur', // 'blur', 'change', 'submit'
    cssFramework: 'domma',  // 'domma', 'bootstrap', 'tailwind'
    className: 'domma-form',
    fieldClassName: 'domma-form-field',
    labelClassName: 'form-label',
    inputClassName: 'form-input',
    errorClassName: 'form-error',
    helperClassName: 'form-helper-text',
    hintClassName: 'form-hint',
    cardWrapper: false      // Wrap form in a card container
  };

  // Type-to-input mapping
  static inputTypes = {
    string: 'text',
    email: 'email',
    password: 'password',
    number: 'number',
    integer: 'number',
    float: 'number',
    boolean: 'checkbox',
    date: 'date',
    datetime: 'datetime-local',
    time: 'time',
    url: 'url',
    tel: 'tel',
    color: 'color',
    range: 'range',
    file: 'file',
    hidden: 'hidden',
    signature: 'signature'
  };

  /**
   * @param {FormBlueprint} schema
   * @param {Record<string, any>} [data] - Initial values
   * @param {FormOptions} [options]
   */
  constructor(schema, data = {}, options = {}) {
    /** @type {FormBlueprint} */
    this.schema = schema;
    /** @type {Record<string, any>} */
    this.data = {...data};
    /** @private */
    this._startData = {...data};
    /** @type {FormOptions} */
    this.options = {...Forma.defaults, ...options};
    /** @type {import('./models.js').Model|null} The model built from the blueprint */
    this.model = null;
    /** @type {Record<string, string>} field name -> error message */
    this.errors = {};
    /** @type {Set<string>} Fields that have lost focus at least once */
    this.touched = new Set();

    // Set up runtime references
    /** @type {typeof utils} */
    this.utils = window.Domma?.utils || utils;
    /** @type {typeof models} */
    this.models = window.Domma?.models || models;

    // Create model from schema and data
    if (schema && typeof schema === 'object') {
      // Cross-field rules need the complete live form. The model calls validators
      // with one argument, so run those rules in Forma only.
      const fields = Object.fromEntries(Object.entries(schema).map(([name, def]) =>
        [name, def?.validate?.length > 1 ? {...def, validate: undefined} : def]));
      this.model = this.models.create(fields, data, {
        persist: options.persist,
        autoSave: options.autoSave
      });
    }
  }

  /**
   * Generate form HTML
   * @returns {string}
   */
  render() {
    if (!this.schema) {
      throw new Error('Schema is required to render form');
    }

    const formHTML = this._buildForm();
    return formHTML;
  }

  /**
   * Render form into DOM element
   * @param {string|HTMLElement} selector - Container (its content is replaced)
   * @returns {HTMLElement} The container
   */
  renderTo(selector) {
    const element = typeof selector === 'string'
      ? document.querySelector(selector)
      : selector;

    if (!element) {
      throw new Error(`Form container not found: ${selector}`);
    }

    const previous = mounted.get(element);
    if (previous && previous !== this) previous.destroy();
    if (this.formElement) this.destroy();
    mounted.set(element, this);
    this._container = element;
    element.innerHTML = this.render();
    /** @type {HTMLFormElement|null} The rendered <form> */
    this.formElement = element.querySelector('form');
    this._bindEvents(this.formElement);
    this._initTooltips(element);
    return element;
  }

  /**
   * Build the complete form structure
   * @private
   */
  _buildForm() {
    const {className, layout, columns, cardWrapper} = this.options;

    let formClass = className;
    if (layout === 'grid') {
      // Support 2 or 3 columns
      const columnClass = columns === 3 ? 'grid-cols-3' : 'grid-cols-2';
      formClass += ` grid ${columnClass} gap-4`;
    } else if (layout === 'inline') {
      formClass += ' domma-form-inline';
    }

    let html = '';

    // Add card wrapper if enabled
    if (cardWrapper) {
      html += '<div class="card"><div class="card-body">';
    }

    html += `<form class="${this.utils.escapeHtml(formClass)}" novalidate>`;

    if (this.options.errorSummary) {
      html += '<div data-error-summary class="dm-form-summary" role="alert" tabindex="-1" hidden></div>';
    }

    // Process sections if defined
    if (this.options.sections && Array.isArray(this.options.sections)) {
      for (const section of this.options.sections) {
        html += this._buildSection(section);
      }
    } else {
      // Render all fields without sections
      for (const fieldName in this.schema) {
        html += this._buildField(fieldName, this.schema[fieldName]);
      }
    }

    // Add submit button if not disabled
    if (this.options.showSubmitButton !== false) {
      const submitText = this.options.submitText || 'Submit';
      const resetText = this.options.resetText;
      const buttonAlignment = this.options.buttonAlignment || 'right';

      const alignmentClass = buttonAlignment === 'left' ? 'text-left' :
        buttonAlignment === 'center' ? 'text-center' : 'text-right';

      html += `<div class="form-group form-buttons mt-4 ${alignmentClass}">`;

      if (resetText) {
        html += `<button type="button" class="btn btn-secondary mr-2" data-action="reset">${this.utils.escapeHtml(resetText)}</button>`;
      }

      html += `<button type="submit" class="btn btn-primary">${this.utils.escapeHtml(submitText)}</button>`;
      html += '</div>';
    }

    html += '</form>';

    // Close card wrapper if enabled
    if (cardWrapper) {
      html += '</div></div>';
    }
    
    return html;
  }

  /**
   * Build a form section
   * @private
   */
  _buildSection(section) {
    let html = '';

    if (section.title) {
      html += `<fieldset class="domma-form-section">`;
      html += `<legend class="domma-form-section-title">${this.utils.escapeHtml(section.title)}</legend>`;
    }

    // Handle section layout
    const sectionClass = section.layout === 'grid'
      ? `grid grid-cols-${Number.parseInt(section.columns, 10) || 2}`
      : 'domma-form-section-content';

    html += `<div class="${sectionClass}">`;

    for (const fieldName of section.fields || []) {
      if (this.schema[fieldName]) {
        html += this._buildField(fieldName, this.schema[fieldName]);
      }
    }

    html += `</div>`;

    if (section.title) {
      html += `</fieldset>`;
    }

    return html;
  }

  /**
   * Build individual field
   * @private
   */
  _buildField(fieldName, fieldDef) {
    const {
      fieldClassName,
      showLabels,
      showHelperText,
      showHints,
      labelPosition
    } = this.options;

    // Get field configuration
    const formConfig = fieldDef.formConfig || {};
    const type = fieldDef.type || 'string';
    const label = fieldDef.label || this.utils.capitalize(fieldName);
    const value = this.model?.get(fieldName) ?? (Object.hasOwn(this.data, fieldName) ? this.data[fieldName] : null) ?? fieldDef.default ?? '';
    const required = fieldDef.required || false;
    const disabled = formConfig.disabled || fieldDef.disabled || fieldDef.readonly || false;
    const floating = showLabels && labelPosition === 'floating' &&
      ['string','text','email','password','number','integer','float','tel','url','textarea'].includes(type) &&
      !formConfig.prefix && !formConfig.suffix && !formConfig.hint;
    const placeholder = formConfig.placeholder || fieldDef.placeholder || (floating ? ' ' : '');
    const hint = formConfig.hint || '';
    const helperText = formConfig.helperText || fieldDef.help || '';
    const tooltip = formConfig.tooltip || '';

    // Handle column spanning for grid layouts
    const columnSpan = formConfig.span || 1;
    let spanClass = '';
    if (this.options.layout === 'grid' && columnSpan > 1) {
      const columns = this.options.columns || 2;
      if (columnSpan === 2) {
        spanClass = ' col-span-2';
      } else if (columnSpan === 3 && columns === 3) {
        spanClass = ' col-span-3';
      } else if (columnSpan >= columns) {
        spanClass = columns === 3 ? ' col-span-3' : ' col-span-2';
      }
    }

    let html = `<div class="${this.utils.escapeHtml(fieldClassName)}${spanClass}" data-field="${this.utils.escapeHtml(fieldName)}">`;

    if (floating) html += '<div class="dm-form-floating">';
    else if (labelPosition === 'left' && showLabels && !['checkbox','boolean','hidden'].includes(type)) {
      html += '<div class="dm-form-left">';
    }

    // Label (skip for boolean types as they have inline labels)
    if (showLabels && label && type !== 'hidden' && type !== 'boolean' && type !== 'checkbox') {
      const labelClass = this.options.labelClassName;
      const requiredMark = required ? ' <span class="text-danger">*</span>' : '';
      const tooltipAttr = tooltip ? ` data-tooltip="${this.utils.escapeHtml(tooltip)}"` : '';
      const tooltipClass = tooltip ? ' has-tooltip' : '';

      html += `<label for="field-${this.utils.escapeHtml(fieldName)}" class="${this.utils.escapeHtml(labelClass)}${tooltipClass}"${tooltipAttr}>`;
      html += `${this.utils.escapeHtml(label)}${requiredMark}`;

      // Tooltip icon
      if (tooltip) {
        html += ` <span class="tooltip-icon" data-icon="help-circle" style="display: inline-block; vertical-align: middle; opacity: 0.6; cursor: help;"></span>`;
      }

      // Hint next to label
      if (showHints && hint) {
        html += ` <small class="${this.utils.escapeHtml(this.options.hintClassName)}">${this.utils.escapeHtml(hint)}</small>`;
      }

      html += '</label>';
    }

    // Input element
    html += this._buildInput(fieldName, fieldDef, {
      type,
      value,
      required,
      disabled,
      placeholder
    });

    if (floating || (labelPosition === 'left' && showLabels && !['checkbox','boolean','hidden'].includes(type))) html += '</div>';

    // Helper text
    if (showHelperText && helperText) {
      html += `<small class="${this.utils.escapeHtml(this.options.helperClassName)}">${cleanInline(helperText)}</small>`;
    }

    // Error container
    html += `<div class="${this.utils.escapeHtml(this.options.errorClassName)}" data-error-for="${this.utils.escapeHtml(fieldName)}" style="display: none;"></div>`;

    html += '</div>';
    return html;
  }

  /**
   * Builds an HTML input element based on the provided field definition and options.
   *
   * @param {string} fieldName - The name of the field, used as the 'name' attribute for the input.
   * @param {Object} fieldDef - The field definition containing configuration details such as min, max, pattern, etc.
   * @param {Object} inputOptions - Options to customize the input element including type, value, required, disabled, placeholder, etc.
   *
   * @return {string} A string representing the HTML input element with appropriate attributes and content based on the specified type.
   * @private
   */
  _buildInput(fieldName, fieldDef, inputOptions) {
    const {type, value, required, disabled, placeholder} = inputOptions;
    const formConfig = fieldDef.formConfig || {};
    const inputClass = this.options.inputClassName;
    const id = `field-${fieldName}`;

    // Common attributes
    const attrs = {
      id,
      name: fieldName,
      class: inputClass,
      ...(required && {required: true}),
      ...(disabled && {disabled: true}),
      ...(placeholder && {placeholder}),
      ...(fieldDef.min != null && {min: fieldDef.min}),
      ...(fieldDef.max != null && {max: fieldDef.max}),
      ...((fieldDef.step ?? formConfig.step) != null && {step: fieldDef.step ?? formConfig.step}),
      ...(fieldDef.pattern && {pattern: fieldDef.pattern.source ?? fieldDef.pattern}),
      ...(fieldDef.maxLength != null && {maxlength:fieldDef.maxLength}),
      ...(fieldDef.minLength != null && {minlength:fieldDef.minLength}),
      ...(formConfig.autocomplete && {autocomplete: formConfig.autocomplete})
    };

    // Interactive extras (reveal / clear / stepper / counter) are joined
    // post-render by _initInputExtras(); the control only carries the recipe.
    const extras = this._inputExtras(type, fieldDef);
    if (extras) attrs['data-input-extras'] = JSON.stringify(extras);

    // Every value is escaped here, once: a placeholder or pattern is text
    const attrString = Object.entries(attrs)
      .map(([key, val]) => val === true ? key : `${key}="${this.utils.escapeHtml(val)}"`)
      .join(' ');

    // Enhanced controls, hydrated post-render by _initSliderFields / _initDropzoneFields.
    // A plain `type: 'range'` stays a native input unless formConfig.slider asks.
    if (type === 'slider' || (type === 'range' && formConfig.slider)) {
      const val = Array.isArray(value) ? '' : this.utils.escapeHtml(value);
      return `<input type="range" ${attrString} value="${val}" data-slider-field="${this.utils.escapeHtml(fieldName)}">`;
    }
    if (type === 'dropzone') {
      const accept = formConfig.accept ? ` accept="${this.utils.escapeHtml([].concat(formConfig.accept).join(','))}"` : '';
      const multiple = formConfig.multiple === false ? '' : ' multiple';
      return `<div class="domma-dropzone-field" data-dropzone-field="${this.utils.escapeHtml(fieldName)}">`
        + `<input type="file" id="${this.utils.escapeHtml(id)}" name="${this.utils.escapeHtml(fieldName)}"${accept}${multiple}${disabled ? ' disabled' : ''}></div>`;
    }

    if (type === 'card-dropdown' || (['select','multiselect'].includes(type) && formConfig.dropdown === 'cards')) {
      attrs['data-card-field'] = fieldName;
      if (type === 'multiselect' || fieldDef.multiple || formConfig.multiple) attrs.multiple = true;
      return this._buildSelect(fieldName, fieldDef, attrs, value);
    }

    // Handle different input types
    switch (type) {
      case 'select':
        return this._wrapAddons(this._buildSelect(fieldName, fieldDef, attrs, value), formConfig);

      case 'multiselect':
        attrs.multiple = true;
        return this._buildSelect(fieldName, fieldDef, attrs, value);

      case 'textarea':
        const rows = formConfig.rows || 3;
        return this._wrapAddons(`<textarea ${attrString} rows="${this.utils.escapeHtml(rows)}">${this.utils.escapeHtml(value)}</textarea>`, formConfig);

      case 'repeater':
        return `<div class="dm-repeater" role="group" aria-label="${this.utils.escapeHtml(fieldDef.label || fieldName)}" data-repeat><input type="hidden" ${attrString}><div></div><button type="button" class="btn btn-secondary">Add another</button></div>`;
      case 'rating':
        return this._buildRadioGroup(fieldName, {type, label:fieldDef.label, options:[1,2,3,4,5].map(n => ({value:String(n), label:n + ' ★'}))}, attrs, String(value));
      case 'radio':
        return this._buildRadioGroup(fieldName, fieldDef, attrs, value);

      case 'checkbox-group':
        return this._buildCheckboxGroup(fieldName, fieldDef, attrs, value);

      case 'chooser':
        return this._buildChooser(fieldName, fieldDef, attrs, value);

      case 'checkbox': // alias for boolean
      case 'boolean':
        const checked = value ? 'checked' : '';
        // The author's own wording: a few inline tags (a link to the terms), nothing else
        const labelText = cleanInline(fieldDef.label || this.utils.capitalize(fieldName));
        const requiredMark = fieldDef.required ? ' <span class="text-danger">*</span>' : '';
        const hintText = formConfig.hint ? ` <small class="form-text text-muted">${cleanInline(formConfig.hint)}</small>` : '';
        return `<div class="form-check">
                    <input type="checkbox" class="form-check-input" ${attrString} ${checked}>
                    <label class="form-check-label" for="${this.utils.escapeHtml(attrs.id)}">${labelText}${requiredMark}</label>
                    ${hintText}
                </div>`;

      case 'file':
        const accept = this.utils.escapeHtml(formConfig.accept || '');
        const multiple = formConfig.multiple ? 'multiple' : '';
        return `<input type="file" ${attrString} accept="${accept}" ${multiple}>`;

      case 'signature':
        // Container div initialised post-render by _initSignatureFields()
        // The Signature component renders its own hidden input internally
        return `<div class="domma-signature-field" id="${this.utils.escapeHtml(id)}" data-signature-field="${this.utils.escapeHtml(fieldName)}"></div>`;

      default:
        const inputType = Forma.inputTypes[type] || 'text';
        const escapedValue = this.utils.escapeHtml(value);
        const inputHtml = `<input type="${inputType}" ${attrString} value="${escapedValue}">`;
        return this._wrapAddons(inputHtml, formConfig);
    }
  }

  /**
   * The interactive extras a field asks for through formConfig, reduced to
   * those its type can take, or null:
   *   reveal: true         password - show / hide toggle
   *   clear: true          single-line text-like inputs and textareas
   *   stepper: true        number / integer / float - the - and + buttons
   *   counter: true | n    text-like inputs and textareas; true reads the
   *                        field's maxLength
   *
   * @param {string} type
   * @param {Object} fieldDef
   * @return {Object|null}
   * @private
   */
  _inputExtras(type, fieldDef) {
    const fc = fieldDef.formConfig || {};
    if (/^(select|multiselect|radio|rating|repeater|checkbox-group|chooser|checkbox|boolean|file|signature|hidden|slider|range|dropzone)$/.test(type)) return null;
    const inputType = type === 'textarea' ? 'textarea' : (Forma.inputTypes[type] || 'text');
    const out = {};
    if (fc.reveal && inputType === 'password') out.reveal = true;
    if (fc.clear && /^(text|email|url|tel|password|number|date|datetime-local|time|textarea)$/.test(inputType)) out.clear = true;
    if (fc.stepper && inputType === 'number') out.stepper = true;
    if (fc.counter && /^(text|email|url|tel|password|textarea)$/.test(inputType)) {
      const limit = typeof fc.counter === 'number' ? fc.counter : fieldDef.maxLength;
      out.counter = typeof limit === 'number' && limit > 0 ? limit : true;
    }
    if (fc.labels && typeof fc.labels === 'object') out.labels = fc.labels;
    const keys = Object.keys(out).filter((k) => k !== 'labels');
    return keys.length ? out : null;
  }

  /**
   * Joins formConfig.prefix / formConfig.suffix addons to a control's markup.
   * Used for single-line inputs, selects and textareas; a control with neither
   * is returned untouched.
   *
   * @param {string} controlHtml
   * @param {Object} formConfig
   * @return {string}
   * @private
   */
  _wrapAddons(controlHtml, formConfig = {}) {
    const prefixHtml = this._buildAddon(formConfig.prefix, 'left');
    const suffixHtml = this._buildAddon(formConfig.suffix, 'right');
    if (!prefixHtml && !suffixHtml) return controlHtml;

    const wrapperClasses = [
      'input-group-icon',
      prefixHtml && 'has-addon-left',
      suffixHtml && 'has-addon-right'
    ].filter(Boolean).join(' ');
    return `<div class="${wrapperClasses}">${prefixHtml}${controlHtml}${suffixHtml}</div>`;
  }

  /**
   * Builds an input-group addon (prefix or suffix) for decoration inside a form input.
   *
   * Accepts a slot descriptor object from formConfig.prefix / formConfig.suffix:
   *   { icon: 'search' }   → renders a Domma icon
   *   { text: '$' }        → renders escaped plain text (currency, units, etc.)
   *   { html: '<kbd>K</kbd>' } → renders raw HTML (caller takes responsibility)
   *   '£'                  → shorthand for { text: '£' }
   *
   * @param {Object|undefined} slot  The prefix/suffix descriptor, or falsy to skip.
   * @param {'left'|'right'} side    Which side the addon renders on.
   * @return {string} The addon HTML, or '' if no addon should be rendered.
   * @private
   */
  _buildAddon(slot, side) {
    if (typeof slot === 'string' && slot) slot = {text: slot};
    if (!slot || typeof slot !== 'object') return '';
    const base = `input-group-addon input-group-addon-${side}`;
    let inner = '';
    if (slot.icon && /^[a-z0-9-]+$/i.test(slot.icon)) {
      inner = `<span data-icon="${slot.icon}"></span>`;
    } else if (slot.text !== undefined && slot.text !== null) {
      inner = this.utils.escapeHtml(String(slot.text));
    } else if (typeof slot.html === 'string') {
      inner = slot.html;
    }
    if (!inner) return '';
    return `<span class="${base}">${inner}</span>`;
  }

  /**
   * Constructs the HTML select element based on field definition and current value.
   *
   * @param fieldName
   * @param {Object} fieldDef - The field definition containing options, required status, and other attributes.
   * @param attrs
   * @param currentValue
   * @return {string} A string representing the generated HTML `<select>` element with appropriate options.
   * @private
   */
  _buildSelect(fieldName, fieldDef, attrs, currentValue) {
    const attrString = Object.entries(attrs)
      .map(([key, val]) => val === true ? key : `${key}="${this.utils.escapeHtml(val)}"`)
      .join(' ');

    let html = `<select ${attrString}>`;

    // Add empty option if not required
    if ('data-card-field' in attrs && !attrs.multiple) {
      html += '<option value=""' + (fieldDef.required ? ' disabled selected' : '') + '>Choose an option</option>';
    } else if (!fieldDef.required && !attrs.multiple) {
      html += `<option value="">-- Select --</option>`;
    } else if (!attrs.multiple && (currentValue === undefined || currentValue === null || currentValue === '')) {
      // A required select with nothing chosen yet shows a placeholder that cannot
      // be picked again. Without it the browser shows the first option as chosen
      // while the form's value stays empty, so a person who wants that option
      // never changes the select and the form is refused as incomplete.
      html += `<option value="" disabled selected>-- Select --</option>`;
    }

    const options = fieldDef.options || [];
    // Option values and labels are text: they often come from stored data
    const esc = (v) => this.utils.escapeHtml(v);
    // Compared as text: a re-render reads the value back from the DOM as a string
    const selectedValues = (Array.isArray(currentValue) ? currentValue : [currentValue]).filter(v => v != null).map(String);

    for (const option of options) {
      if (typeof option === 'string') {
        const selected = selectedValues.includes(String(option)) ? 'selected' : '';
        html += `<option value="${esc(option)}" ${selected}>${esc(this.utils.capitalize(option))}</option>`;
      } else if (option && typeof option === 'object') {
        const selected = selectedValues.includes(String(option.value)) ? 'selected' : '';
        html += `<option value="${esc(option.value)}" ${option.disabled ? 'disabled' : ''} ${selected}>${esc(option.label ?? option.value)}</option>`;
      }
    }

    html += '</select>';
    return html;
  }

  /**
   * Constructs the HTML structure for a radio group based on provided field definitions and attributes.
   *
   * @return {string} A string containing the generated HTML markup for the radio group with proper styling classes.
   * @param fieldName
   * @param fieldDef
   * @param attrs
   * @param currentValue
   * @private
   */
  _buildRadioGroup(fieldName, fieldDef, attrs, currentValue) {
    const options = fieldDef.options || [];
    const esc = (v) => this.utils.escapeHtml(v);
    let html = `<div class="domma-radio-group${fieldDef.type === 'rating' ? ' dm-rating' : ''}" role="radiogroup" aria-label="${esc(fieldDef.label || fieldName)}">`;

    for (const option of options) {
      if (option == null) continue;
      const value = typeof option === 'object' ? option.value : option;
      const label = typeof option === 'string' ? this.utils.capitalize(option)
        : typeof option === 'object' ? (option.label ?? option.value) : option;
      const id = `${attrs.id}-${value}`;
      const checked = currentValue != null && String(value) === String(currentValue) ? 'checked' : '';

      // The whole option is the <label>, so the hit area is the tile rather
      // than a 16px native control. `form-check-input` is Domma's own custom
      // control styling - without it these were bare browser defaults.
      html += `
                <label class="domma-radio-option" for="${esc(id)}">
                    <input type="radio" class="form-check-input" id="${esc(id)}" name="${esc(fieldName)}" value="${esc(value)}" ${checked} ${attrs.disabled ? 'disabled' : ''}>
                    <span class="form-check-label">${esc(label)}</span>
                </label>
            `;
    }

    html += '</div>';
    return html;
  }

  /**
   * Build checkbox group
   * @private
   */
  _buildCheckboxGroup(fieldName, fieldDef, attrs, currentValue) {
    const options = fieldDef.options || [];
    const values = Array.isArray(currentValue) ? currentValue : [];
    const esc = (v) => this.utils.escapeHtml(v);
    let html = '<div class="domma-checkbox-group">';

    for (const option of options) {
      if (option == null) continue;
      const value = typeof option === 'object' ? option.value : option;
      const label = typeof option === 'string' ? this.utils.capitalize(option)
        : typeof option === 'object' ? (option.label ?? option.value) : option;
      const id = `${attrs.id}-${value}`;
      const checked = values.map(String).includes(String(value)) ? 'checked' : '';

      html += `
                <label class="domma-checkbox-option" for="${esc(id)}">
                    <input type="checkbox" class="form-check-input" id="${esc(id)}" name="${esc(fieldName)}[]" value="${esc(value)}" ${checked} ${attrs.disabled ? 'disabled' : ''}>
                    <span class="form-check-label">${esc(label)}</span>
                </label>
            `;
    }

    html += '</div>';
    return html;
  }

  /**
   * Build a placeholder element for a chooser field. The element is
   * hydrated post-render by `_initChooserFields`, which instantiates
   * `Domma.elements.chooser()` inside it. The configuration is round-tripped
   * via a dataset attribute (JSON, attribute-quoted) so the form pipeline
   * stays string-based until hydration time.
   *
   * @param {string} fieldName  blueprint key
   * @param {Object} fieldDef   blueprint definition
   * @param {Object} attrs      attribute object built by _buildField
   * @param {*} currentValue    current model value (string or array)
   * @returns {string} HTML string
   * @private
   */
  _buildChooser(fieldName, fieldDef, attrs, currentValue) {
    const cfg = {
      variant: fieldDef.variant || 'card',
      multiple: !!fieldDef.multiple,
      density: fieldDef.density || 'comfortable',
      columns: fieldDef.columns || 3,
      accent: fieldDef.accent || 'primary',
      accentStyle: fieldDef.accentStyle || 'border',
      glow: !!fieldDef.glow,
      glowColour: fieldDef.glowColour || null,
      shadow: fieldDef.shadow || 'none',
      shadowColour: fieldDef.shadowColour || null,
      options: fieldDef.options || [],
      value: currentValue !== undefined ? currentValue : (fieldDef.multiple ? [] : null),
      name: fieldName,
      required: !!fieldDef.required
    };
    const cfgJson = this.utils.escapeHtml(JSON.stringify(cfg));
    return `<div class="domma-chooser-field" id="${this.utils.escapeHtml(attrs.id)}" data-chooser-field="${this.utils.escapeHtml(fieldName)}" data-chooser-config="${cfgJson}"></div>`;
  }

  /**
   * Bind events to form
   * @param {HTMLElement} formElement
   * @returns {void}
   */
  _bindEvents(formElement) {
    this.formElement = formElement;
    this._events?.abort();
    this._events = new AbortController();
    const {signal} = this._events;
    // Keep traditional IDs unless another mounted form already owns one.
    for (const control of formElement.querySelectorAll('[id]')) {
      const id = control.id;
      const owner = document.getElementById(id);
      if (owner && owner !== control) {
        control.id = id + '-' + ++fieldSequence;
        for (const label of formElement.querySelectorAll('label')) {
          if (label.htmlFor === id) label.htmlFor = control.id;
        }
      }
    }
    // A blur between pointerdown and click must not shift a submit button
    // out from under the pointer. The action validates or resets the form.
    const actionRoot = formElement.closest('.wizard-step, .modal') || formElement;
    this._pressingAction = false;
    actionRoot.addEventListener('pointerdown', e => {
      this._pressingAction = !!e.target.closest('button[type=submit], [data-action=reset], [data-action=save], .wizard-nav button, [data-error-summary] button');
    }, {capture:true, signal});
    const release = () => { this._pressingAction = false; };
    for (const event of ['pointerup','pointercancel','keydown','focusin']) {
      actionRoot.addEventListener(event, release, {capture:true, signal});
    }
    const keyOf = el => el.closest('[data-field]')?.dataset.field;
    formElement.addEventListener('submit', e => {
      e.preventDefault();
      if (this._wizardSubmit) this._wizardSubmit();
      else this.handleSubmit();
    }, {signal});
    formElement.addEventListener('blur', e => {
      const key = keyOf(e.target);
      if (!key || !e.target.matches('input, select, textarea, .navbar-dropdown-toggle, .navbar-dropdown-item')) return;
      if (e.relatedTarget && e.target.closest('[data-field]').contains(e.relatedTarget)) return;
      this.touched.add(key);
      if (!this._pressingAction && this.options.validationMode === 'blur') this.validateField(key);
    }, {capture:true, signal});
    formElement.addEventListener('change', e => {
      const name = keyOf(e.target);
      if (!name || !e.target.matches('input, select, textarea')) return;
      if (this._sliders?.[name] || this._dropzones?.[name] || this._choosers?.[name]) return;
      this._storeFieldValue(name, this._getFieldValueByName(name));
    }, {signal});
    formElement.addEventListener('input', () => this._visibility(), {signal});
    formElement.addEventListener('click', e => {
      if (e.target.closest('[data-action="reset"]')) {
        e.preventDefault();
        this.reset();
      }
    }, {signal});

    formElement.addEventListener('reset', e => {
      if (this._resetting) return;
      queueMicrotask(() => {
        if (!signal.aborted && !e.defaultPrevented) this._restoreControls();
      });
    }, {signal});

    this._repeats = Object.create(null);
    for (const box of formElement.querySelectorAll('[data-repeat]')) {
      const name = box.querySelector('input').name;
      this._repeats[name] = repeatText(box, this._initialValue(name), signal);
    }
    this._cards = Object.create(null);
    for (const select of formElement.querySelectorAll('select[data-card-field]')) {
      const def = this.schema[select.name];
      if (def.options?.length) this._cards[select.name] = cardField(select, def, elements);
    }
    for (const input of formElement.querySelectorAll('input, textarea')) {
      const def = this.schema[keyOf(input)];
      if (def) enhanceInput(input, def, signal);
    }

    // Initialise Signature fields - runs after the form HTML is in the DOM
    this._initSignatureFields(formElement);

    // Initialise Chooser fields - same lifecycle as signature
    this._initChooserFields(formElement);

    // Join the interactive input extras (reveal / clear / stepper / counter)
    this._initInputExtras(formElement);

    // E.rangeSlider and E.dropzone fields
    this._initSliderFields(formElement);
    this._initDropzoneFields(formElement);
    this._conditional = Object.keys(this.schema).filter(k => this.schema[k].formConfig?.visibleWhen);
    this._visibility();
  }

  /** @private */
  _group(name) {
    return this.formElement?.querySelector(`[data-field="${cssString(name)}"]`);
  }

  /** @private */
  _focusControl(name) {
    return this._group(name)?.querySelector('input:not([type=hidden]), select:not([hidden]), textarea, button:not([disabled]), [tabindex="0"]');
  }

  /** @private */
  _snapshot() {
    const values = {...this.getData()};
    if (this.formElement) {
      for (const key of Object.keys(this.schema)) {
        if (this._group(key)) values[key] = this._getFieldValueByName(key);
      }
    }
    return values;
  }

  /** @private */
  _visibility() {
    if (!this._conditional?.length) return;
    const values = this._snapshot();
    for (const key of this._conditional) {
      const group = this._group(key);
      if (!group) continue;
      const hidden = !this.schema[key].formConfig.visibleWhen(values);
      if (group.hidden === hidden) continue;
      group.hidden = hidden;
      for (const control of group.querySelectorAll('input, textarea, select, button')) {
        if (hidden && !control.disabled) {
          control.disabled = true;
          control.dataset.conditionalDisabled = '';
        } else if (!hidden && control.hasAttribute('data-conditional-disabled')) {
          control.disabled = false;
          delete control.dataset.conditionalDisabled;
        }
      }
      if (hidden) this.clearFieldError(key);
    }
  }

  /** Read live values, excluding conditionally hidden fields.
   * @returns {Record<string,any>} */
  getSubmitData() {
    const values = this._snapshot();
    for (const key of this._conditional || []) {
      if (this._group(key)?.hidden) delete values[key];
    }
    return values;
  }

  /**
   * The current value of a field from the model, the data, or its default.
   * @private
   */
  _initialValue(fieldName) {
    const v = this.model ? this.model.get(fieldName) : this.data[fieldName];
    return v !== undefined && v !== null && v !== '' ? v : this.schema?.[fieldName]?.default;
  }

  /** Store a value a component reported, as the chooser fields do. @private */
  _storeFieldValue(fieldName, value) {
    if (this.model) {
      try { this.model.set(fieldName, value); }
      catch (err) {
        // Keep the refused value all the same, so getData() is what the form shows
        this.model._setField?.(fieldName, value, true);
        if (!this._pressingAction && this.options.validationMode === 'change') this.setFieldError(fieldName, err.message);
      }
    } else this.data[fieldName] = value;
    this._visibility();
    if (!this._pressingAction && (this.options.validationMode === 'change' || this.errors[fieldName])) {
      this.validateField(fieldName);
    }
  }

  /**
   * Turn every `[data-slider-field]` input into an E.rangeSlider. Slider options come from
   * the field definition (min / max / step) and formConfig (range, ticks, tickLabels,
   * labels, tooltip, marks, minDistance, orientation, rtl, names). With `range: true` the
   * value is [low, high].
   * @param {HTMLElement} formElement
   * @private
   */
  _initSliderFields(formElement) {
    this._destroyFieldControls('_sliders');
    formElement.querySelectorAll('[data-slider-field]').forEach((input) => {
      const fieldName = input.getAttribute('data-slider-field');
      const def = this.schema?.[fieldName] || {};
      const fc = def.formConfig || {};
      const pick = ['range', 'ticks', 'tickLabels', 'labels', 'format', 'tooltip', 'marks', 'minDistance',
        'orientation', 'rtl', 'names', 'ariaLabels', 'className'];
      const opts = {};
      for (const k of pick) if (fc[k] !== undefined) opts[k] = fc[k];
      if (def.min != null) opts.min = def.min;
      if (def.max != null) opts.max = def.max;
      const step = def.step ?? fc.step;
      if (step != null) opts.step = step;
      const value = this._initialValue(fieldName);
      if (value !== undefined && value !== null && value !== '') opts.value = value;
      if (def.label) opts.ariaLabel = def.label;
      opts.onChange = (v) => this._storeFieldValue(fieldName, v);
      const inst = elements.rangeSlider(input, opts);
      if (inst) {
        this._sliders[fieldName] = inst;
        // The model starts with the value the slider settled on (snapped, clamped)
        if (value === undefined || JSON.stringify(value) !== JSON.stringify(inst.getValue())) {
          this._storeFieldValue(fieldName, inst.getValue());
        }
      }
    });
  }

  /**
   * Turn every `[data-dropzone-field]` placeholder into an E.dropzone over its file input.
   * formConfig passes accept, multiple, maxFiles, maxSize, minSize, previews, upload,
   * autoUpload, retry and labels through. The value is the array of File objects.
   * @param {HTMLElement} formElement
   * @private
   */
  _initDropzoneFields(formElement) {
    this._destroyFieldControls('_dropzones');
    formElement.querySelectorAll('[data-dropzone-field]').forEach((zone) => {
      const fieldName = zone.getAttribute('data-dropzone-field');
      const def = this.schema?.[fieldName] || {};
      const fc = def.formConfig || {};
      const pick = ['accept', 'multiple', 'maxFiles', 'maxSize', 'minSize', 'previews', 'upload', 'autoUpload',
        'retry', 'labels', 'list', 'className'];
      const opts = {name: fieldName};
      for (const k of pick) if (fc[k] !== undefined) opts[k] = fc[k];
      if (fc.disabled || def.disabled || def.readonly) opts.disabled = true;
      opts.onChange = (files) => {
        this._storeFieldValue(fieldName, files);
        if (files.length) this.clearFieldError(fieldName);
      };
      const inst = elements.dropzone(zone, opts);
      if (inst) this._dropzones[fieldName] = inst;
    });
  }

  /** @private */
  _destroyFieldControls(key) {
    Object.values(this[key] || {}).forEach((c) => c.destroy());
    this[key] = Object.create(null);
  }

  /**
   * Bind E.inputGroup to every control that carries `data-input-extras`,
   * reusing the addon group _wrapAddons may already have written. Instances
   * live on `this._inputGroups` keyed by field name; a re-render or
   * destroy() tears the previous ones down.
   *
   * @param {HTMLElement} formElement
   * @private
   */
  _initInputExtras(formElement) {
    this._destroyInputExtras();
    formElement.querySelectorAll('[data-input-extras]').forEach((control) => {
      let cfg;
      try { cfg = JSON.parse(control.getAttribute('data-input-extras')); } catch (e) { return; }
      const group = new InputGroup(control, cfg);
      if (group.input) this._inputGroups[control.name || control.id] = group;
    });
  }

  /** @private */
  _destroyInputExtras() {
    Object.values(this._inputGroups || {}).forEach((g) => g.destroy());
    this._inputGroups = Object.create(null);
  }

  /**
   * Put every field back to the value the form started with (its data, else the schema
   * default): the model, the native inputs, and the slider / dropzone / chooser controls.
   * A `[data-action="reset"]` button inside the form calls it.
   * @returns {this}
   */
  reset() {
    this._resetting = true;
    try {
      if (this.formElement) HTMLFormElement.prototype.reset.call(this.formElement);
    } finally { this._resetting = false; }
    this._restoreControls();
    return this;
  }

  /** @private */
  _restoreControls() {
    if (this.model) this.model.reset();
    else this.data = {...this._startData};
    for (const [name, slider] of Object.entries(this._sliders || {})) {
      const v = this._initialValue(name);
      if (v !== undefined && v !== null && v !== '') slider.setValue(v, {silent: true});
    }
    Object.values(this._dropzones || {}).forEach((dz) => dz.clear());
    for (const [name, chooser] of Object.entries(this._choosers || {})) {
      if (typeof chooser.setValue === 'function') chooser.setValue(this._initialValue(name));
    }
    Object.keys(this.errors).forEach((name) => this.clearFieldError(name));
    this.touched.clear();
    for (const [name, repeat] of Object.entries(this._repeats || {})) repeat.setValue(this._initialValue(name));
    for (const [name, card] of Object.entries(this._cards || {})) card.setValue(this._initialValue(name));
    for (const signature of Object.values(this._signatures || {})) signature.clear(true);
    this.formElement?.querySelectorAll('input, textarea').forEach(el => {
      if (this.schema[el.name]?.formConfig?.strength || this.schema[el.name]?.formConfig?.mask) {
        el.dispatchEvent(new Event('input'));
      }
    });
    this._visibility();
    this._summarise = false;
    errorSummary(this);
  }

  /**
   * Remove the listeners and controls the form's input extras added.
   * @returns {void}
   */
  destroy() {
    this._events?.abort();
    if (mounted.get(this._container) === this) mounted.delete(this._container);
    this._repeats = null;
    this._destroyFieldControls('_cards');
    this._destroyFieldControls('_choosers');
    this._destroyFieldControls('_signatures');
    this._destroyInputExtras();
    this._destroyFieldControls('_sliders');
    this._destroyFieldControls('_dropzones');
    this.formElement = null;
    this._container = null;
  }

  /**
   * Locate every `[data-chooser-field]` placeholder in the rendered form
   * and instantiate `Domma.elements.chooser()` inside it. Stores each
   * control instance on `this._choosers` keyed by field name so
   * `_getFieldValueByName` and `validateField` can read its current value.
   *
   * @param {HTMLElement} formElement
   * @private
   */
  _initChooserFields(formElement) {
    if (!this._choosers) this._choosers = Object.create(null);
    const fields = formElement.querySelectorAll('[data-chooser-field]');
    if (!fields.length) return;

    // Prefer the imported `elements` module over the (test-volatile) window.Domma global.
    const chooserFn = (typeof elements?.chooser === 'function')
      ? elements.chooser.bind(elements)
      : (window.Domma?.elements?.chooser?.bind(window.Domma.elements));
    if (!chooserFn) return;

    fields.forEach((node) => {
      const cfg = JSON.parse(node.getAttribute('data-chooser-config') || '{}');
      const fieldName = node.getAttribute('data-chooser-field');
      const inst = chooserFn(node, {
        ...cfg,
        onChange: v => this._storeFieldValue(fieldName, v)
      });
      if (inst) this._choosers[fieldName] = inst;
    });
  }

  /**
   * Initialise any signature fields inside a rendered form.
   * @param {HTMLElement} formElement
   * @private
   */
  _initSignatureFields(formElement) {
    const sigContainers = formElement.querySelectorAll('[data-signature-field]');
    if (!sigContainers.length) return;
    if (!window.Domma || typeof window.Domma.elements?.signature !== 'function') return;

    sigContainers.forEach(container => {
      const fieldName = container.dataset.signatureField;
      this._signatures ||= Object.create(null);
      this._signatures[fieldName] = window.Domma.elements.signature(container, {
        name: fieldName,
        onChange: (base64) => {
          if (this.model) this.model.set({[fieldName]: base64});
        }
      });
    });
  }

  /**
   * Initialize tooltips on form labels
   * @private
   */
  _initTooltips(container) {
    // Scan for icons first (help-circle icon for tooltips)
    if (window.Domma && window.Domma.icons && typeof window.Domma.icons.scan === 'function') {
      window.Domma.icons.scan(container);
    }

    // Initialize tooltips on labels with data-tooltip attribute
    if (window.Domma && window.Domma.elements && typeof window.Domma.elements.tooltip === 'function') {
      const tooltipLabels = container.querySelectorAll('label[data-tooltip]');
      tooltipLabels.forEach(label => {
        window.Domma.elements.tooltip(label, {
          position: 'top',
          trigger: 'hover',
          delay: { show: 200, hide: 0 }
        });
      });
    }
  }

  /**
   * Get form data
   * @returns {Record<string, any>}
   */
  getData() {
    if (this.model) {
      return this.model.get();
    }
    return this.data;
  }

  /**
   * Set form data (merged into the current values)
   * @param {Record<string, any>} data
   * @returns {void}
   */
  setData(data) {
    this.data = {...this.data, ...data};
    if (this.model) this.model.set(data);
    for (const [name, value] of Object.entries(data)) {
      if (this._repeats?.[name]) this._repeats[name].setValue(value);
      else if (this._cards?.[name]) this._cards[name].setValue(value);
      else if (this._sliders?.[name]) this._sliders[name].setValue(value, {silent:true});
      else if (this._choosers?.[name]) this._choosers[name].setValue(value);
      else if (!this._dropzones?.[name] && !this._signatures?.[name]) {
        for (const el of this._group(name)?.querySelectorAll('input, select, textarea') || []) {
          if (el.type === 'checkbox') el.checked = Array.isArray(value) ? value.map(String).includes(el.value) : !!value;
          else if (el.type === 'radio') el.checked = String(value) === el.value;
          else if (el.type === 'select-multiple') {
            for (const option of el.options) option.selected = (value || []).includes(option.value);
          } else if (el.type !== 'file') el.value = value ?? '';
          el.dispatchEvent(new Event('input'));
        }
      }
    }
    this._visibility();
  }

  /**
   * Validate entire form
   * @returns {boolean}
   */
  validate() {
    this._visibility();
    this._summarise = false;
    this.errors = {};
    let isValid = true;

    for (const fieldName in this.schema) {
      const fieldValid = this.validateField(fieldName);
      if (!fieldValid) {
        isValid = false;
      }
    }

    this._summarise = !!this.options.errorSummary;
    if (this._summarise) errorSummary(this);
    return isValid;
  }

  /**
   * Validate single field
   * @param {string} fieldName
   * @returns {boolean}
   */
  validateField(fieldName) {
    const fieldDef = this.schema[fieldName];
    if (!fieldDef || this._group(fieldName)?.hidden) return true;

    const value = this._getFieldValueByName(fieldName);

    try {
      // Schema-based validation
      const validationResult = this._validateFieldValue(fieldName, value, fieldDef);
      if (!validationResult.valid) {
        this.setFieldError(fieldName, validationResult.error);
        return false;
      }

      // Use model validation if available
      if (this.model && this.model._validateField && value != null && value !== '') {
        const result = this.model._validateField(fieldName, value);
        if (!result.valid) {
          this.setFieldError(fieldName, result.error);
          return false;
        }
      }

      this.clearFieldError(fieldName);
      return true;
    } catch (error) {
      this.setFieldError(fieldName, error.message);
      return false;
    }
  }

  /**
   * Set field error
   * @param {string} fieldName
   * @param {string} message
   * @returns {void}
   */
  setFieldError(fieldName, message) {
    this.errors[fieldName] = message;
    const errorEl = this.formElement?.querySelector(`[data-error-for="${cssString(fieldName)}"]`);
    if (errorEl) {
      const input = this._focusControl(fieldName);
      if (!errorEl.id) errorEl.id = 'dm-field-error-' + ++fieldSequence;
      input?.setAttribute('aria-invalid', 'true');
      input?.setAttribute('aria-errormessage', errorEl.id);
      errorEl.textContent = message;
      errorEl.style.display = 'block';
      errorEl.parentElement.classList.add('has-error');
    }
    if (this._summarise) errorSummary(this);
  }

  /**
   * Clear field error
   * @param {string} fieldName
   * @returns {void}
   */
  clearFieldError(fieldName) {
    delete this.errors[fieldName];
    const errorEl = this.formElement?.querySelector(`[data-error-for="${cssString(fieldName)}"]`);
    if (errorEl) {
      const input = this._focusControl(fieldName);
      input?.removeAttribute('aria-invalid');
      input?.removeAttribute('aria-errormessage');
      errorEl.textContent = '';
      errorEl.style.display = 'none';
      errorEl.parentElement.classList.remove('has-error');
    }
    if (this._summarise) errorSummary(this);
  }

  /**
   * Handle form submission: validate, then call `onSubmit` or `onValidationError`.
   * @returns {FormSubmitResult}
   */
  handleSubmit() {
    const isValid = this.validate();
    const data = this.getSubmitData();
    if (!isValid && this.options.errorSummary) this.formElement?.querySelector('[data-error-summary]')?.focus();

    if (isValid && this.options.onSubmit) {
      this.options.onSubmit(data, this);
    } else if (!isValid && this.options.onValidationError) {
      this.options.onValidationError(this.errors, this);
    }

    return {isValid, data, errors: this.errors};
  }

  /**
   * Get value from form field element
   * @private
   */
  _getFieldValue(element) {
    const {type, name} = element;
    if (type === 'file') return element.multiple ? Array.from(element.files) : element.files[0] ?? null;

    if (type === 'checkbox') {
      // Handle checkbox groups
      if (name.endsWith('[]')) {
        const checkboxes = this.formElement.querySelectorAll(`input[name="${cssString(name)}"]:checked`);
        return Array.from(checkboxes).map(cb => cb.value);
      }
      return element.checked;
    }

    if (type === 'radio') {
      const checked = this.formElement.querySelector(`input[name="${cssString(name)}"]:checked`);
      return checked ? checked.value : null;
    }

    if (type === 'select-multiple') return Array.from(element.selectedOptions, o => o.value);
    if (type === 'number' || type === 'range') {
      return element.value === '' ? null : Number(element.value);
    }

    return element.value;
  }

  /**
   * Get field value by field name
   * @param {string} fieldName
   * @returns {any}
   */
  _getFieldValueByName(fieldName) {
    if (this._repeats?.[fieldName]) return this._repeats[fieldName].getValue();
    if (this._cards?.[fieldName]) return this._cards[fieldName].getValue();
    if (this.schema[fieldName]?.type === 'checkbox-group' && this.formElement) {
      return Array.from(this._group(fieldName)?.querySelectorAll('input:checked') || [], el => el.value);
    }
    // Chooser values are read directly from the control instance - they
    // don't live in a single name= input but in the chooser's internal state.
    if (this._choosers && this._choosers[fieldName]) {
      return this._choosers[fieldName].getValue();
    }
    if (this._sliders && this._sliders[fieldName]) {
      return this._sliders[fieldName].getValue();
    }
    if (this._dropzones && this._dropzones[fieldName]) {
      return this._dropzones[fieldName].getFiles();
    }

    if (this.formElement) {
      const element = this.formElement.querySelector(`[name="${cssString(fieldName)}"]`);
      if (element) {
        return this._getFieldValue(element);
      }
    }

    // Fallback to data/model
    return this.model ? this.model.get(fieldName) : this.data[fieldName];
  }

  /**
   * Validate field value against schema definition
   * @private
   */
  _validateFieldValue(fieldName, value, fieldDef) {
    const isEmpty = value == null || value === '' || (Array.isArray(value) && value.length === 0);

    // Required check
    if (fieldDef.required && (isEmpty || (typeof value === 'string' && !value.trim()) ||
        (['checkbox', 'boolean'].includes(fieldDef.type) && value === false))) {
      return {valid: false, error: `${fieldDef.label || fieldName} is required`};
    }

    // Skip further validation if value is empty and not required
    if (isEmpty) {
      return {valid: true};
    }

    const mask = fieldDef.formConfig?.mask;
    if (mask && /^(string|text|tel)$/.test(fieldDef.type || 'string') && !/\d/.test(mask) &&
        String(value).replace(/\D/g, '').length < mask.split('#').length - 1) {
      return {valid:false, error:'Complete the required digits'};
    }

    // Type validation
    if (fieldDef.type === 'email' && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        return {valid: false, error: 'Please enter a valid email address'};
      }
    }

    if (fieldDef.type === 'number' && value !== null) {
      const num = Number(value);
      if (isNaN(num)) {
        return {valid: false, error: 'Please enter a valid number'};
      }

      if (fieldDef.min != null && num < fieldDef.min) {
        return {valid: false, error: `Value must be at least ${fieldDef.min}`};
      }

      if (fieldDef.max != null && num > fieldDef.max) {
        return {valid: false, error: `Value must be no more than ${fieldDef.max}`};
      }
    }

    // String length validation
    if (typeof value === 'string') {
      if (fieldDef.minLength && value.length < fieldDef.minLength) {
        return {valid: false, error: `Must be at least ${fieldDef.minLength} characters`};
      }

      if (fieldDef.maxLength && value.length > fieldDef.maxLength) {
        return {valid: false, error: `Must be no more than ${fieldDef.maxLength} characters`};
      }
    }

    // Pattern validation
    if (fieldDef.pattern && typeof value === 'string') {
      const pattern = new RegExp(fieldDef.pattern);
      if (!pattern.test(value)) {
        return {valid: false, error: fieldDef.formConfig?.hint || 'Invalid format'};
      }
    }

    // Custom validation function
    if (fieldDef.validate && typeof fieldDef.validate === 'function') {
      try {
        // Get current form data for cross-field validation
        const currentFormData = this.getSubmitData();
        const result = fieldDef.validate(value, currentFormData);
        // The model's rule: false fails, a string fails with that message, anything else passes
        if (result === false || typeof result === 'string') {
          return {valid: false, error: result || 'Validation failed'};
        }
      } catch (error) {
        return {valid: false, error: error.message || 'Validation error'};
      }
    }

    return {valid: true};
  }
}

/** @typedef {typeof forms} Forms */

/**
 * Forms module
 */
export const forms = {
  /**
   * Create a new form builder instance (call `renderTo()` to put it on the page)
   * @param {FormBlueprint} schema
   * @param {Record<string, any>} [data] - Initial values
   * @param {FormOptions} [options]
   * @returns {FormInstance}
   */
  create(schema, data = {}, options = {}) {
    return new Forma(schema, data, options);
  },

  /**
   * Render form into element
   * @param {string|HTMLElement} selector - Container (its content is replaced)
   * @param {FormBlueprint} schema
   * @param {Record<string, any>} [data] - Initial values
   * @param {FormOptions} [options]
   * @returns {HTMLElement} The container
   */
  render(selector, schema, data = {}, options = {}) {
    const form = new Forma(schema, data, options);
    return form.renderTo(selector);
  },

  /**
   * Create wizard form (multi-step form)
   * @param {string|HTMLElement} selector - Container
   * @param {FormWizardOptions} options
   * @returns {FormWizard}
   */
  wizard(selector, options = {}) {
    if (!options.schema) {
      throw new Error('Wizard options must include a schema with steps array');
    }

    const {schema: {steps = []}, data = {}, ...wizardOptions} = options;
    const wizardId = `wizard-${++fieldSequence}`;
    let currentStep = 0;
    let stepData = {...data};
    let wizardElement = null;

    // Get target element
    const targetElement = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!targetElement) {
      throw new Error(`Wizard target element not found: ${selector}`);
    }

    // Validate steps
    if (!Array.isArray(steps) || steps.length === 0) {
      throw new Error('Wizard schema must contain a non-empty steps array');
    }

    // Ensure each step has required properties
    steps.forEach((step, index) => {
      if (!step.title) step.title = `Step ${index + 1}`;
      if (!step.fields) throw new Error(`Step ${index} is missing fields array`);
    });

    function renderStep(stepIndex) {
      const step = steps[stepIndex];
      stepForm = new Forma(step.fields, stepData, {
        ...wizardOptions,
        layout: step.layout || wizardOptions.layout || 'stacked',
        showSubmitButton: false // Wizard has its own buttons
      });

      const isFirstStep = stepIndex === 0;
      const isLastStep = stepIndex === steps.length - 1;

      return `
                <div id="${wizardId}" class="wizard">
                    <div class="wizard-step active card" data-step="${stepIndex}">
                        <div class="card-header wizard-header">
                            <div class="wizard-progress mb-3">
                                <div class="wizard-progress-bar" style="width: ${((stepIndex + 1) / steps.length) * 100}%"></div>
                            </div>
                            <div class="wizard-step-info">
                                <h5 class="wizard-step-title card-title mb-2">${cleanInline(step.title)}</h5>
                                ${step.description ? `<p class="wizard-step-description card-subtitle text-muted mb-2">${cleanInline(step.description)}</p>` : ''}
                                <small class="text-muted">Step ${stepIndex + 1} of ${steps.length}</small>
                            </div>
                        </div>
                        <div class="card-body wizard-content">
                            ${stepForm.render()}
                        </div>
                        <div class="card-footer wizard-nav d-flex justify-content-between">
                            <button type="button" class="btn btn-secondary wizard-prev" ${isFirstStep ? 'style="visibility: hidden;"' : ''}>
                                ${cleanInline(wizardOptions.prevText || 'Previous')}
                            </button>
                            <button type="button" class="btn btn-primary wizard-${isLastStep ? 'submit' : 'next'}">
                                ${cleanInline(isLastStep ? (wizardOptions.finishText || 'Finish') : (wizardOptions.nextText || 'Next'))}
                            </button>
                        </div>
                    </div>
                </div>
            `;
    }

    // The step's live Forma: it owns the step's slider / dropzone / chooser controls,
    // which hold values the raw inputs cannot (a [low, high] pair, File objects).
    let stepForm = null;

    function destroyStep() {
      if (stepForm) stepForm.destroy();
      stepForm = null;
    }

    // A hidden answer from a previous visit must not leak into the final submission.
    function collectStep() {
      const values = stepForm.getSubmitData();
      for (const name of Object.keys(stepForm.schema)) {
        if (!Object.hasOwn(values, name)) delete stepData[name];
      }
      return values;
    }

    // Keep what was typed on the step being left, valid or not, so going back loses nothing
    function keepStep() {
      const formElement = wizardElement?.querySelector('form');
      if (formElement) Object.assign(stepData, collectStep());
    }

    // Validate the step with the Forma that holds its controls
    function validateStep(formElement) {
      if (!stepForm) return true;
      stepForm.formElement = formElement;
      const valid = stepForm.validate();
      if (!valid && stepForm.options.errorSummary) formElement.querySelector('[data-error-summary]')?.focus();
      return valid;
    }

    function updateWizard() {
      // Leaving a step tears its controls down (dropzones guard the document)
      destroyStep();
      targetElement.innerHTML = renderStep(currentStep);
      wizardElement = targetElement.querySelector(`#${wizardId}`);
      if (!wizardElement) return;

      // Bind form events for current step
      const formElement = wizardElement.querySelector('form');
      if (formElement) {
        stepForm._bindEvents(formElement);
      }

      // Bind wizard navigation
      const prevBtn = wizardElement.querySelector('.wizard-prev');
      const nextBtn = wizardElement.querySelector('.wizard-next');
      const submitBtn = wizardElement.querySelector('.wizard-submit');

      if (stepForm) stepForm._wizardSubmit = () => (nextBtn || submitBtn)?.click();

      if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
          e.preventDefault();
          if (currentStep > 0) {
            keepStep();
            if (wizardOptions.onStepChange) {
              wizardOptions.onStepChange(currentStep - 1, stepData);
            }
            currentStep--;
            updateWizard();
          }
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
          e.preventDefault();

          Object.assign(stepData, collectStep());
          const currentForm = stepForm;
          const isValid = validateStep(formElement);

          if (wizardOptions.onValidation) {
            wizardOptions.onValidation(isValid, currentForm?.errors || [], currentStep);
          }

          if (!isValid) {
            return; // Stay on current step if validation fails
          }

          if (currentStep < steps.length - 1) {
            if (wizardOptions.onStepChange) {
              wizardOptions.onStepChange(currentStep + 1, stepData);
            }
            currentStep++;
            updateWizard();
          }
        });
      }

      if (submitBtn) {
        submitBtn.addEventListener('click', async (e) => {
          e.preventDefault();

          Object.assign(stepData, collectStep());
          const currentForm = stepForm;
          const isValid = validateStep(formElement);

          if (wizardOptions.onValidation) {
            wizardOptions.onValidation(isValid, currentForm?.errors || [], currentStep);
          }

          if (!isValid) {
            return; // Stay on current step if validation fails
          }

          // nextStep() and goToStep() move on without validating, so check every
          // other step against what was collected and show the first that fails.
          const invalidStep = steps.findIndex((step, index) => {
            if (index === currentStep) return false;
            const fields = Object.fromEntries(Object.entries(step.fields).filter(([, def]) =>
              !def.formConfig?.visibleWhen || def.formConfig.visibleWhen(stepData)));
            return !new Forma(fields, stepData).validate();
          });
          if (invalidStep !== -1) {
            if (wizardOptions.onStepChange) {
              wizardOptions.onStepChange(invalidStep, stepData);
            }
            currentStep = invalidStep;
            updateWizard();
            validateStep(wizardElement.querySelector('form'));
            return;
          }

          // Call onSubmit callback
          if (wizardOptions.onSubmit) {
            submitBtn.disabled = true;
            try {
              await wizardOptions.onSubmit(stepData, currentForm);
            } catch (error) {
              if (wizardOptions.onError) {
                wizardOptions.onError(error, stepData, currentForm);
              }
            } finally { submitBtn.disabled = false; }
          }
        });
      }
    }

    // Initialize wizard
    updateWizard();

    // Return wizard control object
    return {
      nextStep: () => {
        if (currentStep < steps.length - 1) {
          keepStep();
          if (wizardOptions.onStepChange) {
            wizardOptions.onStepChange(currentStep + 1, stepData);
          }
          currentStep++;
          updateWizard();
        }
      },
      prevStep: () => {
        if (currentStep > 0) {
          keepStep();
          if (wizardOptions.onStepChange) {
            wizardOptions.onStepChange(currentStep - 1, stepData);
          }
          currentStep--;
          updateWizard();
        }
      },
      goToStep: (stepIndex) => {
        if (stepIndex >= 0 && stepIndex < steps.length) {
          keepStep();
          if (wizardOptions.onStepChange) {
            wizardOptions.onStepChange(stepIndex, stepData);
          }
          currentStep = stepIndex;
          updateWizard();
        }
      },
      getCurrentStep: () => currentStep,
      getStepData: () => ({...stepData}),
      setStepData: (data) => {
        Object.assign(stepData, data);
        updateWizard();
      },
      validate: () => {
        const formElement = wizardElement?.querySelector('form');
        return formElement ? validateStep(formElement) : true;
      },
      getElement: () => wizardElement,
      /** Tear down the current step's controls and remove the wizard. */
      destroy: () => {
        destroyStep();
        wizardElement?.remove();
        wizardElement = null;
      }
    };
  },

  /**
   * Create modal form (integration with existing modal system). The modal is added to the page
   * at once, hidden; call `open()`.
   * @param {FormBlueprint} schema
   * @param {Record<string, any>} [data] - Initial values
   * @param {FormModalOptions} [options]
   * @returns {FormModal}
   */
  modal(schema, data = {}, options = {}) {
    const formId = `form-${Date.now()}`;
    let modal = null;

    const form = new Forma(schema, data, {
      ...options,
      showSubmitButton: false, // Modal has its own buttons
      onSubmit: async (formData, formInstance) => {
        if (options.onSave) {
          try {
            await options.onSave(formData, formInstance);
            if (options.closeOnSave !== false && modal) {
              modal.close();
            }
          } catch (error) {
            if (options.onError) {
              options.onError(error, formData, formInstance);
            }
          }
        }
      }
    });

    // Create a simple modal HTML structure
    const modalHTML = `
            <div class="modal" id="modal-${formId}" style="display: none;">
                <div class="modal-header">
                    <h3 class="modal-title">${cleanInline(options.title || 'Form')}</h3>
                    <button type="button" class="modal-close" data-action="close">&times;</button>
                </div>
                <div class="modal-body">
                    ${form.render()}
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-action="close">Cancel</button>
                    <button type="button" class="btn btn-primary" data-action="save">${cleanInline(options.saveText || 'Save')}</button>
                </div>
            </div>
        `;

    // Create modal backdrop
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.style.display = 'none';

    // Add modal to page
    const modalElement = document.createElement('div');
    modalElement.innerHTML = modalHTML;
    const modalDiv = modalElement.firstElementChild;

    document.body.appendChild(backdrop);
    document.body.appendChild(modalDiv);

    // Create modal control object
    modal = {
      open() {
        backdrop.style.display = 'block';
        modalDiv.style.display = 'block';
        setTimeout(() => {
          backdrop.classList.add('active');
          modalDiv.classList.add('active');
        }, 10);

        // Bind form events
        const formElement = modalDiv.querySelector('form');
        if (formElement) {
          form._bindEvents(formElement);
        }

        // Handle modal buttons
        modalDiv.querySelectorAll('[data-action="close"]').forEach(btn => {
          btn.addEventListener('click', () => this.close());
        });

        modalDiv.querySelector('[data-action="save"]').addEventListener('click', () => {
          const formElement = modalDiv.querySelector('form');
          if (formElement) {
            const submitEvent = new Event('submit', {cancelable: true});
            formElement.dispatchEvent(submitEvent);
          }
        });

        // Close on backdrop click
        backdrop.addEventListener('click', (e) => {
          if (e.target === backdrop) {
            this.close();
          }
        });
      },

      close() {
        form.destroy();
        backdrop.classList.remove('active');
        modalDiv.classList.remove('active');
        setTimeout(() => {
          backdrop.style.display = 'none';
          modalDiv.style.display = 'none';
          // Clean up
          backdrop.remove();
          modalDiv.remove();
        }, 300);
      },

      isOpen() {
        return modalDiv.style.display !== 'none';
      }
    };

    return modal;
  },

  /**
   * CRUD Helper - Complete Create, Read, Update, Delete functionality
   * @param {FormCrudConfig} config
   * @returns {FormCrud}
   */
  crud(config) {
    if (!config.schema) {
      throw new Error('CRUD config must include a schema');
    }

    if (!config.endpoint) {
      throw new Error('CRUD config must include an API endpoint');
    }

    const {
      schema,
      endpoint,
      tableSelector,
      title = 'Manage Items',
      primaryKey = 'id',
      displayField = 'name',
      headers = {},
      onError = (error) => console.error('CRUD Error:', error),
      onSuccess = (message) => console.log('CRUD Success:', message)
    } = config;

    let table = null;
    let data = [];

    const crud = {
      // Initialize CRUD interface
      async init() {
        await this.loadData();
        this.createTable();
        this.bindEvents();
      },

      // Load data from API
      async loadData() {
        try {
          const apiUrl = window.Domma?.auth?.getApiUrl?.() || '';
          const token = window.Domma?.auth?.token;
          const authHeaders = token ? {Authorization: `Bearer ${token}`} : {};

          const response = await window.Domma.http.get(endpoint, {
            headers: {...headers, ...authHeaders}
          });

          if (response.success) {
            data = response.data || [];
          } else {
            throw new Error(response.message || 'Failed to load data');
          }
        } catch (error) {
          onError(error);
          throw error;
        }
      },

      // Create data table
      createTable() {
        if (!tableSelector) return;

        // Generate columns from schema
        const columns = Object.entries(schema).map(([key, def]) => ({
          key,
          title: def.label || (window.Domma?.utils || utils).capitalize(key),
          sortable: true,
          render: def.tableRender
        }));

        // Add actions column
        columns.push({
          key: 'actions',
          title: 'Actions',
          sortable: false,
          render: (value, row) => {
            const editIcon = window.Domma.icons.html('edit', {
              size: 16,
              class: 'inline-icon',
              colour: 'var(--dm-info-light, #a5d8ff)',
              attrs: {style: 'margin-right: 4px;'}
            });
            const trashIcon = window.Domma.icons.html('trash', {
              size: 16,
              class: 'inline-icon',
              colour: 'var(--dm-danger-light, #ffacac)',
              attrs: {style: 'margin-right: 4px;'}
            });
            return `
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-primary crud-edit-btn" data-id="${escapeHtml(row[primaryKey])}">
                                ${editIcon}
                                Edit
                            </button>
                            <button class="btn btn-danger crud-delete-btn" data-id="${escapeHtml(row[primaryKey])}">
                                ${trashIcon}
                                Delete
                            </button>
                        </div>
                    `
          }
        });

        table = window.Domma.tables.create(tableSelector, {
          data,
          columns,
          pagination: true,
          pageSize: 25,
          striped: true,
          selectable: true,
          selectionMode: 'multiple',
          exportPanel: true,
          exportOptions: ['text', 'csv', 'excel', 'json'],
          columnToggle: true,
          regexSearch: true,
          persistSettings: true,
          storageKey: `domma-crud-${title.toLowerCase().replace(/\s+/g, '-')}`
        });

        // Initialize icons in the action buttons
        this.initializeTableIcons();
      },

      // Initialize icons in table action buttons
      initializeTableIcons() {
        // Use setTimeout to ensure DOM is ready
        setTimeout(() => {
          const iconElements = document.querySelectorAll('[data-icon]');
          iconElements.forEach(element => {
            const iconName = element.getAttribute('data-icon');
            if (window.Domma && window.Domma.icons && window.Domma.icons.render) {
              const svgIcon = window.Domma.icons.render(iconName, {
                size: 16,
                class: 'inline-icon'
              });
              if (svgIcon) {
                element.innerHTML = ''; // Clear existing content
                element.appendChild(svgIcon);
              }
            }
          });
        }, 100);
      },

      // Bind event handlers
      bindEvents() {
        // Add button
        const addBtn = document.querySelector('.crud-add-btn');
        if (addBtn) {
          addBtn.addEventListener('click', () => this.create());
        }

        // Edit and delete buttons: delegated on this instance's own table, so two
        // cruds on a page do not answer each other's clicks. closest() takes a
        // click on the icon inside the button.
        const root = typeof tableSelector === 'string' ? document.querySelector(tableSelector) : tableSelector;
        root?.addEventListener('click', (e) => {
          const btn = e.target.closest('.crud-edit-btn, .crud-delete-btn');
          if (!btn || !root.contains(btn)) return;
          const id = btn.getAttribute('data-id');
          if (btn.matches('.crud-edit-btn')) this.edit(id);
          else this.delete(id);
        });

        // Refresh button
        const refreshBtn = document.querySelector('.crud-refresh-btn');
        if (refreshBtn) {
          refreshBtn.addEventListener('click', () => this.refresh());
        }
      },

      // Create new item
      async create() {
        const modal = forms.modal(schema, {}, {
          title: `Create New ${title.slice(7)}`, // Remove "Manage " prefix
          size: 'xl',
          saveText: 'Create',
          showSubmitButton: false, // Modal has its own buttons
          onSave: async (formData) => {
            try {
              const apiUrl = window.Domma?.auth?.getApiUrl?.() || '';
              const token = window.Domma?.auth?.token;
              const authHeaders = token ? {Authorization: `Bearer ${token}`} : {};

              const response = await window.Domma.http.post(endpoint, formData, {
                headers: {...headers, ...authHeaders}
              });

              if (!response.success) {
                throw new Error(response.message || 'Failed to create item');
              }

              onSuccess('Item created successfully');
              await this.refresh();
            } catch (error) {
              onError(error);
              throw error;
            }
          }
        });

        modal.open();
      },

      // Edit existing item
      async edit(id) {
        const item = data.find(d => d[primaryKey] == id);
        if (!item) {
          onError(new Error('Item not found'));
          return;
        }

        const modal = forms.modal(schema, item, {
          title: `Edit ${escapeHtml(item[displayField] || 'Item')}`, // record data: text
          size: 'xl',
          saveText: 'Update',
          showSubmitButton: false, // Modal has its own buttons
          onSave: async (formData) => {
            try {
              const apiUrl = window.Domma?.auth?.getApiUrl?.() || '';
              const token = window.Domma?.auth?.token;
              const authHeaders = token ? {Authorization: `Bearer ${token}`} : {};

              const response = await window.Domma.http.put(`${endpoint}/${id}`, formData, {
                headers: {...headers, ...authHeaders}
              });

              if (!response.success) {
                throw new Error(response.message || 'Failed to update item');
              }

              onSuccess('Item updated successfully');
              await this.refresh();
            } catch (error) {
              onError(error);
              throw error;
            }
          }
        });

        modal.open();
      },

      // Delete item with confirmation
      async delete(id) {
        const item = data.find(d => d[primaryKey] == id);
        if (!item) {
          onError(new Error('Item not found'));
          return;
        }

        // Not escaped here: E.confirm cleans its message itself (to b/i/em/strong/br
        // with DOMPurify, to plain text without), so escaping first showed "&lt;".
        const confirmed = await window.Domma.elements.confirm(
          `Are you sure you want to delete "${item[displayField] || 'this item'}"?\n\nThis action cannot be undone.`,
          {
            title: 'Confirm Delete',
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'warning'
          }
        );

        if (!confirmed) return;

        try {
          const apiUrl = window.Domma?.auth?.getApiUrl?.() || '';
          const token = window.Domma?.auth?.token;
          const authHeaders = token ? {Authorization: `Bearer ${token}`} : {};

          const response = await window.Domma.http.delete(`${endpoint}/${id}`, {
            headers: {...headers, ...authHeaders}
          });

          if (!response.success) {
            throw new Error(response.message || 'Failed to delete item');
          }

          onSuccess('Item deleted successfully');
          await this.refresh();
        } catch (error) {
          onError(error);
        }
      },

      // Refresh table data
      async refresh() {
        try {
          await this.loadData();
          if (table) {
            table.setData(data);
            // Re-initialize icons after data update
            this.initializeTableIcons();
          }
        } catch (error) {
          // Error already handled in loadData
        }
      },

      // Get current data
      getData: () => [...data],

      // Get table instance
      getTable: () => table,

      // Add item to local data (for real-time updates)
      addItem: (item) => {
        data.push(item);
        if (table) table.setData(data);
      },

      // Update item in local data
      updateItem: (id, updates) => {
        const index = data.findIndex(d => d[primaryKey] == id);
        if (index !== -1) {
          data[index] = {...data[index], ...updates};
          if (table) table.setData(data);
        }
      },

      // Remove item from local data
      removeItem: (id) => {
        const index = data.findIndex(d => d[primaryKey] == id);
        if (index !== -1) {
          data.splice(index, 1);
          if (table) table.setData(data);
        }
      }
    };

    return crud;
  }
};