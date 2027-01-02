/** Read-only check: the site's published figures against the shipped CMS and served marketplace catalogue. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const [cmsRoot, cataloguePath] = process.argv.slice(2);
if (!cmsRoot || !cataloguePath) {
    console.error('Usage: node site/plugins/dommajs-site/check-facts.mjs <cms-site-dir> <catalogue.json>');
    process.exit(1);
}
const facts = JSON.parse(fs.readFileSync(new URL('./public/site-facts.json', import.meta.url), 'utf8'));
const markdown = fs.readFileSync(path.join(cmsRoot, 'server/services/markdown.js'), 'utf8');
const block = markdown.match(/export const BUILTIN_SHORTCODES = new Set\(\[([\s\S]*?)\]\)/)?.[1];
assert(block, 'CMS built-in shortcode registry could not be read');
const tags = [...new Set([...block.replace(/\/\/[^\n]*/g, '').matchAll(/'([^']+)'/g)].map(m => m[1]))].sort();
const css = fs.readFileSync(path.join(cmsRoot, 'node_modules/domma-js/public/dist/themes/domma-themes.css'), 'utf8');
const themes = [...new Set([...css.matchAll(/\.dm-theme-([a-z0-9-]+)\s*\{/g)].map(m => m[1]))].sort();
const catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf8'));
const plugins = [...new Map(catalogue.plugins.map(p => [p.slug, p])).values()];
const free = plugins.filter(p => p.tier === 'free').length;
const paid = plugins.filter(p => p.tier === 'paid').length;
assert.deepEqual(tags, facts.shortcodeTags, 'Shortcode tag snapshot needs updating');
assert.deepEqual(themes, facts.themeIds, 'Theme picker snapshot needs updating');
assert.equal(tags.length, facts.builtInShortcodeTags);
assert.equal(themes.length, facts.previewThemes);
assert.equal(plugins.length, facts.cataloguePlugins);
assert.equal(free, facts.freePlugins);
assert.equal(paid, facts.paidPlugins);
assert.equal(free + paid, plugins.length, 'Every published plugin needs a counted tier');
const modules = JSON.parse(fs.readFileSync(path.join(cmsRoot, 'content/collections/modules/data.json'), 'utf8'));
assert.equal(modules.filter(r => r.data?.name && r.data?.url).length, facts.frameworkModules);
console.log(`Verified: ${tags.length} shortcode tags, ${themes.length} previewable themes, ${plugins.length} plugins (${free} free, ${paid} paid), ${facts.frameworkModules} showcase modules.`);
