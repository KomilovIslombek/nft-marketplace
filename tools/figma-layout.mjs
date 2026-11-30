#!/usr/bin/env node
// =====================================================
// TOOLS/FIGMA-LAYOUT.MJS
// Prints a Figma frame's layer tree with exact geometry, so a page can be
// measured against the mockup instead of eyeballed from a PNG.
//
//   node tools/figma-layout.mjs <nodeId> [depth=4]
//   node tools/figma-layout.mjs 1649:23854 3      # Homepage (tablet)
//
// Node ids: design/figma/README.md. One line per layer:
//   TYPE "name" x<left> y<top> <w>x<h> [auto-layout gap / padding] r<radius>
//   and for text: "content" family weight size/lineHeight
// x / y are relative to the frame's top-left, like a full-page screenshot.
//
// Uses the Figma REST API (GET /v1/files/:key/nodes), not the MCP, so it
// doesn't touch the MCP's monthly quota. The response is cached in
// design/figma/nodes-<id>.json (gitignored), so repeat runs are offline.
// Token: FIGMA_TOKEN or design/.figma-token, as for figma-export.mjs.
// =====================================================

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const FILE_KEY = 'rZrfOdLveTRirGv5bMojpp';
const [id, depthArg = '4'] = process.argv.slice(2);
if (!id) {
  console.error('usage: node tools/figma-layout.mjs <nodeId> [depth]');
  process.exit(1);
}
const maxDepth = Number(depthArg);
const cache = `design/figma/nodes-${id.replace(':', '-')}.json`;

let data;
if (existsSync(cache)) {
  data = JSON.parse(readFileSync(cache, 'utf8'));
} else {
  const token = (process.env.FIGMA_TOKEN || readFileSync('design/.figma-token', 'utf8')).trim();
  const res = await fetch(`https://api.figma.com/v1/files/${FILE_KEY}/nodes?ids=${encodeURIComponent(id)}`, {
    headers: { 'X-Figma-Token': token },
  });
  if (!res.ok) throw new Error(`Figma API ${res.status}: ${await res.text()}`);
  data = await res.json();
  writeFileSync(cache, JSON.stringify(data));
}

const root = data.nodes[id].document;
const ox = root.absoluteBoundingBox.x;
const oy = root.absoluteBoundingBox.y;

function walk(node, depth) {
  if (node.visible === false) return;
  const b = node.absoluteBoundingBox || {};
  let line = `${'  '.repeat(depth)}${node.type} "${node.name}" x${Math.round(b.x - ox)} y${Math.round(b.y - oy)} ${Math.round(b.width)}x${Math.round(b.height)}`;
  if (node.layoutMode) {
    line += ` [${node.layoutMode} gap${node.itemSpacing || 0} p${node.paddingTop || 0}/${node.paddingRight || 0}/${node.paddingBottom || 0}/${node.paddingLeft || 0}]`;
  }
  if (node.cornerRadius) line += ` r${node.cornerRadius}`;
  if (node.type === 'TEXT') {
    const s = node.style;
    line += ` "${node.characters.slice(0, 40).replace(/\n/g, ' ')}" ${s.fontFamily} ${s.fontWeight} ${s.fontSize}/${Math.round(s.lineHeightPx)}`;
  }
  if (node.type === 'VECTOR') return; // icon strokes: noise
  console.log(line);
  if (depth < maxDepth && node.children && node.type !== 'TEXT') {
    node.children.forEach((child) => walk(child, depth + 1));
  }
}

walk(root, 0);
