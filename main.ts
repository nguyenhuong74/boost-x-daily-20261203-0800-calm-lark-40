// Boost-x daily entry: validates the POSTS.json list and writes it to /output.
// The entry itself is the four X quote posts listed in POSTS.json; nothing this
// program writes is scored. Node 22, standard library only.
//
// Run locally with:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// A post address is https://x.com/<handle>/status/<digits> (the house also reads
// twitter.com and /i/web/status/<id> forms, but this entry hands in plain x.com).
const POST_URL = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[A-Za-z0-9_]+\/status\/\d+$/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

const sourcePath = join(BOT_DIR, 'POSTS.json');
let raw: string;
try {
  raw = readFileSync(sourcePath, 'utf8');
} catch (err) {
  fail(`could not read ${sourcePath}: ${(err as Error).message}`);
}

let posts: unknown;
try {
  posts = JSON.parse(raw!).posts;
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (!Array.isArray(posts)) fail('POSTS.json must hold {"posts": [...]}');
if (posts.length < 1 || posts.length > 4) fail(`expected 1 to 4 posts, found ${posts.length}`);

const seen = new Set<string>();
const handles = new Set<string>();
for (const post of posts) {
  if (typeof post !== 'string' || !POST_URL.test(post)) fail(`not a valid X post URL: ${String(post)}`);
  if (seen.has(post)) fail(`duplicate post URL: ${post}`);
  seen.add(post);
  // The gate requires every post to come from one X account: pull the handle
  // out of the address and fail when the list mixes accounts.
  const handle = post.replace(/^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\//, '').split('/')[0];
  handles.add(handle);
}
if (handles.size !== 1) fail(`posts must all come from one X account, found ${handles.size}: ${[...handles].join(', ')}`);

mkdirSync(OUTPUT_DIR, { recursive: true });
const outPath = join(OUTPUT_DIR, 'POSTS.json');
writeFileSync(outPath, JSON.stringify({ posts }, null, 2) + '\n', 'utf8');
console.log(`main.ts: wrote ${posts.length} post(s) from @${[...handles][0]} to ${outPath}`);
