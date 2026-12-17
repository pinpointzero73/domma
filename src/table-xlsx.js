/** A single-sheet OOXML workbook. ZIP store mode needs no compression runtime. */
const encoder = new TextEncoder();
const crcTable = Uint32Array.from({length: 256}, (_, n) => {
    for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
});

function archive(files) {
    const chunks = [], directory = [];
    let offset = 0, size = 0;
    for (const [path, content] of Object.entries(files)) {
        const name = encoder.encode(path), bytes = encoder.encode(content);
        let crc = -1;
        for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
        const local = new DataView(new ArrayBuffer(30));
        local.setUint32(0, 0x04034b50, true);
        local.setUint16(4, 20, true);
        local.setUint16(12, 33, true);
        local.setUint32(14, ~crc, true);
        local.setUint32(18, bytes.length, true);
        local.setUint32(22, bytes.length, true);
        local.setUint16(26, name.length, true);
        const entry = new DataView(new ArrayBuffer(46));
        entry.setUint32(0, 0x02014b50, true);
        entry.setUint16(4, 20, true);
        new Uint8Array(entry.buffer, 6, 26).set(new Uint8Array(local.buffer, 4));
        entry.setUint32(42, offset, true);
        chunks.push(local, name, bytes);
        directory.push(entry, name);
        offset += 30 + name.length + bytes.length;
        size += 46 + name.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    for (const i of [8, 10]) end.setUint16(i, directory.length / 2, true);
    end.setUint32(12, size, true);
    end.setUint32(16, offset, true);
    return new Blob([...chunks, ...directory, end], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

function cell(value, address) {
    const start = '<c r="' + address + '"';
    if (Number.isFinite(value)) return start + '><v>' + value + '</v></c>';
    if (typeof value === 'boolean') return start + ' t="b"><v>' + Number(value) + '</v></c>';
    // Inline strings keep leading zeros and formula-like text literal.
    const text = String(value ?? '').replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
        .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return start + ' t="inlineStr"><is><t xml:space="preserve">' + text + '</t></is></c>';
}

export function workbook(columns, rows) {
    if (rows.length >= 1048576 || columns.length > 16384) throw new RangeError('Worksheet exceeds XLSX limits');
    const ns = 'http://schemas.openxmlformats.org';
    const rel = ns + '/officeDocument/2006/relationships';
    const sheet = ns + '/spreadsheetml/2006/main';
    const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    const link = (kind, target) => `<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${kind}" Target="${target}"/></Relationships>`;
    const letters = columns.map((_, i) => {
        let name = '';
        for (let n = i + 1; n; n = Math.floor((n - 1) / 26)) {
            name = String.fromCharCode(65 + (n - 1) % 26) + name;
        }
        return name;
    });
    function line(number, row) {
        const cells = columns.map((col, i) => cell(row ? row[col.key] : col.title, letters[i] + number));
        return '<row r="' + number + '">' + cells.join('') + '</row>';
    }
    const lines = [line(1)];
    rows.forEach((row, i) => lines.push(line(i + 2, row)));
    return archive({
        '[Content_Types].xml': `<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}worksheet+xml"/></Types>`,
        '_rels/.rels': link('officeDocument', 'xl/workbook.xml'),
        'xl/workbook.xml': `<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>`,
        'xl/_rels/workbook.xml.rels': link('worksheet', 'worksheets/sheet1.xml'),
        'xl/worksheets/sheet1.xml': `<worksheet xmlns="${sheet}"><sheetData>${lines.join('')}</sheetData></worksheet>`
    });
}
