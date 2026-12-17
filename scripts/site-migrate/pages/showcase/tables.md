---
title: Tables
description: "Build interactive tables with filters, inline editing, saved views, virtual scrolling and XLSX export."
layout: with-sidebar
status: published
sortOrder: 50
---

[hero title="Tables" tagline="Explore data, edit rows and export exactly the records you need." align="center"][/hero]

## Table builder

Start with six jobs. Pick columns, turn on editing or export, and open **Generated JavaScript** to copy the configuration with its sample data.

[showcase-demo id="showcase/tables/builder" title="Job board" /]

## Creating tables

Give the table an empty container such as `<div id="people"></div>`. The instance owns the contents of that container.

```javascript
const table = Domma.tables.create('#people', {
    data: [{id: 12, name: 'Sam', team: 'Sales'}, {id: 8, name: 'Ali', team: 'Design'}],
    columns: ['name', {key: 'team', title: 'Team', filterOptions: ['Sales', 'Design']}],
    rowKey: 'id', filterPanel: true, selectable: true, selectionMode: 'multiple',
    searchable: true, sortable: true, pageSize: 10, mobileCards: true
});
```

Use a unique, stable `rowKey` for each record. String columns use the key as their heading. Column objects accept `title`, `visible`, `sortable`, `filterable`, `width` and `render(value, row, pageIndex)`. The default renderer displays plain text. A custom renderer returns HTML, so escape untrusted values before inserting them.

## Interactive demo

Choose multiple stages in one Card Dropdown. Use the same bar to close it. Name the view, save it and return to it after changing filters. Expand a contact or use Actions and the right-click menu to change their stage.

[showcase-demo id="showcase/tables/interactive-demo" title="CRM contacts" /]

## Sorting

Activate a heading by click, Enter or Space. Shift adds a second sort when `multiSort` is enabled. Use arrow keys within the cells, Space to select a row and Enter to open an editable cell.

[showcase-demo id="showcase/tables/sorting" title="Compare salaries" /]

```javascript
table.sort('name', 'asc');
table.sortMultiple([{column:'team', direction:'asc'}, {column:'name', direction:'desc'}]);
table.clearSort();
```

## Filtering

Enable `filterPanel` for removable chips and Clear all. A column with `filterOptions` offers multiple choices. The full bundle uses Card Dropdowns and smaller builds can use a native multiple select. Use `editor: 'checkbox'` for booleans or `'date'` and `'number'` for inclusive ranges. Dates use YYYY-MM-DD. Leave either end blank for an open range. Use `highlight` for literal search and `regexSearch` for the optional regex switch.

```javascript
table.search('Sam').filter('team', ['Sales', 'Design'], 'in');
table.setSearchMode(true).search('^Sam');
table.filterBy(row => row.id > 10);
table.clearFilters();
```

Other operators include `equals`, `contains`, `startsWith`, `endsWith`, `gt`, `gte`, `lt`, `lte`, `between` and `range`. A null value removes a column filter. `filterBy` runs locally and functions are excluded from saved views.

## Pagination

The orders example simulates a server. Search or change pages while a request is pending. The newest response wins. A failed request shows Retry.

[showcase-demo id="showcase/tables/pagination" title="Orders on demand" /]

```javascript
const orders = Domma.tables.create('#orders', {
    columns: ['id', 'status'], pageSize: 25,
    async dataSource({signal, ...query}) {
        const response = await fetch('/orders/query', {
            method: 'POST', signal, headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(query)
        });
        if (!response.ok) throw new Error('Orders unavailable');
        return response.json();
    }
});
await orders.ready;
```

The endpoint receives `page` (one-based), `pageSize`, `search`, `regex`, `sorts` and `filters`. Apply them on the server and return `{rows, total}` with the filtered count before paging. Respect the abort signal and use stable sorting. Selection, editing and totals cover the loaded page in this mode. Persist edits through your application before refreshing. `loadingSkeleton: true` also works for local tables awaiting `setData`.

## Row selection

Select jobs across pages. The header covers all filtered local rows. Actions receive matching checked rows and the table instance. A hidden selection stays selected until cleared. Without a unique key, use the actual row object for the current dataset. Ambiguous key operations are ignored.

[showcase-demo id="showcase/tables/row-selection" title="Manage vacancies" /]

```javascript
table.select([12, 8]);
table.updateRows(table.getSelected().map(row => ({id: row.id, values: {team: 'Sales'}})));
table.removeRows(table.getSelected());
table.undo();
```

## Data management

Both the table and column need `editable: true`. Double-click a value and try a negative quantity. Press Enter to save or Escape to cancel. `editMode: 'manual'` adds Save and Cancel. The default commits on blur. Editors support text, number, date, checkbox and select. A validator returns true for valid input or a message for invalid input.

[showcase-demo id="showcase/tables/data-management" title="Editable spreadsheet" /]

```javascript
table.updateRow(0, {name: 'Samantha'}); // Original index, even after sorting
table.updateRowById(8, {name: 'Aliya'}); // Numeric key
table.removeRowById(12);
table.addRows([{id: 20, name: 'Morgan', team: 'Sales'}]);
```

Numeric `updateRow` and `removeRow` arguments refer to original positions. String arguments are keys. Pass true as the third argument to `updateRow` for whole-row replacement. Dirty indicators mark added and changed rows. Use `markClean()` after saving to clear indicators and history. `undoLimit` defaults to 10 batches. Keep track of deletions in the application.

## Column visibility

Scroll through 10,000 assets, drag column headings, resize a column by its edge or use arrow keys on a resize handle. The first column is pinned. `columnToggle` lets you hide individual columns.

[showcase-demo id="showcase/tables/column-visibility-options" title="Virtual asset register" /]

Use `virtual: true` with a fixed `rowHeight` and viewport `height` for single-line local rows. This replaces pagination. Grouping, detail rows, mobile cards and remote data use normal rendering instead. `stickyHeader` also works without virtual scrolling. Choose compact, comfortable or spacious `density`.

`persistSettings` remembers layout, sorting and page size. `savedViews` adds named snapshots of those settings, search and column filters. Give each table its own `storageKey` or container ID. Settings stay in browser storage.

## Stripe styling configuration

Set `striped`, `evenRowColor`, `oddRowColor` and `hoverColor`. Use `groupBy` to bring related rows together. Column `aggregate` accepts sum, count, avg, min or max. Subtotals cover each group on the page. The footer covers the filtered local rows or the loaded remote page.

[showcase-demo id="showcase/tables/stripe-colour-options" title="Finance by team" /]

## Export methods

Enable `exportPanel`, `exportScopes` and `printable`. Select a row, filter it out and compare Selected with Filtered. Automatic export uses the full selection if present, otherwise the filtered dataset or loaded remote page. Printing includes filtered local rows or the loaded page.

[showcase-demo id="showcase/tables/export-methods" title="Export jobs" /]

```javascript
table.download('xlsx', 'people.xlsx', {scope:'all'});
const csv = table.toCSV({scope:'page'});
await table.copyToClipboard('json', {scope:'selected'});
```

Scopes are `auto`, `page`, `selected`, `filtered` and `all`. Visible columns are exported. XLSX always downloads a workbook. The older `excel` option keeps its HTML-based .xls output. Use `await orders.downloadScope('xlsx', 'filtered')` for remote results across pages. This fetches the complete result into memory. For very large exports use a server download.

## Events

```javascript
table.on('page', info => console.log(info.page, info.totalRows));
table.on('select', (rows, indices) => console.log(rows, indices));
table.on('edit', ({row, column, oldValue, newValue}) => console.log(row.id, column, oldValue, newValue));
table.off('page');
```

Each event has a single callback slot. The constructor also accepts `onSort`, `onFilter`, `onPageChange`, `onSelect`, `onEdit`, `onRender`, `onExport` and `onError`.

## Method reference

- **Data** - `getData()` returns the current page, `getFilteredData()` all local matches and `getOriginalData()` the current underlying records in source order. Use `setData`, `addRow`, `addRows`, `updateRow`, `updateRowById`, `updateRows`, `removeRow`, `removeRowById` and `removeRows` to change records.
- **Editing** - `editCell(pageIndex, key)`, `saveEdits`, `cancelEdits`, `getDirtyRows`, `undo`, `markClean`.
- **Paging** - `page`, `pageSize`, `firstPage`, `prevPage`, `nextPage`, `lastPage`, `pageInfo`, `getQuery`.
- **Selection** - `select`, `deselect`, `toggleSelect`, `selectAll`, `deselectAll`, `isSelected`, `getSelected` and `getSelectedIndices`. The last two return matching selections and original indices respectively.
- **Layout** - `getColumns`, `showColumn`, `hideColumn`, `toggleColumn`, `getVisibleColumns`, `getHiddenColumns`, `resizeColumn`, `moveColumn(key, position)`, `pinColumn(key, pinned)`.
- **Settings** - `saveView`, `getViews`, `loadView`, `deleteView`, `clearSettings`.
- **Output** - `toCSV`, `toJSON`, `toExcel`, `toXLSX`, `download`, `downloadScope`, `copyToClipboard`, `print`.
- **Lifecycle** - `setLoading`, `isLoading`, `refresh`, `render`, `destroy`. The `Domma.tables` factory exposes `create`, `get`, `destroy` and `destroyAll`.
