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
    static stripeColors: {
        none: string;
        lighter: string;
        light: string;
        medium: string;
        dark: string;
        'primary-tint': string;
        'success-tint': string;
        'warning-tint': string;
        'danger-tint': string;
        'info-tint': string;
        default: string;
    };
    static hoverColors: {
        none: string;
        lighter: string;
        light: string;
        medium: string;
        dark: string;
        default: string;
    };
    /**
     * @param {string|HTMLElement|null} element - Container element or selector
     * @param {TableOptions} [options]
     */
    constructor(element: string | HTMLElement | null, options?: TableOptions);
    /** @type {HTMLElement|null} */
    element: HTMLElement | null;
    /** @type {TableOptions} */
    options: TableOptions;
    _data: TableRow[];
    _originalData: TableRow[];
    _history: any[];
    _dirty: Set<any>;
    _expanded: Set<any>;
    _controls: any[];
    _scrollTop: number;
    _total: number;
    _scope: string;
    _destroyed: boolean;
    ready: Promise<void>;
    _virtual: boolean | undefined;
    _filteredData: TableRow[];
    _currentPage: number;
    _pageSize: number;
    _sorts: any[];
    _filters: any[];
    _searchQuery: string;
    _selected: Set<any>;
    _editingCell: {
        row: TableRow;
        col: TableColumn;
    } | null;
    _eventListeners: Map<any, any>;
    _columnDropdownOpen: boolean;
    _searchIsRegex: boolean;
    _loading: boolean;
    /** @type {TableColumn[]} @private */
    private _columns;
    /** @private */
    private _init;
    /**
     * Resolve a color value - supports named variants, CSS variables, and direct colors
     * @param {string} colorValue - Named variant (e.g., 'light') or direct color (e.g., '#fff')
     * @param {Object} colorMap - Dictionary to lookup named variants
     * @param {string} fallback - Fallback color if value is invalid
     * @returns {string} Resolved color value
     * @private
     */
    private _resolveColor;
    /**
     * Get the stripe color configuration for a row
     * @param {number} rowIndex - The row index (0-based)
     * @returns {Object} Object with { background, hover } colors
     * @private
     */
    private _getRowColors;
    /** Resolve identity independently of array position. Ambiguous keys never target a neighbour. */
    _indexRows(): void;
    _byKey: Map<any, any> | undefined;
    _positions: Map<any, any> | undefined;
    _id(row: any): any;
    _indexById(id: any): any;
    _findRowIndex(identifier: any): any;
    _replace(rows: any, preserve?: boolean): void;
    _error: unknown;
    /**
     * Replace records and retain selection for surviving unique keys.
     * @param {TableRow[]} data
     */
    setData(data: TableRow[]): this;
    /**
     * Read the records on the current page.
     * @returns {TableRow[]}
     */
    getData(): TableRow[];
    /**
     * Show or hide skeleton rows during a reload.
     * @param {boolean} [on]
     */
    setLoading(on?: boolean): this;
    /**
     * Check whether skeleton rows are showing.
     * @returns {boolean}
     */
    isLoading(): boolean;
    /**
     * Read all matching records in their current sort order.
     * @returns {TableRow[]}
     */
    getFilteredData(): TableRow[];
    /**
     * Read the current records in source order.
     * @returns {TableRow[]}
     */
    getOriginalData(): TableRow[];
    _mutate(changes: any, additions?: any[]): this;
    /**
     * Append a record.
     * @param {TableRow} row
     */
    addRow(row: TableRow): this;
    /**
     * Append several records in one operation.
     * @param {TableRow[]} rows
     */
    addRows(rows: TableRow[]): this;
    /** Numbers remain original indices. Use updateRowById for numeric keys.
     * @param {number|string} identifier
     * @param {Partial<TableRow>} rowData
     * @param {boolean} [replace]
     */
    updateRow(identifier: number | string, rowData: Partial<TableRow>, replace?: boolean): this;
    /**
     * Update a record by its unique key.
     * @param {number|string} id
     * @param {TableRow} values
     */
    updateRowById(id: number | string, values: TableRow): this;
    /** Entries identify rows by rowKey, never by position.
     * @param {Array<{id:number|string|TableRow, values:TableRow}>} entries */
    updateRows(entries: Array<{
        id: number | string | TableRow;
        values: TableRow;
    }>): this;
    /** @param {number|string} identifier Original index or string key. */
    removeRow(identifier: number | string): this;
    /**
     * Remove a record by its unique key.
     * @param {string|number} id
     */
    removeRowById(id: string | number): this;
    /**
     * Remove a batch by keys or row objects.
     * @param {Array<string|number|TableRow>} ids
     */
    removeRows(ids: Array<string | number | TableRow>): this;
    /**
     * Undo the most recent local data change.
     * @returns {this}
     */
    undo(): this;
    /**
     * Read added and changed records since the last save.
     * @returns {TableRow[]}
     */
    getDirtyRows(): TableRow[];
    /**
     * Clear dirty indicators and undo history after saving.
     * @returns {this}
     */
    markClean(): this;
    /**
     * Sort by one column (replaces any other sort).
     * @param {string} column
     * @param {SortDirection} [direction='asc']
     * @returns {this}
     */
    sort(column: string, direction?: SortDirection): this;
    /**
     * Sort by several columns, first entry first.
     * @param {SortState[]} sorts
     * @returns {this}
     */
    sortMultiple(sorts: SortState[]): this;
    /** @returns {this} */
    clearSort(): this;
    /** @private */
    private _applySort;
    /**
     * Search every column (plain text, case-insensitive, or a regular expression in regex mode).
     * @param {string} query
     * @returns {this}
     */
    search(query: string): this;
    /**
     * @param {boolean} isRegex - true treats the search query as a regular expression
     * @returns {this}
     */
    setSearchMode(isRegex: boolean): this;
    /** @returns {this} */
    toggleSearchMode(): this;
    /**
     * Filter one column (replaces that column's earlier filter; an empty value removes it).
     * @param {string} column
     * @param {any} value
     * @param {FilterOperator} [operator='equals']
     * @returns {this}
     */
    filter(column: string, value: any, operator?: FilterOperator): this;
    /**
     * Filter with a custom predicate (replaces the previous one).
     * @param {(row: TableRow, index: number, rows: TableRow[]) => boolean} filterFn
     * @returns {this}
     */
    filterBy(filterFn: (row: TableRow, index: number, rows: TableRow[]) => boolean): this;
    _customFilter: ((row: TableRow, index: number, rows: TableRow[]) => boolean) | null | undefined;
    /**
     * Clear the column filters, the search and the custom filter.
     * @returns {this}
     */
    clearFilters(): this;
    /** @private */
    private _applyFilters;
    /** @private */
    private _matchFilter;
    /** @private */
    private _applyFiltersAndSort;
    _local(): this;
    _query(): this;
    /** Fetches only the requested page. Stale responses cannot overwrite a newer query. */
    _loadPage(): any;
    _request: AbortController | undefined;
    /**
     * Read the current paging, sorting, search and filter parameters.
     */
    getQuery(): {
        page: number;
        pageSize: number;
        search: string;
        regex: boolean;
        filters: any[];
        sorts: any[];
    };
    _viewKey(): string;
    /**
     * List saved view names.
     * @returns {string[]}
     */
    getViews(): string[];
    /**
     * Save the current query and column layout by name.
     * @param {string} name
     */
    saveView(name: string): this;
    _viewName: string | undefined;
    /**
     * Apply a named view from browser storage.
     * @param {string} name
     */
    loadView(name: string): this;
    /**
     * Forget a named view.
     * @param {string} name
     */
    deleteView(name: string): this;
    _restoreColumns(columns: any): void;
    /**
     * Move a column to a zero-based position.
     * @param {string} key
     * @param {number} position
     */
    moveColumn(key: string, position: number): this;
    /**
     * Pin or unpin a column at the leading edge.
     * @param {string} key
     * @param {boolean} [pinned]
     */
    pinColumn(key: string, pinned?: boolean): this;
    /**
     * Go to a page (1-based, clamped to the page range).
     * @param {number} pageNum
     * @returns {this}
     */
    page(pageNum: number): this;
    /**
     * @param {number} size - Rows per page
     * @returns {this}
     */
    pageSize(size: number): this;
    /** @returns {this} */
    nextPage(): this;
    /** @returns {this} */
    prevPage(): this;
    /** @returns {this} */
    firstPage(): this;
    /** @returns {this} */
    lastPage(): this;
    /** @returns {PageInfo} */
    pageInfo(): PageInfo;
    /** @private */
    private _getTotalPages;
    /** @private */
    private _getPageData;
    _notifySelection(): void;
    _choose(identifiers: any, operation: any): this;
    /** @param {string|number|TableRow|Array<string|number|TableRow>} identifier */
    select(identifier: string | number | TableRow | Array<string | number | TableRow>): this;
    /** @param {string|number|TableRow|Array<string|number|TableRow>} identifier */
    deselect(identifier: string | number | TableRow | Array<string | number | TableRow>): this;
    /** @param {string|number|TableRow} identifier */
    toggleSelect(identifier: string | number | TableRow): this;
    /** Select all filtered rows, including other local pages. */
    selectAll(): this;
    deselectAll(): this;
    /**
     * Read selected records matching the current filters.
     * @returns {TableRow[]}
     */
    getSelected(): TableRow[];
    /**
     * Find original positions of selected matching rows.
     * @returns {number[]}
     */
    getSelectedIndices(): number[];
    /** @param {string|number|TableRow} identifier */
    isSelected(identifier: string | number | TableRow): boolean;
    /** @private */
    private _getStorageKey;
    /** @private */
    private _loadSettings;
    /** @private */
    private _saveSettings;
    /**
     * Forget the persisted settings (with `persistSettings`).
     * @returns {void}
     */
    clearSettings(): void;
    /**
     * @param {string} key
     * @returns {this}
     */
    showColumn(key: string): this;
    /**
     * @param {string} key
     * @returns {this}
     */
    hideColumn(key: string): this;
    /**
     * @param {string} key
     * @returns {this}
     */
    toggleColumn(key: string): this;
    /** @returns {TableColumn[]} */
    getVisibleColumns(): TableColumn[];
    /** @returns {TableColumn[]} */
    getHiddenColumns(): TableColumn[];
    /**
     * @param {string} key
     * @param {string|number} width - A number is pixels
     * @returns {this}
     */
    resizeColumn(key: string, width: string | number): this;
    /** @returns {TableColumn[]} */
    getColumns(): TableColumn[];
    /**
     * Open a cell's editor (needs `editable`).
     * @param {number} rowIndex - Row index on the current page
     * @param {string} column
     * @returns {this}
     */
    editCell(rowIndex: number, column: string): this;
    _editor(td: any, row: any, col: any): void;
    /**
     * Validate and commit the active editor.
     * @returns {this}
     */
    saveEdits(): this;
    /**
     * Close the editor without saving.
     * @returns {this}
     */
    cancelEdits(): this;
    /**
     * Selected rows if any, otherwise every filtered row, as CSV.
     * @param {{columns?: TableColumn[], scope?: ExportScope, includeHeaders?: boolean}} [options]
     * @returns {string}
     */
    toCSV(options?: {
        columns?: TableColumn[];
        scope?: ExportScope;
        includeHeaders?: boolean;
    }): string;
    /** @private */
    private _getExportData;
    /**
     * Create a single-sheet Excel workbook.
     * @param {{columns?: TableColumn[], scope?: ExportScope}} [options]
     * @returns {Blob}
     */
    toXLSX(options?: {
        columns?: TableColumn[];
        scope?: ExportScope;
    }): Blob;
    /** Load remote pages only on explicit request. Never silently export just the current page.
     * @param {ExportFormat} format @param {ExportScope} scope @param {string} [filename] */
    downloadScope(format: ExportFormat, scope: ExportScope, filename?: string): Promise<void>;
    _exportRequest: AbortController | undefined;
    /**
     * Selected rows if any, otherwise every filtered row, as a JSON string (visible columns only).
     * @param {{columns?: TableColumn[], scope?: ExportScope, pretty?: boolean}} [options]
     * @returns {string}
     */
    toJSON(options?: {
        columns?: TableColumn[];
        scope?: ExportScope;
        pretty?: boolean;
    }): string;
    /**
     * Download the export as a file (default name data.csv / data.xls / data.json).
     * @param {ExportFormat} format
     * @param {string} [filename]
     * @param {{scope?:ExportScope}} [options]
     * @returns {void}
     */
    download(format: ExportFormat, filename?: string, options?: {
        scope?: ExportScope;
    }): void;
    /**
     * Selected rows if any, otherwise every filtered row, as an Excel-readable HTML document.
     * @param {{columns?: TableColumn[], scope?: ExportScope}} [options]
     * @returns {string}
     */
    toExcel(options?: {
        columns?: TableColumn[];
        scope?: ExportScope;
    }): string;
    /**
     * Copy the export to the clipboard: 'text' (tab-separated, default), 'csv' or 'json'.
     * @param {'text'|'csv'|'json'} [format='text']
     * @param {{scope?:ExportScope}} [options]
     * @returns {Promise<this>}
     */
    copyToClipboard(format?: "text" | "csv" | "json", options?: {
        scope?: ExportScope;
    }): Promise<this>;
    /** @private */
    private _escapeHtml;
    /**
     * Print filtered records or the loaded remote page.
     * @returns {this}
     */
    print(): this;
    _printing: boolean | undefined;
    /**
     * Rebuild the table's DOM.
     * @returns {this}
     */
    render(): this;
    _scrollLeft: number | undefined;
    _rebuilding: boolean | undefined;
    _searchTimer: number | undefined;
    _downloadMode: any;
    /** @private */
    private _reinitRenderedContent;
    /** @private */
    private _addEventHandler;
    /** @private */
    private _clearEventListeners;
    /** @private */
    private _restoreIconsBeforeRebuild;
    /**
     * @overload
     * @param {'sort'} event
     * @param {(event: TableSortEvent) => void} callback
     * @returns {this}
     */
    on(event: "sort", callback: (event: TableSortEvent) => void): this;
    /**
     * @overload
     * @param {'filter'} event
     * @param {(event: TableFilterEvent) => void} callback
     * @returns {this}
     */
    on(event: "filter", callback: (event: TableFilterEvent) => void): this;
    /**
     * @overload
     * @param {'page'} event
     * @param {(info: PageInfo) => void} callback
     * @returns {this}
     */
    on(event: "page", callback: (info: PageInfo) => void): this;
    /**
     * @overload
     * @param {'select'} event
     * @param {(selected: TableRow[], indices: number[]) => void} callback
     * @returns {this}
     */
    on(event: "select", callback: (selected: TableRow[], indices: number[]) => void): this;
    /**
     * @overload
     * @param {'edit'} event
     * @param {(event: TableEditEvent) => void} callback
     * @returns {this}
     */
    on(event: "edit", callback: (event: TableEditEvent) => void): this;
    /**
     * @overload
     * @param {'export'} event
     * @param {(event: TableExportEvent) => void} callback
     * @returns {this}
     */
    on(event: "export", callback: (event: TableExportEvent) => void): this;
    /**
     * @overload
     * @param {'render'} event
     * @param {(table: TableInstance) => void} callback
     * @returns {this}
     */
    on(event: "render", callback: (table: TableInstance) => void): this;
    /**
     * @overload
     * @param {TableEventType} event
     * @param {TableEventCallback} callback
     * @returns {this}
     */
    on(event: TableEventType, callback: TableEventCallback): this;
    /**
     * Remove the callback for an event.
     * @param {TableEventType} event
     * @returns {this}
     */
    off(event: TableEventType): this;
    /**
     * Re-apply filters and sort, then render.
     * @returns {this}
     */
    refresh(): this;
    /**
     * Remove the listeners and empty the element.
     * @returns {void}
     */
    destroy(): void;
}
export namespace tables {
    let _instances: Map<HTMLElement, TableInstance>;
    /**
     * Create a table in a container (a later create on the same element replaces the registered one).
     * @param {string|HTMLElement} selector - Container element or selector
     * @param {TableOptions} [options]
     * @returns {TableInstance}
     */
    function create(selector: string | HTMLElement, options?: TableOptions): TableInstance;
    /**
     * The table created in a container, if any.
     * @param {string|HTMLElement} selector
     * @returns {TableInstance|undefined}
     */
    function get(selector: string | HTMLElement): TableInstance | undefined;
    /**
     * Destroy the table in a container and forget it.
     * @param {string|HTMLElement} selector
     * @returns {void}
     */
    function destroy(selector: string | HTMLElement): void;
    /**
     * Destroy every table created through `tables.create()`.
     * @returns {void}
     */
    function destroyAll(): void;
}
/**
 * A data row - a plain object keyed by column key.
 */
export type TableRow = Record<string, any>;
export type SortDirection = "asc" | "desc";
export type SelectionMode = "single" | "multiple";
export type ExportScope = "auto" | "page" | "selected" | "filtered" | "all";
/**
 * Formats `download()` writes (anything else is written as JSON).
 */
export type ExportFormat = "csv" | "json" | "excel" | "xlsx";
/**
 * Buttons the export panel can show ('copy' is an alias of 'text').
 */
export type TableExportOption = "copy" | "text" | "csv" | "excel" | "xlsx" | "json";
export type TableEventType = "sort" | "filter" | "page" | "select" | "edit" | "render" | "export";
/**
 * Column filter operators. Text comparisons are case-insensitive; 'between' takes `[min, max]`,
 * 'in' takes an array of values. An unknown operator compares as 'equals'.
 */
export type FilterOperator = "equals" | "contains" | "startsWith" | "endsWith" | "gt" | "lt" | "gte" | "lte" | "between" | "in" | "range";
/**
 * A column as passed in `options.columns` (a plain string is shorthand for `{key}`).
 */
export type ColumnDefinition = {
    /**
     * - Column key in the data object
     */
    key: string;
    /**
     * - Header text (defaults to the key)
     */
    title?: string | undefined;
    /**
     * - false turns sorting off for this column (also off when `options.sortable` is false)
     */
    sortable?: boolean | undefined;
    /**
     * - false marks the column as not filterable
     */
    filterable?: boolean | undefined;
    /**
     * - Double-click to edit the cell (needs `options.editable`)
     */
    editable?: boolean | undefined;
    /**
     * - Column width; a number is pixels
     */
    width?: string | number | undefined;
    /**
     * - Cell HTML (set as innerHTML)
     */
    render?: ((value: any, row: TableRow, index: number) => string) | undefined;
    /**
     * - Stored on the column for custom filter UIs
     */
    filterOptions?: any[] | undefined;
    editor?: "number" | "select" | "text" | "checkbox" | "date" | undefined;
    validate?: ((value: any, row: TableRow) => boolean | string | void) | undefined;
    aggregate?: "min" | "max" | "count" | "sum" | "avg" | undefined;
    pinned?: boolean | undefined;
    /**
     * - false starts the column hidden
     */
    visible?: boolean | undefined;
};
/**
 * A column after normalisation, as `getColumns()` returns it.
 */
export type TableColumn = {
    key: string;
    title: string;
    sortable: boolean;
    filterable: boolean;
    editable: boolean;
    width: string | number | null;
    render: ((value: any, row: TableRow, index: number) => string) | null;
    filterOptions: any[] | null;
    visible: boolean;
    editor?: ColumnDefinition["editor"];
    validate?: ColumnDefinition["validate"];
    aggregate?: ColumnDefinition["aggregate"];
    pinned?: boolean | undefined;
};
export type SortState = {
    column: string;
    direction: SortDirection;
};
export type FilterState = {
    column: string;
    value: any;
    operator?: FilterOperator | undefined;
};
export type PageInfo = {
    /**
     * - Current page (1-based)
     */
    page: number;
    pageSize: number;
    totalPages: number;
    /**
     * - Rows after filtering
     */
    totalRows: number;
    /**
     * - 1-based index of the first row on the page
     */
    startRow: number;
    /**
     * - 1-based index of the last row on the page
     */
    endRow: number;
};
/**
 * Payload of `onSort`: `sort()` sends column + direction + sorts, `sortMultiple()` sends sorts only.
 */
export type TableSortEvent = {
    column?: string | undefined;
    direction?: SortDirection | undefined;
    sorts: SortState[];
};
/**
 * Payload of `onFilter`: `type: 'search'` from `search()`, `type: 'column'` from `filter()`.
 */
export type TableFilterEvent = {
    type: "search" | "column";
    query?: string | undefined;
    isRegex?: boolean | undefined;
    column?: string | undefined;
    value?: any;
    operator?: FilterOperator | undefined;
};
/**
 * Payload of `onEdit`.
 */
export type TableEditEvent = {
    row: TableRow;
    column: string;
    oldValue: any;
    newValue: any;
};
/**
 * Payload of `onExport`.
 */
export type TableExportEvent = {
    format: ExportFormat | "clipboard";
    filename?: string | undefined;
    rowCount: number;
    selectedOnly?: boolean | undefined;
};
/**
 * What an event callback receives: sort -> TableSortEvent, filter -> TableFilterEvent,
 * page -> PageInfo, select -> the selected rows, edit -> TableEditEvent, render -> the table.
 */
export type TableEventData = TableSortEvent | TableFilterEvent | PageInfo | TableRow[] | TableEditEvent | TableInstance | TableExportEvent;
export type TableEventCallback = (data: TableEventData) => void;
/**
 * CSS class names the table renders with.
 */
export type TableClasses = {
    wrapper?: string | undefined;
    table?: string | undefined;
    header?: string | undefined;
    body?: string | undefined;
    row?: string | undefined;
    cell?: string | undefined;
    selected?: string | undefined;
    sorted?: string | undefined;
    sortAsc?: string | undefined;
    sortDesc?: string | undefined;
    pagination?: string | undefined;
    search?: string | undefined;
};
export type TableAction = {
    label: string;
    action: (rows: TableRow[], table: TableInstance) => void;
};
export type TableQuery = {
    page: number;
    pageSize: number;
    sorts: SortState[];
    filters: FilterState[];
    search: string;
    regex: boolean;
    signal: AbortSignal;
};
export type TableOptions = {
    dataSource?: ((query: TableQuery) => Promise<{
        rows: TableRow[];
        total: number;
    }>) | undefined;
    onError?: ((error: unknown) => void) | undefined;
    /**
     * - Local fixed-height rows, without groups or details
     */
    virtual?: boolean | undefined;
    /**
     * - Viewport pixels
     */
    height?: number | undefined;
    rowHeight?: number | undefined;
    stickyHeader?: boolean | undefined;
    reorderable?: boolean | undefined;
    density?: "comfortable" | "compact" | "spacious" | undefined;
    mobileCards?: boolean | undefined;
    groupBy?: string | undefined;
    detail?: ((row: TableRow) => string | Node) | undefined;
    rowActions?: TableAction[] | undefined;
    bulkActions?: TableAction[] | undefined;
    contextMenu?: boolean | undefined;
    filterPanel?: boolean | undefined;
    highlight?: boolean | undefined;
    savedViews?: boolean | undefined;
    undoLimit?: number | undefined;
    printable?: boolean | undefined;
    emptyText?: string | undefined;
    exportScopes?: boolean | undefined;
    /**
     * - Initial data
     */
    data?: TableRow[] | undefined;
    /**
     * - Column definitions
     */
    columns?: (string | ColumnDefinition)[] | undefined;
    /**
     * - Row identity field for select / update / remove (default 'id')
     */
    rowKey?: string | undefined;
    /**
     * - Enable sorting (default true)
     */
    sortable?: boolean | undefined;
    /**
     * - Allow sorting by several columns (default false)
     */
    multiSort?: boolean | undefined;
    /**
     * - Sort applied on first render
     */
    defaultSort?: SortState | null | undefined;
    /**
     * - Enable filtering (default true)
     */
    filterable?: boolean | undefined;
    /**
     * - Show the search box (default true)
     */
    searchable?: boolean | undefined;
    /**
     * - Search box placeholder (default 'Search...')
     */
    searchPlaceholder?: string | undefined;
    /**
     * - Enable pagination (default true)
     */
    pagination?: boolean | undefined;
    /**
     * - Rows per page (default 10)
     */
    pageSize?: number | undefined;
    /**
     * - Page size choices (default [10, 25, 50, 100])
     */
    pageSizeOptions?: number[] | undefined;
    /**
     * - Enable row selection (default false)
     */
    selectable?: boolean | undefined;
    /**
     * - default 'single'
     */
    selectionMode?: SelectionMode | undefined;
    /**
     * - Enable cell editing on editable columns (default false)
     */
    editable?: boolean | undefined;
    /**
     * - default 'cell'
     */
    editMode?: string | undefined;
    /**
     * - default true
     */
    resizable?: boolean | undefined;
    /**
     * - Skeleton rows until the first setData()/addRow(): true = min(pageSize, 5), or a row count
     */
    loadingSkeleton?: number | boolean | undefined;
    /**
     * - Screen-reader status while loading (default 'Loading...')
     */
    loadingLabel?: string | undefined;
    /**
     * - Striped rows (default true)
     */
    striped?: boolean | undefined;
    /**
     * - Row hover colour (default true)
     */
    hover?: boolean | undefined;
    /**
     * - default true
     */
    bordered?: boolean | undefined;
    /**
     * - default true
     */
    responsive?: boolean | undefined;
    /**
     * - Named variant (see TableInstance.stripeColors), hex/rgb/hsl or var()
     */
    evenRowColor?: string | null | undefined;
    /**
     * - Named variant or colour
     */
    oddRowColor?: string | null | undefined;
    /**
     * - Named variant (see TableInstance.hoverColors) or colour
     */
    hoverColor?: string | null | undefined;
    /**
     * - CSS class names
     */
    classes?: TableClasses | undefined;
    /**
     * - Show the export panel (default false)
     */
    exportPanel?: boolean | undefined;
    /**
     * - Export panel buttons (default ['copy', 'csv', 'excel', 'json'])
     */
    exportOptions?: TableExportOption[] | undefined;
    /**
     * - Show the column visibility menu (default false)
     */
    columnToggle?: boolean | undefined;
    /**
     * - Show the regex search toggle (default false)
     */
    regexSearch?: boolean | undefined;
    /**
     * - Remember column visibility/width, sorting and page size (default false)
     */
    persistSettings?: boolean | undefined;
    /**
     * - Storage key (defaults to `domma-table-<element id>`)
     */
    storageKey?: string | null | undefined;
    onSort?: ((event: TableSortEvent) => void) | null | undefined;
    onFilter?: ((event: TableFilterEvent) => void) | null | undefined;
    onPageChange?: ((info: PageInfo) => void) | null | undefined;
    onSelect?: ((selected: TableRow[], indices: number[]) => void) | null | undefined;
    onEdit?: ((event: TableEditEvent) => void) | null | undefined;
    onRender?: ((table: TableInstance) => void) | null | undefined;
    onExport?: ((event: TableExportEvent) => void) | null | undefined;
};
export type Tables = typeof tables;
