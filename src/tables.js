/**
 * Domma Tables Module
 * DataTable-like functionality
 */

import {workbook} from './table-xlsx.js';
import {tableTools, decorateHeader, mountViewport, captureFocus, restoreFocus} from './table-controls.js';
import {utils} from './utils.js';
import {icons} from './icons.js';
import {storage} from './storage.js';
import {escapeHtml} from './escape.js';

/** @typedef {Record<string, any>} TableRow A data row - a plain object keyed by column key. */

/** @typedef {'asc'|'desc'} SortDirection */

/** @typedef {'single'|'multiple'} SelectionMode */

/** @typedef {'auto'|'page'|'selected'|'filtered'|'all'} ExportScope */
/** @typedef {'csv'|'json'|'excel'|'xlsx'} ExportFormat Formats `download()` writes (anything else is written as JSON). */

/** @typedef {'copy'|'text'|'csv'|'excel'|'xlsx'|'json'} TableExportOption Buttons the export panel can show ('copy' is an alias of 'text'). */

/** @typedef {'sort'|'filter'|'page'|'select'|'edit'|'render'|'export'} TableEventType */

/**
 * Column filter operators. Text comparisons are case-insensitive; 'between' takes `[min, max]`,
 * 'in' takes an array of values. An unknown operator compares as 'equals'.
 * @typedef {'equals'|'contains'|'startsWith'|'endsWith'|'gt'|'lt'|'gte'|'lte'|'between'|'in'|'range'} FilterOperator
 */

/**
 * A column as passed in `options.columns` (a plain string is shorthand for `{key}`).
 * @typedef {object} ColumnDefinition
 * @property {string} key - Column key in the data object
 * @property {string} [title] - Header text (defaults to the key)
 * @property {boolean} [sortable] - false turns sorting off for this column (also off when `options.sortable` is false)
 * @property {boolean} [filterable] - false marks the column as not filterable
 * @property {boolean} [editable] - Double-click to edit the cell (needs `options.editable`)
 * @property {string|number} [width] - Column width; a number is pixels
 * @property {(value: any, row: TableRow, index: number) => string} [render] - Cell HTML (set as innerHTML)
 * @property {any[]} [filterOptions] - Stored on the column for custom filter UIs
 * @property {'text'|'number'|'date'|'checkbox'|'select'} [editor]
 * @property {(value:any,row:TableRow)=>boolean|string|void} [validate]
 * @property {'sum'|'count'|'avg'|'min'|'max'} [aggregate]
 * @property {boolean} [pinned]
 * @property {boolean} [visible] - false starts the column hidden
 */

/**
 * A column after normalisation, as `getColumns()` returns it.
 * @typedef {object} TableColumn
 * @property {string} key
 * @property {string} title
 * @property {boolean} sortable
 * @property {boolean} filterable
 * @property {boolean} editable
 * @property {string|number|null} width
 * @property {((value: any, row: TableRow, index: number) => string)|null} render
 * @property {any[]|null} filterOptions
 * @property {boolean} visible
 * @property {ColumnDefinition['editor']} [editor]
 * @property {ColumnDefinition['validate']} [validate]
 * @property {ColumnDefinition['aggregate']} [aggregate]
 * @property {boolean} [pinned]
 */

/**
 * @typedef {object} SortState
 * @property {string} column
 * @property {SortDirection} direction
 */

/**
 * @typedef {object} FilterState
 * @property {string} column
 * @property {any} value
 * @property {FilterOperator} [operator]
 */

/**
 * @typedef {object} PageInfo
 * @property {number} page - Current page (1-based)
 * @property {number} pageSize
 * @property {number} totalPages
 * @property {number} totalRows - Rows after filtering
 * @property {number} startRow - 1-based index of the first row on the page
 * @property {number} endRow - 1-based index of the last row on the page
 */

/**
 * Payload of `onSort`: `sort()` sends column + direction + sorts, `sortMultiple()` sends sorts only.
 * @typedef {object} TableSortEvent
 * @property {string} [column]
 * @property {SortDirection} [direction]
 * @property {SortState[]} sorts
 */

/**
 * Payload of `onFilter`: `type: 'search'` from `search()`, `type: 'column'` from `filter()`.
 * @typedef {object} TableFilterEvent
 * @property {'search'|'column'} type
 * @property {string} [query]
 * @property {boolean} [isRegex]
 * @property {string} [column]
 * @property {any} [value]
 * @property {FilterOperator} [operator]
 */

/**
 * Payload of `onEdit`.
 * @typedef {object} TableEditEvent
 * @property {TableRow} row
 * @property {string} column
 * @property {any} oldValue
 * @property {any} newValue
 */

/**
 * Payload of `onExport`.
 * @typedef {object} TableExportEvent
 * @property {ExportFormat|'clipboard'} format
 * @property {string} [filename]
 * @property {number} rowCount
 * @property {boolean} [selectedOnly]
 */

/**
 * What an event callback receives: sort -> TableSortEvent, filter -> TableFilterEvent,
 * page -> PageInfo, select -> the selected rows, edit -> TableEditEvent, render -> the table.
 * @typedef {TableSortEvent|TableFilterEvent|PageInfo|TableRow[]|TableEditEvent|TableInstance|TableExportEvent} TableEventData
 */

/**
 * @callback TableEventCallback
 * @param {TableEventData} data - What each event sends: see TableEventData
 * @returns {void}
 */

/**
 * CSS class names the table renders with.
 * @typedef {object} TableClasses
 * @property {string} [wrapper]
 * @property {string} [table]
 * @property {string} [header]
 * @property {string} [body]
 * @property {string} [row]
 * @property {string} [cell]
 * @property {string} [selected]
 * @property {string} [sorted]
 * @property {string} [sortAsc]
 * @property {string} [sortDesc]
 * @property {string} [pagination]
 * @property {string} [search]
 */

/**
 * @typedef {{label:string, action:(rows:TableRow[], table:TableInstance)=>void}} TableAction
 * @typedef {{page:number,pageSize:number,sorts:SortState[],filters:FilterState[],search:string,regex:boolean,signal:AbortSignal}} TableQuery
 */
/**
 * @typedef {object} TableOptions
 * @property {(query:TableQuery)=>Promise<{rows:TableRow[],total:number}>} [dataSource]
 * @property {(error:unknown)=>void} [onError]
 * @property {boolean} [virtual] - Local fixed-height rows, without groups or details
 * @property {number} [height] - Viewport pixels
 * @property {number} [rowHeight]
 * @property {boolean} [stickyHeader]
 * @property {boolean} [reorderable]
 * @property {'compact'|'comfortable'|'spacious'} [density]
 * @property {boolean} [mobileCards]
 * @property {string} [groupBy]
 * @property {(row:TableRow)=>string|Node} [detail]
 * @property {TableAction[]} [rowActions]
 * @property {TableAction[]} [bulkActions]
 * @property {boolean} [contextMenu]
 * @property {boolean} [filterPanel]
 * @property {boolean} [highlight]
 * @property {boolean} [savedViews]
 * @property {number} [undoLimit]
 * @property {boolean} [printable]
 * @property {string} [emptyText]
 * @property {boolean} [exportScopes]
 * @property {TableRow[]} [data] - Initial data
 * @property {Array<ColumnDefinition|string>} [columns] - Column definitions
 * @property {string} [rowKey] - Row identity field for select / update / remove (default 'id')
 * @property {boolean} [sortable] - Enable sorting (default true)
 * @property {boolean} [multiSort] - Allow sorting by several columns (default false)
 * @property {SortState|null} [defaultSort] - Sort applied on first render
 * @property {boolean} [filterable] - Enable filtering (default true)
 * @property {boolean} [searchable] - Show the search box (default true)
 * @property {string} [searchPlaceholder] - Search box placeholder (default 'Search...')
 * @property {boolean} [pagination] - Enable pagination (default true)
 * @property {number} [pageSize] - Rows per page (default 10)
 * @property {number[]} [pageSizeOptions] - Page size choices (default [10, 25, 50, 100])
 * @property {boolean} [selectable] - Enable row selection (default false)
 * @property {SelectionMode} [selectionMode] - default 'single'
 * @property {boolean} [editable] - Enable cell editing on editable columns (default false)
 * @property {string} [editMode] - default 'cell'
 * @property {boolean} [resizable] - default true
 * @property {boolean|number} [loadingSkeleton] - Skeleton rows until the first setData()/addRow(): true = min(pageSize, 5), or a row count
 * @property {string} [loadingLabel] - Screen-reader status while loading (default 'Loading...')
 * @property {boolean} [striped] - Striped rows (default true)
 * @property {boolean} [hover] - Row hover colour (default true)
 * @property {boolean} [bordered] - default true
 * @property {boolean} [responsive] - default true
 * @property {string|null} [evenRowColor] - Named variant (see TableInstance.stripeColors), hex/rgb/hsl or var()
 * @property {string|null} [oddRowColor] - Named variant or colour
 * @property {string|null} [hoverColor] - Named variant (see TableInstance.hoverColors) or colour
 * @property {TableClasses} [classes] - CSS class names
 * @property {boolean} [exportPanel] - Show the export panel (default false)
 * @property {TableExportOption[]} [exportOptions] - Export panel buttons (default ['copy', 'csv', 'excel', 'json'])
 * @property {boolean} [columnToggle] - Show the column visibility menu (default false)
 * @property {boolean} [regexSearch] - Show the regex search toggle (default false)
 * @property {boolean} [persistSettings] - Remember column visibility/width, sorting and page size (default false)
 * @property {string|null} [storageKey] - Storage key (defaults to `domma-table-<element id>`)
 * @property {((event: TableSortEvent) => void)|null} [onSort]
 * @property {((event: TableFilterEvent) => void)|null} [onFilter]
 * @property {((info: PageInfo) => void)|null} [onPageChange]
 * @property {((selected: TableRow[], indices: number[]) => void)|null} [onSelect]
 * @property {((event: TableEditEvent) => void)|null} [onEdit]
 * @property {((table: TableInstance) => void)|null} [onRender]
 * @property {((event: TableExportEvent) => void)|null} [onExport]
 */

/**
 * Table Instance Class
 */
export class TableInstance {
    // Static color dictionaries for stripe and hover colors
    static stripeColors = {
        none: 'transparent',
        lighter: 'var(--dm-gray-100, #f8f9fa)',
        light: 'var(--dm-gray-200, #e9ecef)',
        medium: 'var(--dm-gray-300, #dee2e6)',
        dark: 'var(--dm-gray-400, #ced4da)',
        'primary-tint': 'rgba(100, 149, 237, 0.05)',
        'success-tint': 'rgba(40, 167, 69, 0.05)',
        'warning-tint': 'rgba(255, 193, 7, 0.05)',
        'danger-tint': 'rgba(220, 53, 69, 0.05)',
        'info-tint': 'rgba(23, 162, 184, 0.05)',
        default: 'var(--dm-table-stripe-bg, #f9f9f9)'
    };

    static hoverColors = {
        none: 'transparent',
        lighter: 'var(--dm-gray-200, #e9ecef)',
        light: 'var(--dm-gray-300, #dee2e6)',
        medium: 'var(--dm-gray-400, #ced4da)',
        dark: 'var(--dm-gray-500, #adb5bd)',
        default: 'var(--dm-hover-bg, #f0f0f0)'
    };

    /**
     * @param {string|HTMLElement|null} element - Container element or selector
     * @param {TableOptions} [options]
     */
    constructor(element, options = {}) {
        /** @type {HTMLElement|null} */
        this.element = typeof element === 'string'
            ? document.querySelector(element)
            : element;

        /** @type {TableOptions} */
        this.options = {
            // Data
            data: [],
            columns: [],
            rowKey: 'id',
            undoLimit: 10,
            density: 'comfortable',
            rowHeight: 44,
            height: 400,

            // Sorting
            sortable: true,
            multiSort: false,
            defaultSort: null,

            // Filtering
            filterable: true,
            searchable: true,
            searchPlaceholder: 'Search...',

            // Pagination
            pagination: true,
            pageSize: 10,
            pageSizeOptions: [10, 25, 50, 100],

            // Selection
            selectable: false,
            selectionMode: 'single',

            // Editing
            editable: false,
            editMode: 'cell',

            // Column features
            resizable: true,

            // Loading: skeleton rows until the first setData() / addRow().
            // true = min(pageSize, 5) rows, or a number of rows.
            loadingSkeleton: false,
            loadingLabel: 'Loading...',

            // UI
            striped: true,
            hover: true,
            bordered: true,
            responsive: true,

            // Stripe color configuration
            evenRowColor: null,      // null = transparent, or named variant / hex value
            oddRowColor: null,       // null = default '#f9f9f9', or named variant / hex value
            hoverColor: null,        // null = default '#f0f0f0', or named variant / hex value

            // Classes
            classes: {
                wrapper: 'domma-table-wrapper',
                table: 'domma-table',
                header: 'domma-table-header',
                body: 'domma-table-body',
                row: 'domma-table-row',
                cell: 'domma-table-cell',
                selected: 'domma-table-selected',
                sorted: 'domma-table-sorted',
                sortAsc: 'domma-table-sort-asc',
                sortDesc: 'domma-table-sort-desc',
                pagination: 'domma-table-pagination',
                search: 'domma-table-search'
            },

            // Export panel
            exportPanel: false,
            exportOptions: ['copy', 'csv', 'excel', 'json'],

            // Column visibility
            columnToggle: false,

            // Regex search toggle
            regexSearch: false,

            // Settings persistence
            persistSettings: false,        // Enable persistence of column visibility, sorting, page size
            storageKey: null,              // Custom storage key (defaults to table element id)

            // Callbacks
            onSort: null,
            onFilter: null,
            onPageChange: null,
            onSelect: null,
            onEdit: null,
            onRender: null,
            onExport: null,

            ...options
        };

        // State
        this._data = this._originalData = [...(this.options.data || [])];
        this._indexRows();
        this._history = [];
        this._dirty = new Set();
        this._expanded = new Set();
        this._controls = [];
        this._scrollTop = 0;
        this._total = 0;
        this._scope = 'auto';
        this._destroyed = false;
        this.ready = Promise.resolve();
        this._virtual = this.options.virtual && !this.options.dataSource &&
            !this.options.detail && !this.options.groupBy && !this.options.mobileCards;
        if (this._virtual) this.options.pagination = false;
        if (this.options.dataSource) this.options.pagination = true;
        this._filteredData = [...this._data];
        this._currentPage = 1;
        this._pageSize = Math.max(1, Math.floor(Number(this.options.pageSize) || 10));
        this._sorts = [];
        this._filters = [];
        this._searchQuery = '';
        this._selected = new Set();
        this._editingCell = null;
        this._eventListeners = new Map();
        this._columnDropdownOpen = false;
        this._searchIsRegex = false;
        // Data passed to the constructor has already arrived: no skeleton for it
        this._loading = !!this.options.loadingSkeleton && !(this.options.data && this.options.data.length);

        // Normalize columns
        /** @type {TableColumn[]} @private */
        this._columns = this.options.columns.map(col => ({
            ...(typeof col === 'object' ? col : {}),
            key: col.key || col.field || col,
            title: col.title || col.key || col.field || col,
            sortable: col.sortable !== false && this.options.sortable,
            filterable: col.filterable !== false,
            editable: col.editable || false,
            width: col.width || null,
            render: col.render || null,
            filterOptions: col.filterOptions || null,
            visible: col.visible !== false
        }));

        // Load saved settings if persistence is enabled
        if (this.options.persistSettings) {
            this._loadSettings();
        }

        this._init();
    }

    /** @private */
    _init() {
        if (!this.element) return;

        // Apply default sort if specified
        if (this.options.defaultSort && !this._sorts.length) {
            this._sorts = [this.options.defaultSort];
        }

        this._query();
    }

    // ============================================
    // Color Resolution Helpers
    // ============================================

    /**
     * Resolve a color value - supports named variants, CSS variables, and direct colors
     * @param {string} colorValue - Named variant (e.g., 'light') or direct color (e.g., '#fff')
     * @param {Object} colorMap - Dictionary to lookup named variants
     * @param {string} fallback - Fallback color if value is invalid
     * @returns {string} Resolved color value
     * @private
     */
    _resolveColor(colorValue, colorMap, fallback) {
        if (!colorValue) return fallback;

        // Check if it's a named variant
        if (colorMap[colorValue]) {
            return colorMap[colorValue];
        }

        // Check if it's a direct color value (hex, rgb, rgba, hsl, var())
        if (colorValue.startsWith('#') ||
            colorValue.startsWith('rgb') ||
            colorValue.startsWith('hsl') ||
            colorValue.startsWith('var(')) {
            return colorValue;
        }

        // Invalid value, return fallback
        return fallback;
    }

    /**
     * Get the stripe color configuration for a row
     * @param {number} rowIndex - The row index (0-based)
     * @returns {Object} Object with { background, hover } colors
     * @private
     */
    _getRowColors(rowIndex) {
        const opts = this.options;

        // Striping disabled
        if (!opts.striped) {
            return {
                background: 'transparent',
                hover: opts.hover ? this._resolveColor(
                    opts.hoverColor,
                    TableInstance.hoverColors,
                    TableInstance.hoverColors.default
                ) : 'transparent'
            };
        }

        // Determine if this is an even or odd row
        const isOddRow = rowIndex % 2 === 1;

        // Get base stripe colors
        const evenColor = this._resolveColor(
            opts.evenRowColor,
            TableInstance.stripeColors,
            'transparent'
        );

        const oddColor = this._resolveColor(
            opts.oddRowColor,
            TableInstance.stripeColors,
            TableInstance.stripeColors.default  // '#f9f9f9' - maintains current default
        );

        // Get hover color
        const hoverColor = opts.hover ? this._resolveColor(
            opts.hoverColor,
            TableInstance.hoverColors,
            TableInstance.hoverColors.default  // '#f0f0f0' - maintains current default
        ) : null;

        return {
            background: isOddRow ? oddColor : evenColor,
            hover: hoverColor
        };
    }

    // ============================================
    // Data Management
    // ============================================

    /** Resolve identity independently of array position. Ambiguous keys never target a neighbour. */
    _indexRows() {
        this._byKey = new Map();
        const key = this.options.rowKey;
        this._positions = new Map();
        this._data.forEach((row, i) => {
            this._positions.set(row, i);
            const id = row[key];
            if (id != null) this._byKey.set(id, this._byKey.has(id) ? -1 : i);
        });
    }

    _id(row) {
        const id = row[this.options.rowKey];
        return this._byKey.get(id) >= 0 ? id : row;
    }

    _indexById(id) {
        return this._positions.has(id)
            ? this._positions.get(id)
            : this._byKey.get(typeof id === 'object' && id !== null ? id[this.options.rowKey] : id) ?? -1;
    }

    _findRowIndex(identifier) {
        if (typeof identifier !== 'number') return this._indexById(identifier);
        return Number.isInteger(identifier) && identifier >= 0 && identifier < this._data.length ? identifier : -1;
    }

    _replace(rows, preserve = false) {
        const previous = this._selected;
        this._data = this._originalData = [...rows];
        this._indexRows();
        this._selected = new Set(preserve ? rows.map(r => this._id(r)).filter(id => previous.has(id)) : []);
        this._expanded.clear();
        this._editingCell = null;
        this._dirty.clear();
        this._history = [];
        this._loading = false;
        this._error = null;
    }

    /**
     * Replace records and retain selection for surviving unique keys.
     * @param {TableRow[]} data
     */
    setData(data) {
        clearTimeout(this._searchTimer);
        this._request?.abort();
        this._replace(data, true);
        this._scrollTop = 0;
        this._currentPage = 1;
        return this._local();
    }

    /**
     * Read the records on the current page.
     * @returns {TableRow[]}
     */
    getData() { return [...this._getPageData()]; }

    /**
     * Show or hide skeleton rows during a reload.
     * @param {boolean} [on]
     */
    setLoading(on = true) {
        this._loading = on;
        return this.render();
    }

    /**
     * Check whether skeleton rows are showing.
     * @returns {boolean}
     */
    isLoading() { return this._loading; }
    /**
     * Read all matching records in their current sort order.
     * @returns {TableRow[]}
     */
    getFilteredData() { return [...this._filteredData]; }
    /**
     * Read the current records in source order.
     * @returns {TableRow[]}
     */
    getOriginalData() { return [...this._originalData]; }

    // One immutable replacement and one render per batch. Remap local selection by
    // object reference even when a key is edited, duplicated or removed.
    _mutate(changes, additions = []) {
        if (!changes.size && !additions.length) return this;
        const before = this._data;
        const selected = this._selected;
        const history = {before, selected: new Set(selected), dirty: new Set(this._dirty)};
        const keep = [];
        const rows = [];
        before.forEach((row, i) => {
            const next = changes.has(i) ? changes.get(i) : row;
            if (next !== row) this._dirty.delete(row);
            if (!next) return;
            if (next !== row) this._dirty.add(next);
            if (selected.has(this._id(row))) keep.push(next);
            rows.push(next);
        });
        additions.forEach(row => { rows.push(row); this._dirty.add(row); });
        if (this.options.undoLimit > 0) {
            this._history.push(history);
            if (this._history.length > this.options.undoLimit) this._history.shift();
        }
        this._data = this._originalData = rows;
        this._indexRows();
        this._selected = new Set(keep.map(row => this._id(row)));
        this._loading = false;
        this._editingCell = null;
        this._expanded.clear();
        this._local();
        if (selected.size !== this._selected.size) this._notifySelection();
        return this;
    }

    /**
     * Append a record.
     * @param {TableRow} row
     */
    addRow(row) { return this.addRows([row]); }
    /**
     * Append several records in one operation.
     * @param {TableRow[]} rows
     */
    addRows(rows) { return this._mutate(new Map(), rows); }

    /** Numbers remain original indices. Use updateRowById for numeric keys.
     * @param {number|string} identifier
     * @param {Partial<TableRow>} rowData
     * @param {boolean} [replace]
     */
    updateRow(identifier, rowData, replace = false) {
        const i = this._findRowIndex(identifier);
        return i < 0 ? this : this._mutate(new Map([[i, replace ? rowData : {...this._data[i], ...rowData}]]));
    }

    /**
     * Update a record by its unique key.
     * @param {number|string} id
     * @param {TableRow} values
     */
    updateRowById(id, values) { return this.updateRows([{id, values}]); }

    /** Entries identify rows by rowKey, never by position.
     * @param {Array<{id:number|string|TableRow, values:TableRow}>} entries */
    updateRows(entries) {
        const changes = new Map();
        for (const {id, values} of entries) {
            const i = this._indexById(id);
            if (i >= 0) changes.set(i, {...(changes.get(i) || this._data[i]), ...values});
        }
        return this._mutate(changes);
    }

    /** @param {number|string} identifier Original index or string key. */
    removeRow(identifier) {
        const i = this._findRowIndex(identifier);
        return i < 0 ? this : this._mutate(new Map([[i, null]]));
    }

    /**
     * Remove a record by its unique key.
     * @param {string|number} id
     */
    removeRowById(id) { return this.removeRows([id]); }

    /**
     * Remove a batch by keys or row objects.
     * @param {Array<string|number|TableRow>} ids
     */
    removeRows(ids) {
        const changes = new Map();
        for (const id of ids) {
            const i = this._indexById(id);
            if (i >= 0) changes.set(i, null);
        }
        return this._mutate(changes);
    }

    /**
     * Undo the most recent local data change.
     * @returns {this}
     */
    undo() {
        const prior = this._history.pop();
        if (!prior) return this;
        this._data = this._originalData = prior.before;
        this._selected = prior.selected;
        this._expanded.clear();
        this._dirty = prior.dirty;
        this._indexRows();
        this._editingCell = null;
        this._local();
        this._notifySelection();
        return this;
    }

    /**
     * Read added and changed records since the last save.
     * @returns {TableRow[]}
     */
    getDirtyRows() { return [...this._dirty]; }
    /**
     * Clear dirty indicators and undo history after saving.
     * @returns {this}
     */
    markClean() { this._dirty.clear(); this._history = []; return this.render(); }

    // ============================================
    // Sorting
    // ============================================

    /**
     * Sort by one column (replaces any other sort).
     * @param {string} column
     * @param {SortDirection} [direction='asc']
     * @returns {this}
     */
    sort(column, direction = 'asc') {
        this._sorts = [{column, direction}];
        this._query();
        this._saveSettings();
        if (this.options.onSort) {
            this.options.onSort({column, direction, sorts: this._sorts});
        }
        return this;
    }

    /**
     * Sort by several columns, first entry first.
     * @param {SortState[]} sorts
     * @returns {this}
     */
    sortMultiple(sorts) {
        this._sorts = sorts;
        this._query();
        this._saveSettings();
        if (this.options.onSort) {
            this.options.onSort({sorts: this._sorts});
        }
        return this;
    }

    /** @returns {this} */
    clearSort() {
        this._sorts = [];
        this._query();
        this._saveSettings();
        return this;
    }

    /** @private */
    _applySort(data) {
        if (this._sorts.length === 0) return data;

        return [...data].sort((a, b) => {
            for (const sort of this._sorts) {
                const {column, direction} = sort;
                const valA = a[column];
                const valB = b[column];

                let comparison = 0;
                if (valA == null && valB == null) continue;
                if (valA == null) comparison = 1;
                else if (valB == null) comparison = -1;
                else if (valA < valB) comparison = -1;
                else if (valA > valB) comparison = 1;

                if (comparison !== 0) {
                    return direction === 'desc' ? -comparison : comparison;
                }
            }
            return 0;
        });
    }

    // ============================================
    // Filtering
    // ============================================

    /**
     * Search every column (plain text, case-insensitive, or a regular expression in regex mode).
     * @param {string} query
     * @returns {this}
     */
    search(query) {
        clearTimeout(this._searchTimer);
        this._searchQuery = String(query ?? '').trim();
        this._currentPage = 1;
        this._query();
        if (this.options.onFilter) {
            this.options.onFilter({query, type: 'search', isRegex: this._searchIsRegex});
        }
        return this;
    }

    /**
     * @param {boolean} isRegex - true treats the search query as a regular expression
     * @returns {this}
     */
    setSearchMode(isRegex) {
        this._searchIsRegex = isRegex;
        return this.search(this._searchQuery);
    }

    /** @returns {this} */
    toggleSearchMode() {
        return this.setSearchMode(!this._searchIsRegex);
    }

    /**
     * Filter one column (replaces that column's earlier filter; an empty value removes it).
     * @param {string} column
     * @param {any} value
     * @param {FilterOperator} [operator='equals']
     * @returns {this}
     */
    filter(column, value, operator = 'equals') {
        // Remove existing filter for this column
        this._filters = this._filters.filter(f => f.column !== column);

        if (value !== null && value !== undefined && value !== '') {
            this._filters.push({column, value, operator});
        }

        this._currentPage = 1;
        this._query();
        if (this.options.onFilter) {
            this.options.onFilter({column, value, operator, type: 'column'});
        }
        return this;
    }

    /**
     * Filter with a custom predicate (replaces the previous one).
     * @param {(row: TableRow, index: number, rows: TableRow[]) => boolean} filterFn
     * @returns {this}
     */
    filterBy(filterFn) {
        this._customFilter = filterFn;
        this._currentPage = 1;
        this._query();
        return this;
    }

    /**
     * Clear the column filters, the search and the custom filter.
     * @returns {this}
     */
    clearFilters() {
        clearTimeout(this._searchTimer);
        this._filters = [];
        this._searchQuery = '';
        this._customFilter = null;
        this._currentPage = 1;
        this._query();
        return this;
    }

    /** @private */
    _applyFilters(data) {
        let filtered = data;

        // Apply search
        if (this._searchQuery) {
            if (this._searchIsRegex) {
                // Regex search
                try {
                    const regex = new RegExp(this._searchQuery, 'i');
                    filtered = filtered.filter(row => {
                        return this._columns.some(col => {
                            const val = row[col.key];
                            return val != null && regex.test(String(val));
                        });
                    });
                } catch (e) {
                    // Invalid regex, return no results
                    filtered = [];
                }
            } else {
                // Plain text search
                filtered = filtered.filter(row => {
                    return this._columns.some(col => {
                        const val = row[col.key];
                        return val != null && String(val).toLowerCase().includes(this._searchQuery.toLowerCase());
                    });
                });
            }
        }

        // Apply column filters
        for (const filter of this._filters) {
            filtered = filtered.filter(row => {
                const val = row[filter.column];
                return this._matchFilter(val, filter.value, filter.operator, filter.column);
            });
        }

        // Apply custom filter
        if (this._customFilter) {
            filtered = filtered.filter(this._customFilter);
        }

        return filtered;
    }

    /** @private */
    _matchFilter(value, filterValue, operator, column) {
        if (value == null) return false;

        const strVal = String(value).toLowerCase();
        const strFilter = String(filterValue).toLowerCase();
        if (operator === 'range') {
            const [low, high] = filterValue;
            const date = this._columns.find(c => c.key === column)?.editor === 'date';
            const comparable = date ? String(value).slice(0, 10) : Number(value);
            return (low == null || low === '' || comparable >= (date ? low : Number(low))) &&
                (high == null || high === '' || comparable <= (date ? high : Number(high)));
        }

        switch (operator) {
            case 'equals':
                return strVal === strFilter;
            case 'contains':
                return strVal.includes(strFilter);
            case 'startsWith':
                return strVal.startsWith(strFilter);
            case 'endsWith':
                return strVal.endsWith(strFilter);
            case 'gt':
                return Number(value) > Number(filterValue);
            case 'lt':
                return Number(value) < Number(filterValue);
            case 'gte':
                return Number(value) >= Number(filterValue);
            case 'lte':
                return Number(value) <= Number(filterValue);
            case 'between':
                const [min, max] = filterValue;
                const num = Number(value);
                return num >= min && num <= max;
            case 'in':
                return filterValue.includes(value);
            default:
                return strVal === strFilter;
        }
    }

    /** @private */
    _applyFiltersAndSort() {
        this._filteredData = this.options.dataSource ? this._data : this._applySort(this._applyFilters(this._data));
        if (this.options.groupBy) {
            const groups = new Map();
            for (const row of this._filteredData) {
                const value = row[this.options.groupBy];
                if (!groups.has(value)) groups.set(value, []);
                groups.get(value).push(row);
            }
            this._filteredData = Array.from(groups.values()).flat();
        }
        this._currentPage = Math.min(this._currentPage, this._getTotalPages());
    }

    _local() {
        this._applyFiltersAndSort();
        return this.render();
    }

    _query() {
        if (this._destroyed) return this;
        this._scrollTop = 0;
        this._editingCell = null;
        if (!this.options.dataSource) return this._local();
        this.ready = this._loadPage();
        return this;
    }

    /** Fetches only the requested page. Stale responses cannot overwrite a newer query. */
    async _loadPage() {
        this._request?.abort();
        const controller = this._request = new AbortController();
        const {signal} = controller;
        this._replace([]);
        this._loading = true;
        this._filteredData = [];
        this.render();
        try {
            const result = await this.options.dataSource({...this.getQuery(), signal});
            if (signal.aborted) return;
            if (!Array.isArray(result?.rows) || !Number.isSafeInteger(result.total) || result.total < result.rows.length) {
                throw new Error('Expected rows and a total row count');
            }
            this._total = result.total;
            if (this._currentPage > this._getTotalPages()) {
                this._currentPage = this._getTotalPages();
                return this._loadPage();
            }
            this._replace(result.rows);
            this._local();
        } catch (error) {
            if (signal.aborted) return;
            this._loading = false;
            this._error = error;
            this.render();
            this.options.onError?.(error);
        }
    }

    /**
     * Read the current paging, sorting, search and filter parameters.
     */
    getQuery() {
        return {
            page: this._currentPage, pageSize: this._pageSize, search: this._searchQuery,
            regex: this._searchIsRegex, filters: this._filters.map(f => ({...f})),
            sorts: this._sorts.map(s => ({...s}))
        };
    }

    _viewKey() { return this._getStorageKey() + '-views'; }
    /**
     * List saved view names.
     * @returns {string[]}
     */
    getViews() { return Object.keys(storage.get(this._viewKey()) || {}); }

    /**
     * Save the current query and column layout by name.
     * @param {string} name
     */
    saveView(name) {
        if (!name?.trim()) return this;
        this._viewName = name.trim();
        const columns = this._columns.map(({key, width, visible, pinned}) => ({key, width, visible, pinned}));
        const views = storage.get(this._viewKey()) || {};
        storage.set(this._viewKey(), {...views, [name.trim()]: {...this.getQuery(), columns}});
        return this.render();
    }

    /**
     * Apply a named view from browser storage.
     * @param {string} name
     */
    loadView(name) {
        const views = storage.get(this._viewKey()) || {};
        if (!Object.hasOwn(views, name)) return this;
        const view = views[name];
        this._filters = view.filters;
        this._customFilter = null;
        this._sorts = view.sorts;
        this._searchQuery = view.search;
        this._searchIsRegex = view.regex;
        this._pageSize = view.pageSize;
        this._currentPage = 1;
        clearTimeout(this._searchTimer);
        this._restoreColumns(view.columns);
        return this._query();
    }

    /**
     * Forget a named view.
     * @param {string} name
     */
    deleteView(name) {
        if (this._viewName === name) this._viewName = '';
        const views = storage.get(this._viewKey()) || {};
        delete views[name];
        storage.set(this._viewKey(), views);
        return this.render();
    }

    _restoreColumns(columns) {
        const remaining = new Map(this._columns.map(c => [c.key, c]));
        const ordered = [];
        for (const {key, width, visible, pinned} of columns) {
            if (!remaining.has(key)) continue;
            const col = remaining.get(key);
            remaining.delete(key);
            Object.assign(col, {width, visible, pinned: pinned ?? col.pinned});
            ordered.push(col);
        }
        this._columns = ordered.concat([...remaining.values()]);
    }

    /**
     * Move a column to a zero-based position.
     * @param {string} key
     * @param {number} position
     */
    moveColumn(key, position) {
        const index = this._columns.findIndex(c => c.key === key);
        if (index < 0) return this;
        const [column] = this._columns.splice(index, 1);
        this._columns.splice(Math.max(0, position), 0, column);
        this._saveSettings();
        return this.render();
    }

    /**
     * Pin or unpin a column at the leading edge.
     * @param {string} key
     * @param {boolean} [pinned]
     */
    pinColumn(key, pinned = true) {
        const col = this._columns.find(c => c.key === key);
        if (col) col.pinned = pinned;
        this._saveSettings();
        return this.render();
    }

    // ============================================
    // Pagination
    // ============================================

    /**
     * Go to a page (1-based, clamped to the page range).
     * @param {number} pageNum
     * @returns {this}
     */
    page(pageNum) {
        const totalPages = this._getTotalPages();
        this._currentPage = Math.max(1, Math.min(Math.floor(Number(pageNum) || 1), totalPages));
        this._query();
        if (this.options.onPageChange) {
            this.options.onPageChange(this.pageInfo());
        }
        return this;
    }

    /**
     * @param {number} size - Rows per page
     * @returns {this}
     */
    pageSize(size) {
        if (!Number.isSafeInteger(size) || size < 1) return this;
        this._pageSize = size;
        this._currentPage = 1;
        this._query();
        this.options.onPageChange?.(this.pageInfo());
        this._saveSettings();
        return this;
    }

    /** @returns {this} */
    nextPage() {
        return this.page(this._currentPage + 1);
    }

    /** @returns {this} */
    prevPage() {
        return this.page(this._currentPage - 1);
    }

    /** @returns {this} */
    firstPage() {
        return this.page(1);
    }

    /** @returns {this} */
    lastPage() {
        return this.page(this._getTotalPages());
    }

    /** @returns {PageInfo} */
    pageInfo() {
        const totalPages = this._getTotalPages();
        const totalRows = this.options.dataSource ? this._total : this._filteredData.length;
        return {
            page: this._currentPage, pageSize: this._pageSize, totalPages, totalRows,
            startRow: totalRows ? (this._currentPage - 1) * this._pageSize + 1 : 0,
            endRow: this.options.pagination ? Math.min(this._currentPage * this._pageSize, totalRows) : totalRows
        };
    }

    /** @private */
    _getTotalPages() {
        if (!this.options.pagination) return 1;
        return Math.ceil((this.options.dataSource ? this._total : this._filteredData.length) / this._pageSize) || 1;
    }

    /** @private */
    _getPageData() {
        if (this.options.dataSource || !this.options.pagination) return this._filteredData;

        const start = (this._currentPage - 1) * this._pageSize;
        const end = start + this._pageSize;
        return this._filteredData.slice(start, end);
    }

    // ============================================
    // Selection
    // ============================================

    _notifySelection() {
        this.options.onSelect?.(this.getSelected(), this.getSelectedIndices());
    }

    _choose(identifiers, operation) {
        if (!this.options.selectable) return this;
        const ids = Array.isArray(identifiers) ? identifiers : [identifiers];
        for (const item of ids) {
            const index = this._indexById(item);
            if (index < 0) continue;
            const key = this._id(this._data[index]);
            if (operation === 'remove' || (operation === 'toggle' && this._selected.has(key))) {
                this._selected.delete(key);
            } else {
                if (this.options.selectionMode === 'single') this._selected.clear();
                this._selected.add(key);
            }
        }
        this.render();
        this._notifySelection();
        return this;
    }

    /** @param {string|number|TableRow|Array<string|number|TableRow>} identifier */
    select(identifier) { return this._choose(identifier, 'add'); }
    /** @param {string|number|TableRow|Array<string|number|TableRow>} identifier */
    deselect(identifier) { return this._choose(identifier, 'remove'); }
    /** @param {string|number|TableRow} identifier */
    toggleSelect(identifier) { return this._choose(identifier, 'toggle'); }

    /** Select all filtered rows, including other local pages. */
    selectAll() {
        if (!this.options.selectable || this.options.selectionMode === 'single') return this;
        for (const row of this._filteredData) this._selected.add(this._id(row));
        this.render();
        this._notifySelection();
        return this;
    }

    deselectAll() {
        this._selected.clear();
        this.render();
        this._notifySelection();
        return this;
    }

    /**
     * Read selected records matching the current filters.
     * @returns {TableRow[]}
     */
    getSelected() { return this._filteredData.filter(row => this._selected.has(this._id(row))); }

    /**
     * Find original positions of selected matching rows.
     * @returns {number[]}
     */
    getSelectedIndices() {
        return this.getSelected().map(row => this._positions.get(row));
    }

    /** @param {string|number|TableRow} identifier */
    isSelected(identifier) {
        const index = this._indexById(identifier);
        return index >= 0 && this._selected.has(this._id(this._data[index]));
    }

    // ============================================
    // Settings Persistence
    // ============================================

    /** @private */
    _getStorageKey() {
        return this.options.storageKey ||
          (this.element.id ? `domma-table-${this.element.id}` : 'domma-table-default');
    }

    /** @private */
    _loadSettings() {
        try {
            const key = this._getStorageKey();
            const saved = storage.get(key);

            if (saved && saved.columns) {
                this._restoreColumns(saved.columns);
            }

            // Load other saved settings
            if (saved && saved.pageSize && this.options.pagination) {
                this._pageSize = saved.pageSize;
                this.options.pageSize = saved.pageSize;
            }

            if (saved && saved.sorts && this.options.sortable) {
                this._sorts = saved.sorts;
            }
        } catch (error) {
            console.warn('Failed to load table settings:', error);
        }
    }

    /** @private */
    _saveSettings() {
        if (!this.options.persistSettings) return;

        try {
            const key = this._getStorageKey();
            const settings = {
                columns: this._columns.map(col => ({
                    key: col.key,
                    visible: col.visible,
                    width: col.width, pinned: col.pinned
                })),
                pageSize: this._pageSize,
                sorts: this._sorts,
                timestamp: Date.now()
            };

            storage.set(key, settings);
        } catch (error) {
            console.warn('Failed to save table settings:', error);
        }
    }

    /**
     * Forget the persisted settings (with `persistSettings`).
     * @returns {void}
     */
    clearSettings() {
        if (this.options.persistSettings) {
            const key = this._getStorageKey();
            storage.remove(key);
        }
    }

    // ============================================
    // Column Management
    // ============================================

    /**
     * @param {string} key
     * @returns {this}
     */
    showColumn(key) {
        const col = this._columns.find(c => c.key === key);
        if (col) {
            col.visible = true;
            this.render();
            this._saveSettings();
        }
        return this;
    }

    /**
     * @param {string} key
     * @returns {this}
     */
    hideColumn(key) {
        const col = this._columns.find(c => c.key === key);
        if (col) {
            col.visible = false;
            this.render();
            this._saveSettings();
        }
        return this;
    }

    /**
     * @param {string} key
     * @returns {this}
     */
    toggleColumn(key) {
        const col = this._columns.find(c => c.key === key);
        if (col) {
            col.visible = !col.visible;
            this.render();
            this._saveSettings();
        }
        return this;
    }

    /** @returns {TableColumn[]} */
    getVisibleColumns() {
        return this._columns.filter(c => c.visible).sort((a,b) => Number(!!b.pinned) - Number(!!a.pinned));
    }

    /** @returns {TableColumn[]} */
    getHiddenColumns() {
        return this._columns.filter(c => !c.visible);
    }

    /**
     * @param {string} key
     * @param {string|number} width - A number is pixels
     * @returns {this}
     */
    resizeColumn(key, width) {
        const col = this._columns.find(c => c.key === key);
        if (col) {
            col.width = width;
            this._saveSettings();
            this.render();
        }
        return this;
    }

    /** @returns {TableColumn[]} */
    getColumns() {
        return [...this._columns];
    }

    // ============================================
    // Inline Editing
    // ============================================

    /**
     * Open a cell's editor (needs `editable`).
     * @param {number} rowIndex - Row index on the current page
     * @param {string} column
     * @returns {this}
     */
    editCell(rowIndex, column) {
        const row = this._getPageData()[rowIndex];
        const col = this._columns.find(c => c.key === column);
        if (!this.options.editable || !row || !col?.editable || !col.visible) return this;
        if (this._virtual && !this.element.querySelector('[data-row="' + rowIndex + '"]')) {
            this._scrollTop = rowIndex * Math.max(32, Number(this.options.rowHeight) || 44);
        }
        this._editingCell = {row, col};
        return this.render();
    }

    _editor(td, row, col) {
        const edit = this._editingCell;
        const input = document.createElement(col.editor === 'select' ? 'select' : 'input');
        edit.input = input;
        if (col.editor === 'select') {
            for (const option of col.filterOptions || []) input.add(new Option(String(option), String(option)));
        } else {
            input.type = col.editor || 'text';
            if (input.type === 'number') input.step = 'any';
        }
        input.setAttribute('aria-label', col.title);
        input.value = edit.draft ?? row[col.key] ?? '';
        input.oninput = () => {
            edit.draft = input.value;
            edit.checked = input.checked;
        };
        if (input.type === 'checkbox') input.checked = edit.checked ?? !!row[col.key];
        td.append(input);
        input.onkeydown = e => {
            e.stopPropagation();
            if (e.key === 'Enter' || e.key === 'Escape') {
                e.preventDefault();
                if (e.key === 'Enter') this.saveEdits();
                else this.cancelEdits();
            }
        };
        if (this.options.editMode === 'manual') {
            for (const [label, method] of [['Save', 'saveEdits'], ['Cancel', 'cancelEdits']]) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'btn btn-sm btn-outline';
                button.textContent = label;
                button.onclick = () => this[method]();
                td.append(button);
            }
        } else input.onblur = () => {
            if (edit === this._editingCell && input === edit.input && !this._rebuilding && !this._destroyed) this.saveEdits();
        };
        queueMicrotask(() => { if (input.isConnected) input.focus(); });
    }

    /**
     * Validate and commit the active editor.
     * @returns {this}
     */
    saveEdits() {
        const edit = this._editingCell;
        if (!edit?.input) return this;
        const {row, col, input} = edit;
        const value = input.type === 'checkbox' ? input.checked :
            input.type === 'number' && input.value !== '' ? input.valueAsNumber :
            col.editor === 'select' ? col.filterOptions?.[input.selectedIndex] ?? row[col.key] : input.value;
        const check = col.validate?.(value, row);
        const error = typeof check === 'string' ? check : check === false ? 'Invalid value' : '';
        input.setCustomValidity(error);
        if (!input.checkValidity()) {
            input.setAttribute('aria-invalid', 'true');
            input.focus();
            input.reportValidity();
            return this;
        }
        this._editingCell = null;
        const oldValue = row[col.key];
        if (oldValue === value) return this.render();
        const index = this._data.indexOf(row);
        if (index < 0) return this.render();
        this.updateRow(index, {[col.key]: value});
        this.options.onEdit?.({row, column: col.key, oldValue, newValue: value});
        return this;
    }

    /**
     * Close the editor without saving.
     * @returns {this}
     */
    cancelEdits() {
        this._editingCell = null;
        return this.render();
    }

    // ============================================
    // Export
    // ============================================

    /**
     * Selected rows if any, otherwise every filtered row, as CSV.
     * @param {{columns?: TableColumn[], scope?: ExportScope, includeHeaders?: boolean}} [options]
     * @returns {string}
     */
    toCSV(options = {}) {
        const {columns = this.getVisibleColumns(), includeHeaders = true} = options;
        const rows = [];
        // Text a spreadsheet would run as a formula gets a leading quote. Numbers are left alone.
        const cell = (val) => {
            const text = typeof val === 'string' && /^[=+\-@\t\r]/.test(val) ? "'" + val : String(val);
            return `"${text.replace(/"/g, '""')}"`;
        };

        // Use selected rows if any, otherwise use filtered data
        const data = this._getExportData(options.scope);

        if (includeHeaders) {
            rows.push(columns.map(c => cell(c.title ?? '')).join(','));
        }

        for (const row of data) {
            const values = columns.map(c => {
                const val = row[c.key];
                if (val == null) return '""';
                return cell(val);
            });
            rows.push(values.join(','));
        }

        return rows.join('\n');
    }

    /** @private */
    _getExportData(scope = 'auto') {
        if (scope === 'auto') scope = this._selected.size ? 'selected' : this.options.dataSource ? 'page' : 'filtered';
        if (scope === 'selected') {
            const visible = this.getSelected();
            if (visible.length === this._selected.size) return visible;
            const included = new Set(visible);
            return visible.concat(this._data.filter(row => !included.has(row) && this._selected.has(this._id(row))));
        }
        if (scope === 'page') return this._getPageData();
        if (this.options.dataSource) throw new Error('Use downloadScope for remote datasets');
        if (scope === 'all') return this._data;
        if (scope === 'filtered') return this._filteredData;
        throw new RangeError('Unknown export scope');
    }

    /**
     * Create a single-sheet Excel workbook.
     * @param {{columns?: TableColumn[], scope?: ExportScope}} [options]
     * @returns {Blob}
     */
    toXLSX(options = {}) {
        return workbook(options.columns || this.getVisibleColumns(), this._getExportData(options.scope));
    }

    /** Load remote pages only on explicit request. Never silently export just the current page.
     * @param {ExportFormat} format @param {ExportScope} scope @param {string} [filename] */
    async downloadScope(format, scope, filename) {
        if (!this.options.dataSource || !['all', 'filtered'].includes(scope)) {
            return this.download(format, filename, {scope});
        }
        this._exportRequest?.abort();
        const {signal} = this._exportRequest = new AbortController();
        const query = this.getQuery();
        if (scope === 'all') Object.assign(query, {search: '', filters: [], regex: false, sorts: []});
        const data = [];
        let total;
        for (let page = 1; ; page++) {
            const result = await this.options.dataSource({...query, page, signal});
            signal.throwIfAborted();
            total ??= result.total;
            if (!Number.isSafeInteger(total) || total < 0 || total !== result.total || !Array.isArray(result.rows)) {
                throw new Error('Remote result changed during export');
            }
            data.push(...result.rows);
            if (data.length === total) break;
            if (!result.rows.length || data.length > total) throw new Error('Incomplete remote export');
        }
        const snapshot = new TableInstance(null, {data, columns: this._columns, onExport: this.options.onExport});
        snapshot.download(format, filename, {scope: 'all'});
    }

    /**
     * Selected rows if any, otherwise every filtered row, as a JSON string (visible columns only).
     * @param {{columns?: TableColumn[], scope?: ExportScope, pretty?: boolean}} [options]
     * @returns {string}
     */
    toJSON(options = {}) {
        const {columns = this.getVisibleColumns(), pretty = false} = options;
        const keys = columns.map(c => c.key);

        // Use selected rows if any, otherwise use filtered data
        const sourceData = this._getExportData(options.scope);

        const data = sourceData.map(row => {
            const obj = {};
            for (const key of keys) {
                obj[key] = row[key];
            }
            return obj;
        });

        return pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
    }

    /**
     * Download the export as a file (default name data.csv / data.xls / data.json).
     * @param {ExportFormat} format
     * @param {string} [filename]
     * @param {{scope?:ExportScope}} [options]
     * @returns {void}
     */
    download(format, filename, options = {}) {
        let content, mimeType;

        switch (format) {
            case 'xlsx':
                content = this.toXLSX(options);
                mimeType = content.type;
                filename = filename || 'data.xlsx';
                break;
            case 'csv':
                content = this.toCSV(options);
                mimeType = 'text/csv';
                filename = filename || 'data.csv';
                break;
            case 'excel':
                content = this.toExcel(options);
                mimeType = 'application/vnd.ms-excel';
                filename = filename || 'data.xls';
                break;
            case 'json':
            default:
                content = this.toJSON({...options, pretty: true});
                mimeType = 'application/json';
                filename = filename || 'data.json';
        }

        const blob = new Blob([content], {type: mimeType});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        if (this.options.onExport) {
            const exportData = this._getExportData(options.scope);
            this.options.onExport({
                format,
                filename,
                rowCount: exportData.length,
                selectedOnly: options.scope === 'selected' || ((!options.scope || options.scope === 'auto') && this._selected.size > 0)
            });
        }
    }

    /**
     * Selected rows if any, otherwise every filtered row, as an Excel-readable HTML document.
     * @param {{columns?: TableColumn[], scope?: ExportScope}} [options]
     * @returns {string}
     */
    toExcel(options = {}) {
        const {columns = this.getVisibleColumns()} = options;

        // Use selected rows if any, otherwise use filtered data
        const data = this._getExportData(options.scope);

        // Create HTML table that Excel can open
        let html = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office"
                  xmlns:x="urn:schemas-microsoft-com:office:excel">
            <head>
                <meta charset="UTF-8">
                <!--[if gte mso 9]>
                <xml>
                    <x:ExcelWorkbook>
                        <x:ExcelWorksheets>
                            <x:ExcelWorksheet>
                                <x:Name>Data</x:Name>
                                <x:WorksheetOptions>
                                    <x:DisplayGridlines/>
                                </x:WorksheetOptions>
                            </x:ExcelWorksheet>
                        </x:ExcelWorksheets>
                    </x:ExcelWorkbook>
                </xml>
                <![endif]-->
                <style>
                    table { border-collapse: collapse; }
                    th, td { border: 1px solid #000; padding: 8px; }
                    th { background: #f0f0f0; font-weight: bold; }
                </style>
            </head>
            <body>
                <table>
                    <thead>
                        <tr>`;

        // Headers
        for (const col of columns) {
            html += `<th>${this._escapeHtml(col.title)}</th>`;
        }

        html += `</tr></thead><tbody>`;

        // Data rows
        for (const row of data) {
            html += '<tr>';
            for (const col of columns) {
                const val = row[col.key];
                html += `<td>${val != null ? this._escapeHtml(String(val)) : ''}</td>`;
            }
            html += '</tr>';
        }

        html += '</tbody></table></body></html>';

        return html;
    }

    /**
     * Copy the export to the clipboard: 'text' (tab-separated, default), 'csv' or 'json'.
     * @param {'text'|'csv'|'json'} [format='text']
     * @param {{scope?:ExportScope}} [options]
     * @returns {Promise<this>}
     */
    async copyToClipboard(format = 'text', options = {}) {
        let content;

        // Use selected rows if any, otherwise use filtered data
        const data = this._getExportData(options.scope);

        if (format === 'json') {
            content = this.toJSON({...options, pretty: true});
        } else if (format === 'csv') {
            content = this.toCSV(options);
        } else {
            // Tab-separated for easy pasting into spreadsheets
            const columns = this.getVisibleColumns();
            const rows = [];

            // Headers
            rows.push(columns.map(c => c.title).join('\t'));

            // Data
            for (const row of data) {
                rows.push(columns.map(c => row[c.key] ?? '').join('\t'));
            }

            content = rows.join('\n');
        }

        if (!await utils.copyToClipboard(content)) throw new Error('Clipboard unavailable');

        if (this.options.onExport) {
            this.options.onExport({format: 'clipboard', rowCount: data.length});
        }

        return this;
    }

    /** @private */
    _escapeHtml(text) {

        return escapeHtml(text);
    }

    // ============================================
    /**
     * Print filtered records or the loaded remote page.
     * @returns {this}
     */
    print() {
        this._printing = true;
        this.render();
        const target = this.element.querySelector('.dm-grid-table');
        target.classList.add('dm-table-print');
        try { window.print(); }
        finally {
            this._printing = false;
            target.classList.remove('dm-table-print');
            this.render();
        }
        return this;
    }

    // Rendering
    // ============================================

    /**
     * Rebuild the table's DOM.
     * @returns {this}
     */
    render() {
        if (!this.element || this._destroyed) return this;
        const focus = captureFocus(this);
        this._scrollLeft = this.element.querySelector('.dm-table-viewport')?.scrollLeft || 0;
        this._rebuilding = true;
        const opts = this.options;
        const classes = opts.classes;
        const visibleColumns = this.getVisibleColumns();
        const pageData = this._printing ? this._filteredData : this._getPageData();

        // Clear existing - first restore SVG icons to data-icon attributes
        this._restoreIconsBeforeRebuild();
        this._clearEventListeners();
        this.element.replaceChildren();
        this._rebuilding = false;

        // Create wrapper
        const wrapper = document.createElement('div');
        wrapper.className = classes.wrapper;
        wrapper.classList.add('dm-grid-table');
        wrapper.dataset.density = opts.density;

        // Toolbar (search + export)
        const toolbar = document.createElement('div');
        toolbar.className = 'domma-table-toolbar';

        // Search bar
        if (opts.searchable) {
            const searchWrapper = document.createElement('div');
            searchWrapper.className = 'domma-table-search-wrapper';

            const searchInput = document.createElement('input');
            searchInput.type = 'text';
            searchInput.className = `domma-table-search-input${this._searchIsRegex ? ' regex-mode' : ''}`;
            searchInput.placeholder = this._searchIsRegex ? 'Regex pattern...' : opts.searchPlaceholder;
            searchInput.value = this._searchQuery;
            searchInput.setAttribute('aria-label', 'Search table');

            this._addEventHandler(searchInput, 'input', () => {
                clearTimeout(this._searchTimer);
                this._searchTimer = setTimeout(() => this.search(searchInput.value), 300);
            });

            searchWrapper.appendChild(searchInput);

            // Regex toggle button (conditional)
            if (opts.regexSearch) {
                const regexBtn = document.createElement('button');
                regexBtn.type = 'button';
                regexBtn.className = `domma-table-regex-button${this._searchIsRegex ? ' active' : ''}`;
                regexBtn.title = this._searchIsRegex ? 'Regex mode (click for text)' : 'Text mode (click for regex)';
                regexBtn.setAttribute('aria-label', this._searchIsRegex ? 'Regex search mode enabled' : 'Regex search mode disabled');
                regexBtn.setAttribute('aria-pressed', this._searchIsRegex ? 'true' : 'false');
                regexBtn.innerHTML = '.*';

                this._addEventHandler(regexBtn, 'click', () => {
                    clearTimeout(this._searchTimer);
                    this._searchIsRegex = !this._searchIsRegex;
                    this.search(searchInput.value);
                });

                searchWrapper.appendChild(regexBtn);
            }

            toolbar.appendChild(searchWrapper);
        }

        // Column visibility toggle
        if (opts.columnToggle) {
            const columnWrapper = document.createElement('div');
            columnWrapper.className = 'domma-table-column-toggle';

            const columnBtn = document.createElement('button');
            columnBtn.type = 'button';
            columnBtn.className = 'domma-table-column-button btn btn-outline btn-sm';
            columnBtn.setAttribute('aria-haspopup', 'true');
            columnBtn.setAttribute('aria-expanded', this._columnDropdownOpen ? 'true' : 'false');
            columnBtn.setAttribute('aria-label', 'Toggle column visibility');
            columnBtn.innerHTML = `${icons.html('columns', {size: 16})} Columns`;

            const dropdown = document.createElement('div');
            dropdown.className = `domma-column-dropdown${this._columnDropdownOpen ? ' show' : ''}`;

            // Build column list with styled toggles
            for (const col of this._columns) {
                const item = document.createElement('label');
                item.className = 'domma-column-toggle-item';

                const labelText = document.createElement('span');
                labelText.className = 'domma-column-toggle-label';
                labelText.textContent = col.title;

                // Styled toggle switch
                const toggleWrapper = document.createElement('div');
                toggleWrapper.className = 'domma-toggle-switch';

                const toggleInput = document.createElement('input');
                toggleInput.type = 'checkbox';
                toggleInput.checked = col.visible;
                toggleInput.style.cssText = 'opacity: 0; width: 0; height: 0; position: absolute;';

                const toggleTrack = document.createElement('span');
                toggleTrack.className = `domma-toggle-track${col.visible ? ' active' : ''}`;

                const toggleKnob = document.createElement('span');
                toggleKnob.className = `domma-toggle-knob${col.visible ? ' active' : ''}`;

                toggleTrack.appendChild(toggleKnob);
                toggleWrapper.appendChild(toggleInput);
                toggleWrapper.appendChild(toggleTrack);

                this._addEventHandler(item, 'click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    col.visible = !col.visible;
                    // Update visuals immediately using CSS classes
                    if (col.visible) {
                        toggleTrack.classList.add('active');
                        toggleKnob.classList.add('active');
                    } else {
                        toggleTrack.classList.remove('active');
                        toggleKnob.classList.remove('active');
                    }
                    toggleInput.checked = col.visible;
                    // Re-render table but keep dropdown open
                    this._columnDropdownOpen = true;
                    this.render();
                    // Save settings when column visibility changes
                    this._saveSettings();
                });

                item.appendChild(labelText);
                item.appendChild(toggleWrapper);
                dropdown.appendChild(item);
            }

            // Toggle dropdown
            this._addEventHandler(columnBtn, 'click', (e) => {
                e.stopPropagation();
                this._columnDropdownOpen = !this._columnDropdownOpen;
                columnBtn.setAttribute('aria-expanded', String(this._columnDropdownOpen));
                if (this._columnDropdownOpen) {
                    dropdown.classList.add('show');
                } else {
                    dropdown.classList.remove('show');
                }
            });

            this._addEventHandler(columnWrapper, 'keydown', e => {
                if (e.key !== 'Escape' || !this._columnDropdownOpen) return;
                columnBtn.click();
                columnBtn.focus();
            });

            // Close on outside click
            this._addEventHandler(document, 'click', () => {
                if (this._columnDropdownOpen) {
                    this._columnDropdownOpen = false;
                    columnBtn.setAttribute('aria-expanded', 'false');
                    dropdown.classList.remove('show');
                }
            });

            // Prevent dropdown clicks from closing
            this._addEventHandler(dropdown, 'click', (e) => {
                e.stopPropagation();
            });

            columnWrapper.appendChild(columnBtn);
            columnWrapper.appendChild(dropdown);
            toolbar.appendChild(columnWrapper);
        }

        // Export panel
        if (opts.exportPanel) {
            const exportWrapper = document.createElement('div');
            exportWrapper.className = 'domma-table-export-wrapper';

            // Mode toggle (Copy / Download)
            let downloadMode = !!this._downloadMode;

            const toggleWrapper = document.createElement('div');
            toggleWrapper.className = 'domma-export-mode-toggle';

            const toggleLabel = document.createElement('span');
            toggleLabel.className = 'domma-export-mode-label active';
            toggleLabel.textContent = 'Copy';

            const toggleSwitch = document.createElement('label');
            toggleSwitch.className = 'domma-export-toggle-switch';

            const toggleInput = document.createElement('input');
            toggleInput.type = 'checkbox';
            toggleInput.className = 'domma-export-toggle-input';
            toggleInput.checked = downloadMode;
            toggleInput.setAttribute('aria-label', 'Download instead of copy');

            const toggleSlider = document.createElement('span');
            toggleSlider.className = 'domma-export-toggle-slider';

            const toggleKnob = document.createElement('span');
            toggleKnob.className = 'domma-export-toggle-knob';

            toggleSlider.appendChild(toggleKnob);
            toggleSwitch.appendChild(toggleInput);
            toggleSwitch.appendChild(toggleSlider);

            const toggleLabelRight = document.createElement('span');
            toggleLabelRight.className = 'domma-export-mode-label';
            toggleLabelRight.textContent = 'Download';

            const updateToggleState = () => {
                if (downloadMode) {
                    toggleSlider.classList.add('active');
                    toggleKnob.classList.add('active');
                    toggleLabel.classList.remove('active');
                    toggleLabelRight.classList.add('active');
                } else {
                    toggleSlider.classList.remove('active');
                    toggleKnob.classList.remove('active');
                    toggleLabel.classList.add('active');
                    toggleLabelRight.classList.remove('active');
                }
            };

            this._addEventHandler(toggleInput, 'change', () => {
                this._downloadMode = downloadMode = toggleInput.checked;
                updateToggleState();
            });

            updateToggleState();

            toggleWrapper.appendChild(toggleLabel);
            toggleWrapper.appendChild(toggleSwitch);
            toggleWrapper.appendChild(toggleLabelRight);
            exportWrapper.appendChild(toggleWrapper);

            // Separator
            const separator = document.createElement('span');
            separator.className = 'domma-export-separator';
            exportWrapper.appendChild(separator);

            if (opts.exportScopes) {
                const scope = document.createElement('select');
                scope.className = 'form-select dm-table-scope';
                scope.setAttribute('aria-label', 'Export rows');
                for (const [key,label] of Object.entries({auto:'Selection or results',selected:'Selected',page:'This page',filtered:'Filtered',all:'All rows'})) {
                    scope.add(new Option(label, key));
                }
                scope.value = this._scope;
                this._addEventHandler(scope, 'change', () => { this._scope = scope.value; });
                exportWrapper.append(scope);
            }
            const exportFormats = {
                xlsx: {label: 'XLSX', icon: icons.html('grid', {size: 16}), format: 'xlsx'},
                text: {
                    label: 'Text',
                    icon: icons.html('clipboard', {size: 16}),
                    format: 'text'
                },
                csv: {
                    label: 'CSV',
                    icon: icons.html('document', {size: 16}),
                    format: 'csv'
                },
                excel: {
                    label: 'Excel',
                    icon: icons.html('grid', {size: 16}),
                    format: 'excel'
                },
                json: {
                    label: 'JSON',
                    icon: icons.html('file-code', {size: 16}),
                    format: 'json'
                }
            };

            // Map old 'copy' option to 'text'
            const normalizedOptions = opts.exportOptions.map(opt => opt === 'copy' ? 'text' : opt);

            for (const exportType of normalizedOptions) {
                const config = exportFormats[exportType];
                if (!config) continue;

                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'domma-export-button btn btn-outline btn-sm';
                btn.setAttribute('data-export', exportType);
                if (config.format === 'xlsx') btn.title = 'Download XLSX workbook';
                btn.innerHTML = `${config.icon} ${config.label}`;

                const showFeedback = (message, success = true) => {
                    const originalText = btn.innerHTML;
                    btn.innerHTML = message;
                    btn.classList.add(success ? 'success' : 'error');
                    setTimeout(() => {
                        btn.innerHTML = originalText;
                        btn.classList.remove('success', 'error');
                    }, 1500);
                };
                this._addEventHandler(btn, 'click', async () => {
                    btn.disabled = true;
                    try {
                        if (downloadMode || config.format === 'xlsx') {
                            await this.downloadScope(config.format === 'text' ? 'csv' : config.format, this._scope);
                            showFeedback('Downloaded');
                        } else {
                            await this.copyToClipboard(config.format === 'excel' ? 'text' : config.format, {scope: this._scope});
                            showFeedback('Copied');
                        }
                    } catch (error) {
                        showFeedback('Export failed', false);
                        opts.onError?.(error);
                    } finally { btn.disabled = false; }
                });

                exportWrapper.appendChild(btn);
            }

            toolbar.appendChild(exportWrapper);
        }

        tableTools(this, toolbar);
        if (toolbar.childElementCount) {
            wrapper.appendChild(toolbar);
        }

        // Table
        const table = document.createElement('table');
        table.className = classes.table;
        table.style.cssText = 'width: 100%; border-collapse: collapse;';

        // Header
        const thead = document.createElement('thead');
        thead.className = classes.header;
        const headerRow = document.createElement('tr');

        // Selection checkbox column
        if (opts.selectable && opts.selectionMode === 'multiple') {
            const th = document.createElement('th');
            th.style.cssText = 'padding: 12px; border: 1px solid var(--dm-border, #ddd); background: var(--dm-table-header-bg, var(--dm-background-alt, #f8f9fa)); width: 40px;';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.setAttribute('aria-label', 'Select all rows');
            const count = this.getSelected().length;
            checkbox.checked = count > 0 && count === this._filteredData.length;
            checkbox.indeterminate = count > 0 && !checkbox.checked;
            // Nothing to select while skeleton rows stand in for the data
            checkbox.disabled = this._loading || !this._filteredData.length;
            this._addEventHandler(checkbox, 'change', () => {
                if (checkbox.checked) {
                    this.selectAll();
                } else {
                    this._filteredData.forEach(row => this._selected.delete(this._id(row)));
                    this.render();
                    this._notifySelection();
                }
            });
            th.appendChild(checkbox);
            headerRow.appendChild(th);
        }

        for (const col of visibleColumns) {
            const th = document.createElement('th');
            th.style.cssText = 'padding: 12px; border: 1px solid var(--dm-border, #ddd); background: var(--dm-table-header-bg, var(--dm-background-alt, #f8f9fa)); text-align: left;';
            if (col.width) {
                th.style.width = typeof col.width === 'number' ? col.width + 'px' : col.width;
                if (typeof col.width === 'number') th.style.minWidth = th.style.width;
            }

            const sort = this._sorts.find(s => s.column === col.key);
            if (sort) {
                th.classList.add(classes.sorted);
                th.classList.add(sort.direction === 'asc' ? classes.sortAsc : classes.sortDesc);
            }

            if (col.sortable) {
                th.style.cursor = 'pointer';
                th.tabIndex = 0;
                th.setAttribute('aria-sort', sort ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none');
                // The title is text, as it is on a column that does not sort
                th.textContent = `${col.title} `;
                const arrow = document.createElement('span');
                arrow.style.opacity = '0.5';
                arrow.setAttribute('aria-hidden', 'true');
                arrow.textContent = sort ? (sort.direction === 'asc' ? '▲' : '▼') : '⇅';
                th.appendChild(arrow);
                const toggleSort = event => {
                    if (event.target.closest('.dm-resizer')) return;
                    const currentSort = this._sorts.find(s => s.column === col.key);
                    const newDirection = currentSort?.direction === 'asc' ? 'desc' : 'asc';
                    if (event.shiftKey && opts.multiSort) {
                        this.sortMultiple([...this._sorts.filter(s => s.column !== col.key), {column: col.key, direction: newDirection}]);
                    } else this.sort(col.key, newDirection);
                };
                this._addEventHandler(th, 'click', toggleSort);
                this._addEventHandler(th, 'keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleSort(e);
                    }
                });
            } else {
                th.textContent = col.title;
            }

            decorateHeader(this, th, col);
            headerRow.appendChild(th);
        }
        const actions = opts.detail || opts.rowActions?.length;
        if (actions) {
            const th = document.createElement('th');
            th.textContent = 'Actions';
            headerRow.append(th);
        }

        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Body
        const tbody = document.createElement('tbody');
        tbody.className = classes.body;


        if (this._loading) {
            const configured = parseInt(opts.loadingSkeleton, 10);
            const count = configured > 0 ? configured : Math.min(this._pageSize || 5, 5);
            const cellCount = visibleColumns.length + (actions ? 1 : 0) +
                (opts.selectable && opts.selectionMode === 'multiple' ? 1 : 0);
            for (let i = 0; i < count; i++) {
                const tr = document.createElement('tr');
                tr.className = `${classes.row} domma-table-skeleton-row`;
                tr.setAttribute('aria-hidden', 'true');
                for (let c = 0; c < cellCount; c++) {
                    const td = document.createElement('td');
                    td.className = classes.cell;
                    td.style.cssText = 'padding: 12px; border: 1px solid var(--dm-border, #ddd);';
                    const bar = document.createElement('span');
                    bar.className = 'skeleton skeleton-text';
                    // A little variety so it reads as text, not a grid
                    bar.style.width = `${[80, 60, 70, 50][(i + c) % 4]}%`;
                    td.appendChild(bar);
                    tr.appendChild(td);
                }
                tbody.appendChild(tr);
            }
            table.setAttribute('aria-busy', 'true');
            const status = document.createElement('span');
            status.className = 'skeleton-status';
            status.setAttribute('role', 'status');
            status.setAttribute('aria-live', 'polite');
            wrapper.appendChild(status);
            // Filled after insertion: a live region that arrives already filled is often not announced
            setTimeout(() => { if (status.isConnected) status.textContent = opts.loadingLabel; }, 100);
        } else if (opts.loadingSkeleton) {
            table.setAttribute('aria-busy', 'false');
        }

        table.appendChild(tbody);
        mountViewport(this, wrapper, table, tbody, visibleColumns, pageData, headerRow);

        // Pagination (not while loading - "0 entries" would be untrue)
        if (opts.pagination && !this._loading && !this._error) {
            const paginationWrapper = document.createElement('div');
            paginationWrapper.className = classes.pagination;
            paginationWrapper.setAttribute('role', 'navigation');
            paginationWrapper.setAttribute('aria-label', 'Table pagination');
            paginationWrapper.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-top: 15px; padding: 10px 0;';

            const info = this.pageInfo();

            // Info
            const infoSpan = document.createElement('span');
            infoSpan.textContent = `Showing ${info.startRow}-${info.endRow} of ${info.totalRows}`;

            // Page size selector
            const pageSizeWrapper = document.createElement('span');
            pageSizeWrapper.innerHTML = 'Show ';
            const select = document.createElement('select');
            select.className = 'form-select';
            select.setAttribute('aria-label', 'Rows per page');
            select.style.cssText = 'width: auto; display: inline-block; margin: 0 5px;';
            for (const size of new Set([...opts.pageSizeOptions, this._pageSize])) {
                const option = document.createElement('option');
                option.value = size;
                option.textContent = size;
                if (size === this._pageSize) option.selected = true;
                select.appendChild(option);
            }
            this._addEventHandler(select, 'change', () => {
                this.pageSize(Number(select.value));
            });
            pageSizeWrapper.appendChild(select);
            pageSizeWrapper.appendChild(document.createTextNode(' entries'));

            // Page buttons
            const buttonsWrapper = document.createElement('span');
            buttonsWrapper.setAttribute('role', 'group');
            buttonsWrapper.setAttribute('aria-label', 'Pagination controls');
            const createBtn = (content, onClick, disabled = false, isIcon = false, ariaLabel = '') => {
                const btn = document.createElement('button');
                btn.type = 'button';
                if (ariaLabel) {
                    btn.setAttribute('aria-label', ariaLabel);
                }
                if (isIcon) {
                    btn.innerHTML = content;
                } else {
                    btn.textContent = content;
                }
                btn.disabled = disabled;
                if (disabled) {
                    btn.setAttribute('aria-disabled', 'true');
                }
                btn.style.cssText = 'padding: 6px 12px; margin: 0 2px; border: 1px solid var(--dm-border, #ddd); background: var(--dm-surface, #fff); cursor: pointer; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center;';
                if (disabled) btn.style.opacity = '0.5';
                this._addEventHandler(btn, 'click', onClick);
                return btn;
            };

            buttonsWrapper.appendChild(createBtn(icons.html('chevrons-left', {size: 14}), () => this.firstPage(), this._currentPage === 1, true, 'First page'));
            buttonsWrapper.appendChild(createBtn(icons.html('chevron-left', {size: 14}), () => this.prevPage(), this._currentPage === 1, true, 'Previous page'));

            // Page numbers
            const maxButtons = 5;
            let startPage = Math.max(1, this._currentPage - Math.floor(maxButtons / 2));
            let endPage = Math.min(info.totalPages, startPage + maxButtons - 1);
            startPage = Math.max(1, endPage - maxButtons + 1);

            for (let i = startPage; i <= endPage; i++) {
                const isCurrent = i === this._currentPage;
                const btn = createBtn(i, () => this.page(i), false, false, `Page ${i}`);
                if (isCurrent) {
                    btn.setAttribute('aria-current', 'page');
                    btn.style.background = 'var(--dm-primary, #007bff)';
                    btn.style.color = 'var(--dm-primary-text, #fff)';
                    btn.style.borderColor = 'var(--dm-primary, #007bff)';
                }
                buttonsWrapper.appendChild(btn);
            }

            buttonsWrapper.appendChild(createBtn(icons.html('chevron-right', {size: 14}), () => this.nextPage(), this._currentPage === info.totalPages, true, 'Next page'));
            buttonsWrapper.appendChild(createBtn(icons.html('chevrons-right', {size: 14}), () => this.lastPage(), this._currentPage === info.totalPages, true, 'Last page'));

            paginationWrapper.appendChild(pageSizeWrapper);
            paginationWrapper.appendChild(infoSpan);
            paginationWrapper.appendChild(buttonsWrapper);
            wrapper.appendChild(paginationWrapper);
        }

        this.element.appendChild(wrapper);

        // render() runs on EVERY state change (search, sort, paginate, filter,
        // pageSize, column toggle) and rebuilds the whole subtree via
        // innerHTML. Re-process framework content within it so consumer cell
        // markup produced by col.render() stays live across re-renders - icons
        // (data-icon spans) get re-scanned and tooltips (data-tooltip triggers)
        // get re-wired. Without this, action-button icons/popovers render once
        // and then vanish on the first paginate/search/sort. Mirrors
        // Form._initTooltips.
        this._reinitRenderedContent();
        restoreFocus(this, focus);

        if (opts.onRender) {
            opts.onRender(this);
        }

        return this;
    }

    /** @private */
    _reinitRenderedContent() {
        // Icons: `icons` is a direct import, so scan the rebuilt subtree.
        try {
            icons.scan(this.element);
        } catch { /* icons optional */ }

        // Tooltips: reach the tooltip factory lazily via the window.Domma global
        // to avoid a circular import between tables.js and elements.js (same
        // approach as Form._initTooltips). Fresh DOM nodes each render means no
        // duplicate-listener leak - old triggers are discarded with innerHTML.
        const tooltip = typeof window !== 'undefined'
            && window.Domma && window.Domma.elements && window.Domma.elements.tooltip;
        if (typeof tooltip === 'function') {
            this.element.querySelectorAll('[data-tooltip]').forEach((el) => {
                try {
                    tooltip(el, {position: 'top', trigger: 'hover', delay: {show: 200, hide: 0}});
                } catch { /* tooltip optional */ }
            });
        }
    }

    // ============================================
    // Event Handling
    // ============================================

    /** @private */
    _addEventHandler(element, event, handler) {
        element.addEventListener(event, handler);
        if (!this._eventListeners.has(element)) {
            this._eventListeners.set(element, []);
        }
        this._eventListeners.get(element).push({event, handler});
    }

    /** @private */
    _clearEventListeners() {
        for (const control of this._controls.splice(0)) control.destroy();
        for (const [element, listeners] of this._eventListeners) {
            for (const {event, handler} of listeners) {
                element.removeEventListener(event, handler);
            }
        }
        this._eventListeners.clear();
    }

    /** @private */
    _restoreIconsBeforeRebuild() {
        // Find all processed SVG icons and replace them with data-icon attributes
        const processedIcons = this.element.querySelectorAll('svg[data-icon-processed="true"][data-original-icon]');

        processedIcons.forEach(svg => {
            const originalIconName = svg.getAttribute('data-original-icon');
            if (originalIconName) {
                // Create a replacement element with the original data-icon attribute
                const replacement = document.createElement('span');
                replacement.setAttribute('data-icon', originalIconName);

                // Copy any additional data attributes from the original if they exist
                const iconSize = svg.getAttribute('data-icon-size');
                const iconColor = svg.getAttribute('data-icon-color') || svg.getAttribute('data-icon-colour');
                const iconClass = svg.getAttribute('data-icon-class');

                if (iconSize) replacement.setAttribute('data-icon-size', iconSize);
                if (iconColor) replacement.setAttribute('data-icon-colour', iconColor);
                if (iconClass) replacement.setAttribute('data-icon-class', iconClass);

                // Replace the SVG with the data-icon element
                svg.replaceWith(replacement);
            }
        });
    }

    /**
     * @overload
     * @param {'sort'} event
     * @param {(event: TableSortEvent) => void} callback
     * @returns {this}
     */
    /**
     * @overload
     * @param {'filter'} event
     * @param {(event: TableFilterEvent) => void} callback
     * @returns {this}
     */
    /**
     * @overload
     * @param {'page'} event
     * @param {(info: PageInfo) => void} callback
     * @returns {this}
     */
    /**
     * @overload
     * @param {'select'} event
     * @param {(selected: TableRow[], indices: number[]) => void} callback
     * @returns {this}
     */
    /**
     * @overload
     * @param {'edit'} event
     * @param {(event: TableEditEvent) => void} callback
     * @returns {this}
     */
    /**
     * @overload
     * @param {'export'} event
     * @param {(event: TableExportEvent) => void} callback
     * @returns {this}
     */
    /**
     * @overload
     * @param {'render'} event
     * @param {(table: TableInstance) => void} callback
     * @returns {this}
     */
    /**
     * @overload
     * @param {TableEventType} event
     * @param {TableEventCallback} callback
     * @returns {this}
     */
    /**
     * Set the callback for an event (the same slot as the matching `on<Event>` option, so it
     * replaces that one). Unknown events are ignored.
     * @param {TableEventType} event
     * @param {TableEventCallback} callback
     * @returns {this}
     */
    on(event, callback) {
        const validEvents = ['sort', 'filter', 'page', 'select', 'edit', 'render', 'export'];
        if (validEvents.includes(event)) {
            const optKey = event === 'page' ? 'onPageChange' : 'on' + event.charAt(0).toUpperCase() + event.slice(1);
            this.options[optKey] = callback;
        }
        return this;
    }

    /**
     * Remove the callback for an event.
     * @param {TableEventType} event
     * @returns {this}
     */
    off(event) {
        const optKey = event === 'page' ? 'onPageChange' : 'on' + event.charAt(0).toUpperCase() + event.slice(1);
        this.options[optKey] = null;
        return this;
    }

    // ============================================
    // Lifecycle
    // ============================================

    /**
     * Re-apply filters and sort, then render.
     * @returns {this}
     */
    refresh() {
        this._query();
        return this;
    }

    /**
     * Remove the listeners and empty the element.
     * @returns {void}
     */
    destroy() {
        this._destroyed = true;
        this._request?.abort();
        this._exportRequest?.abort();
        clearTimeout(this._searchTimer);
        if (tables.get(this.element) === this) tables._instances.delete(this.element);
        this._clearEventListeners();
        if (this.element) {
            this.element.innerHTML = '';
        }
    }
}

// ============================================
// Tables Module Export
// ============================================

/** @typedef {typeof tables} Tables */

export const tables = {
    /** @type {Map<HTMLElement, TableInstance>} @private */
    _instances: new Map(),

    /**
     * Create a table in a container (a later create on the same element replaces the registered one).
     * @param {string|HTMLElement} selector - Container element or selector
     * @param {TableOptions} [options]
     * @returns {TableInstance}
     */
    create(selector, options = {}) {
        const element = typeof selector === 'string'
            ? document.querySelector(selector)
            : selector;

        if (element) this._instances.get(element)?.destroy();
        const instance = new TableInstance(element, options);
        if (element) {
            this._instances.set(element, instance);
        }
        return instance;
    },

    /**
     * The table created in a container, if any.
     * @param {string|HTMLElement} selector
     * @returns {TableInstance|undefined}
     */
    get(selector) {
        const element = typeof selector === 'string'
            ? document.querySelector(selector)
            : selector;
        return this._instances.get(element);
    },

    /**
     * Destroy the table in a container and forget it.
     * @param {string|HTMLElement} selector
     * @returns {void}
     */
    destroy(selector) {
        const element = typeof selector === 'string'
            ? document.querySelector(selector)
            : selector;
        const instance = this._instances.get(element);
        if (instance) {
            instance.destroy();
            this._instances.delete(element);
        }
    },

    /**
     * Destroy every table created through `tables.create()`.
     * @returns {void}
     */
    destroyAll() {
        for (const instance of this._instances.values()) {
            instance.destroy();
        }
        this._instances.clear();
    }
};
