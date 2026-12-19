// src/tables.test.js
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import Domma from './index.js';

describe('Domma.tables - Tables Module', () => {
  let container;

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'table-container';
    document.body.appendChild(container);
  });

  afterEach(() => {
    // Clean up the container after each test
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
    container = null;
  });

  const sampleData = [
    {id: 1, name: 'Alice', age: 30},
    {id: 2, name: 'Bob', age: 25},
    {id: 3, name: 'Charlie', age: 35},
  ];
  const sampleColumns = [
    {key: 'id', title: 'ID'},
    {key: 'name', title: 'Name'},
    {key: 'age', title: 'Age'},
  ];

  it('create() should create a basic table instance', () => {
    const table = Domma.tables.create('#table-container', {
      data: sampleData,
      columns: sampleColumns,
    });
    expect(table).not.toBeNull();
    expect(typeof table.getData).toBe('function');
    expect(container.querySelector('table')).not.toBeNull();
  });

  it('getData() should return the current page of data', () => {
    const table = Domma.tables.create('#table-container', {
      data: sampleData,
      columns: sampleColumns,
    });
    const retrieved = table.getData();
    expect(retrieved.length).toBe(3); // Default page size is 10
    expect(retrieved[0].name).toBe('Alice');
  });

  it('addRow() should add data to the table', () => {
    const table = Domma.tables.create('#table-container', {
      data: [{id: 1, name: 'Alice'}],
      columns: sampleColumns,
    });
    table.addRow({id: 2, name: 'Bob'});
    // getData() only shows the current page, so check the internal filtered data
    expect(table.getFilteredData().length).toBe(2);
    expect(table.getFilteredData()[1].name).toBe('Bob');
  });

  it('search() should filter the data in the table', () => {
    const table = Domma.tables.create('#table-container', {
      data: sampleData,
      columns: sampleColumns,
    });
    table.search('Bob');
    const filtered = table.getFilteredData(); // Use getFilteredData for the full filtered list
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe('Bob');
  });

  it('setData([]) should clear all data from the table', () => {
    const table = Domma.tables.create('#table-container', {
      data: sampleData,
      columns: sampleColumns,
    });
    table.setData([]); // Use setData to clear
    expect(table.getData().length).toBe(0);
  });

  it('toJSON() should export table data as a JSON string', () => {
    const table = Domma.tables.create('#table-container', {
      data: [{id: 1, name: 'Alice'}],
      columns: [{key: 'id', title: 'ID'}, {key: 'name', title: 'Name'}],
    });
    const json = table.toJSON();
    expect(typeof json).toBe('string');
    const parsed = JSON.parse(json);
    expect(parsed.length).toBe(1);
    expect(parsed[0].name).toBe('Alice');
  });

  it('toCSV() should export table data as a CSV string', () => {
    const table = Domma.tables.create('#table-container', {
      data: [{id: 1, name: 'Alice'}],
      columns: [{key: 'id', title: 'ID'}, {key: 'name', title: 'Name'}],
    });
    const csv = table.toCSV();
    expect(typeof csv).toBe('string');
    expect(csv).toContain('"ID","Name"'); // Quoted headers
    expect(csv).toContain('"1","Alice"'); // Quoted values
  });

  it('toCSV() should stop a spreadsheet running a cell as a formula', () => {
    const table = Domma.tables.create('#table-container', {
      data: [{id: -5, name: '=HYPERLINK("http://x","y")'}, {id: 2, name: '@SUM(A1)'}, {id: 3, name: 'Al-Amin'}],
      columns: [{key: 'id', title: 'ID'}, {key: 'name', title: '+Name'}],
    });
    expect(table.toCSV().split('\n')).toEqual([
      `"ID","'+Name"`,
      `"-5","'=HYPERLINK(""http://x"",""y"")"`,
      `"2","'@SUM(A1)"`,
      `"3","Al-Amin"`
    ]);
  });

  it('pageInfo() should return correct pagination info', () => {
    const tableData = Array.from({length: 6}, (_, i) => ({id: i + 1}));
    const table = Domma.tables.create('#table-container', {
      data: tableData,
      columns: [{field: 'id', title: 'ID'}],
      pageSize: 2,
      pagination: true,
    });
    const info = table.pageInfo();
    expect(info.page).toBe(1);
    expect(info.pageSize).toBe(2);
    expect(info.totalPages).toBe(3);
  });
});
describe('Tables interactions', () => {
    let host, table;
    const rows = [{id:1, n:0}, {id:2, n:3}, {id:3, n:2}];
    function create(options = {}) {
        host = document.createElement('div');
        document.body.append(host);
        table = Domma.tables.create(host, {
            data:rows, columns:['id','n'], selectable:true, selectionMode:'multiple', pageSize:2, ...options
        });
        return table;
    }
    afterEach(() => {
        table?.destroy();
        host?.remove();
    });

    it('separates numeric keys from original indices and undoes batches', () => {
        create().updateRow(1,{n:5}).updateRowById(1,{n:9});
        expect(table.getData().map(r => r.n)).toEqual([9,5]);
        table.select([1,3]).removeRows(table.getSelected());
        expect(table.getData()).toEqual([{id:2,n:5}]);
        table.undo().updateRows([{id:1,values:{n:7}},{id:3,values:{n:8}}]);
        expect(table.getSelected().map(r => r.n)).toEqual([7,8]);
        table.undo();
        expect(table.getSelectedIndices()).toEqual([0,2]);
        table.removeRowById(1).removeRow(0);
        expect(table.getData()).toEqual([rows[2]]);
    });

    it('selects only the intended row even with missing or duplicate keys', () => {
        const data = [{id:1}, {id:1}, {}, {}];
        create({data,pageSize:4}).select(1);
        expect(table.getSelected()).toHaveLength(0);
        host.querySelectorAll('tbody input')[2].click();
        expect(table.getSelected()[0]).toBe(data[2]);
        table.select(data[0]);
        expect(table.getSelectedIndices()).toEqual([0,2]);
    });

    it('uses the entire local result for the header and keeps export scopes separate', () => {
        create().select([1,2]);
        expect(host.querySelector('thead input').indeterminate).toBe(true);
        table.selectAll();
        expect(host.querySelector('thead input').checked).toBe(true);
        table.deselectAll().select(1).filter('n',[2,3],'range');
        expect(table.getSelected()).toEqual([]);
        expect(JSON.parse(table.toJSON())).toEqual([rows[0]]);
        expect(JSON.parse(table.toJSON({scope:'filtered'}))).toEqual(rows.slice(1));
        expect(JSON.parse(table.toJSON({scope:'all'}))).toEqual(rows);
        table.deselectAll();
        expect(JSON.parse(table.toJSON({scope:'selected'}))).toEqual([]);
        expect(table.toXLSX().type).toContain('spreadsheetml');
    });

    it('edits zero on a sorted page, validates, cancels and undoes', () => {
        create({editable:true, editMode:'manual', defaultSort:{column:'n',direction:'desc'},
            columns:['id',{key:'n',editable:true,editor:'number',validate:n => n>=0}]});
        expect(table.getData()[0].id).toBe(2);
        table.page(2).editCell(0,'n');
        const input = host.querySelector('input[type=number]');
        expect(input.value).toBe('0');
        input.value = '-1';
        table.saveEdits();
        expect(input.getAttribute('aria-invalid')).toBe('true');
        input.value = '7';
        table.saveEdits();
        expect(table.getDirtyRows()).toEqual([{id:1,n:7}]);
        table.undo().editCell(0,'n').cancelEdits();
        expect(table.getOriginalData()).toEqual(rows);
    });

    it('fires page events, clamps after deletion and shows an empty range', () => {
        let page;
        create().on('page', info => {page=info.page;}).page(2);
        expect(page).toBe(2);
        table.off('page').removeRowById(3);
        expect(table.pageInfo().page).toBe(1);
        table.setData([]);
        expect(host.textContent).toContain('Showing 0-0 of 0');
    });

    it('keeps focus and case when switching search modes and cancels pending work', async () => {
        create({regexSearch:true, data:[{id:1,n:'A1'},{id:2,n:'Aa'}]});
        host.querySelector('.domma-table-search-input').focus();
        table.search('A\\D').setSearchMode(true);
        expect(table.getData()).toHaveLength(1);
        expect(document.activeElement.value).toBe('A\\D');
        document.activeElement.dispatchEvent(new Event('input'));
        table.destroy();
        await new Promise(resolve => setTimeout(resolve,350));
        expect(host.childElementCount).toBe(0);
    });

    it('ignores stale requests, exposes remote counts and retries failed pages', async () => {
        const requests=[];
        create({data:[], dataSource:q=>new Promise((resolve,reject)=>requests.push({q,resolve,reject}))});
        table.search('new');
        expect(requests[0].q.signal.aborted).toBe(true);
        requests[1].resolve({rows:[rows[1]],total:5});
        await table.ready;
        requests[0].resolve({rows:[],total:0});
        await Promise.resolve();
        expect(table.pageInfo().totalRows).toBe(5);
        expect(table.getData()).toEqual([rows[1]]);
        table.nextPage();
        requests[2].reject(new Error('offline'));
        await table.ready;
        host.querySelector('.dm-table-message button').click();
        requests[3].resolve({rows:[],total:0});
        await Promise.resolve();
        requests[4].resolve({rows:[],total:0});
        await table.ready;
        expect(table.pageInfo().page).toBe(1);
    });

    it('persists named layouts and restores filters', () => {
        create({storageKey:'table-tests'}).moveColumn('n',0).pinColumn('n').resizeColumn('n',180)
            .filter('n',[0,2],'in').saveView('Numbers').clearFilters().loadView('Numbers');
        expect(table.getColumns()[0]).toMatchObject({key:'n',width:180,pinned:true});
        expect(table.getFilteredData()).toHaveLength(2);
        table.deleteView('Numbers');
        expect(table.getViews()).toEqual([]);
    });

    it('bounds virtual DOM size and supports keyboard selection', () => {
        create({virtual:true,data:Array.from({length:10000},(_,id)=>({id}))});
        expect(host.querySelectorAll('[data-row]').length).toBeLessThan(30);
        const first=host.querySelector('[data-cell]');
        first.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'}));
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:' '}));
        expect(table.getSelectedIndices()).toEqual([1]);
    });
    it('reports the actual clipboard row count and rejects failed copies', async () => {
        const copied = vi.spyOn(Domma.utils,'copyToClipboard').mockResolvedValueOnce(true).mockResolvedValueOnce(false);
        try {
            const onExport = vi.fn();
            create().select(2).on('export', onExport);
            await table.copyToClipboard('csv');
            expect(onExport).toHaveBeenCalledWith({format:'clipboard',rowCount:1});
            await expect(table.copyToClipboard()).rejects.toThrow('Clipboard unavailable');
            expect(onExport).toHaveBeenCalledTimes(1);
        } finally { copied.mockRestore(); }
    });

    it('exports remote pages with an independent query and rejects partial results', async () => {
        const calls = [];
        create({dataSource: async query => {
            calls.push(query);
            return {rows:query.page === 1 ? rows.slice(0,2) : [],total:3};
        }});
        await table.ready;
        table.search('x');
        await table.ready;
        await expect(table.downloadScope('xlsx','all')).rejects.toThrow('Incomplete remote export');
        expect(calls.slice(-2).map(q => [q.page,q.search])).toEqual([[1,''],[2,'']]);
        expect(table.getQuery().search).toBe('x');
    });

    it('keeps dates, booleans and numeric ranges typed and groups subtotals', () => {
        create({data:[
            {day:'2026-03-01', paid:true,n:3}, {day:'2026-03-03', paid:true,n:2},
            {day:'2026-04-02',paid:false,n:0}
        ], columns:[{key:'day',editor:'date'},'paid',{key:'n',aggregate:'sum'}],groupBy:'paid'});
        table.filter('paid',[true],'in').filter('day',['','2026-03-31'],'range');
        expect(host.querySelector('tfoot').textContent).toContain('5');
        expect(host.querySelector('tbody .dm-table-summary').textContent).toContain('5');
        table.filter('n',[3,''],'range');
        expect(table.getFilteredData()).toHaveLength(1);
    });
});
