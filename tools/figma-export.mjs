#!/usr/bin/env node
// =====================================================
// TOOLS/FIGMA-EXPORT.MJS
// One-off export of a Figma file into the repo, so design comparisons
// never depend on Figma (or on the Figma MCP's monthly quota) again.
//
//   node tools/figma-export.mjs <fileKey> [outDir=design] [--skip-images]
//
// PNGs that already exist are not downloaded again, so a run that was
// interrupted (e.g. by a long 429 rate-limit wait) can simply be re-run.
//
// Uses the official Figma REST API (free on every plan):
//   1. GET /v1/files/:key?depth=2        -> pages and their top-level frames
//   2. GET /v1/images/:key?ids=...        -> a PNG render URL per frame
//   3. GET /v1/files/:key/nodes?ids=...   -> the published colour / text styles
//
// Writes:
//   design/figma/<Page> - <Frame>.png     one PNG per top-level frame (1x)
//   design/figma/README.md                frame list: name, size, node id
//   design/tokens.md                      colours + text styles
//
// Auth: a Figma personal access token (Figma -> Settings -> Security ->
// Personal access tokens, scope "File content: read-only"). Put it in the
// FIGMA_TOKEN environment variable or in design/.figma-token (gitignored).
// The token is only ever sent to api.figma.com.
// =====================================================

import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const skipImages = args.includes('--skip-images'); // tokens + README only
const [fileKey, outDir = 'design'] = args.filter((a) => !a.startsWith('--'));
if (!fileKey) {
  console.error('usage: node tools/figma-export.mjs <fileKey> [outDir]');
  process.exit(1);
}

const tokenFile = join(outDir, '.figma-token');
const token = (process.env.FIGMA_TOKEN || (existsSync(tokenFile) ? readFileSync(tokenFile, 'utf8') : '')).trim();
if (!token) {
  console.error(`No token: set FIGMA_TOKEN or create ${tokenFile}`);
  process.exit(1);
}

const API = 'https://api.figma.com/v1';
async function api(path) {
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const res = await fetch(`${API}${path}`, { headers: { 'X-Figma-Token': token } });
    if (res.status === 429) {
      const wait = Number(res.headers.get('retry-after') || 10) * 1000;
      // Don't hang for an hour on a long retry-after: stop and say so.
      if (wait > 120000) throw new Error(`rate limited for ${Math.round(wait / 60000)} min; re-run later (existing PNGs are kept)`);
      console.log(`rate limited, waiting ${wait / 1000}s`);
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`);
    return res.json();
  }
  throw new Error(`${path}: still rate limited after retries`);
}

const safe = (s) => s.replace(/[\\/:*?"<>|]+/g, '-').trim();

const figmaDir = join(outDir, 'figma');
mkdirSync(figmaDir, { recursive: true });

// 1. Structure
const file = await api(`/files/${fileKey}?depth=2`);
const frames = [];
for (const page of file.document.children) {
  for (const node of page.children || []) {
    if (!['FRAME', 'COMPONENT', 'COMPONENT_SET', 'SECTION'].includes(node.type)) continue;
    const box = node.absoluteBoundingBox || {};
    frames.push({ page: page.name, id: node.id, name: node.name, w: Math.round(box.width || 0), h: Math.round(box.height || 0) });
  }
}
console.log(`${file.name}: ${frames.length} frames`);

// 2. Renders, in batches (the images endpoint takes many ids at once)
for (const f of frames) {
  const name = `${safe(f.page)} - ${safe(f.name)}.png`;
  if (existsSync(join(figmaDir, name))) f.file = name;
}
const todo = skipImages ? [] : frames.filter((f) => !f.file);
for (let i = 0; i < todo.length; i += 10) {
  const batch = todo.slice(i, i + 10);
  const ids = batch.map((f) => f.id).join(',');
  const { images } = await api(`/images/${fileKey}?ids=${encodeURIComponent(ids)}&format=png&scale=1`);
  for (const f of batch) {
    const url = images[f.id];
    if (!url) { console.log(`  no render for ${f.name}`); continue; }
    const png = Buffer.from(await (await fetch(url)).arrayBuffer());
    f.file = `${safe(f.page)} - ${safe(f.name)}.png`;
    writeFileSync(join(figmaDir, f.file), png);
    console.log(`  saved ${f.file} (${f.w}x${f.h})`);
  }
}

writeFileSync(join(figmaDir, 'README.md'), [
  `# Figma export: ${file.name}`,
  '',
  `Exported ${new Date().toISOString().slice(0, 10)} with \`tools/figma-export.mjs\` from file \`${fileKey}\`.`,
  'Compare against these PNGs instead of calling Figma again.',
  '',
  '| Page | Frame | Size | Node id | File |',
  '|---|---|---|---|---|',
  ...frames.map((f) => `| ${f.page} | ${f.name} | ${f.w}×${f.h} | \`${f.id}\` | ${f.file ? `[png](${encodeURI(f.file)})` : '—'} |`),
  '',
].join('\n'));

// 3. Tokens from published styles
const styleIds = Object.keys(file.styles || {});
const lines = [`# Design tokens: ${file.name}`, '', `Read from the file's styles with \`tools/figma-export.mjs\`.`, ''];
if (styleIds.length) {
  const nodes = await api(`/files/${fileKey}/nodes?ids=${encodeURIComponent(styleIds.join(','))}`);
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  const colours = [];
  const texts = [];
  for (const id of styleIds) {
    const meta = file.styles[id];
    const doc = nodes.nodes[id]?.document;
    if (!doc) continue;
    if (meta.styleType === 'FILL') {
      const fill = (doc.fills || []).find((f) => f.type === 'SOLID');
      if (fill) colours.push(`| ${meta.name} | \`${hex(fill.color)}\`${fill.opacity !== undefined && fill.opacity < 1 ? ` @ ${Math.round(fill.opacity * 100)}%` : ''} |`);
    } else if (meta.styleType === 'TEXT' && doc.style) {
      const s = doc.style;
      const lh = s.lineHeightPercentFontSize ? `${Math.round(s.lineHeightPercentFontSize)}%` : `${Math.round(s.lineHeightPx)}px`;
      texts.push(`| ${meta.name} | ${s.fontFamily} | ${s.fontWeight} | ${s.fontSize}px | ${lh} |`);
    }
  }
  lines.push('## Colours', '', '| Style | Value |', '|---|---|', ...colours.sort(), '');
  lines.push('## Text styles', '', '| Style | Family | Weight | Size | Line height |', '|---|---|---|---|---|', ...texts.sort(), '');
} else {
  lines.push('_This file has no published styles; read values from the frames instead._', '');
}
writeFileSync(join(outDir, 'tokens.md'), lines.join('\n'));
console.log(`wrote ${join(outDir, 'tokens.md')} and ${join(figmaDir, 'README.md')}`);
