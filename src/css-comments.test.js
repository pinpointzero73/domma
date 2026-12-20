import {describe, expect, it} from 'vitest';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const DIR = join(process.cwd(), 'src/css');

// A comment that lost its opening line turns the text into part of the next selector,
// and the browser then drops that whole rule without a word (the carousel's base rule, once).
describe('stylesheet comments', () => {
    for (const file of readdirSync(DIR).filter(f => f.endsWith('.css'))) {
        it(`${file} has no comment closed without being opened`, () => {
            const css = readFileSync(join(DIR, file), 'utf8');
            expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('*/');
        });
    }
});
