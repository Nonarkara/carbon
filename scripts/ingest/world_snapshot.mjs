// Refresh the dated fallback shown when a world feed cannot be reached.
// Usage: node scripts/ingest/world_snapshot.mjs
// Every feed must answer now: a snapshot never mixes a fresh value with an old fallback.
import {writeFile} from 'node:fs/promises';
import {SOURCES, collectWorld} from '../../server/world-data.js';

const {feeds} = await collectWorld();
const failed = feeds.filter(f => f.tier !== 'fetched');
if (failed.length) throw new Error(`Snapshot kept: ${failed.map(f => `${f.id} (${f.error})`).join(', ')}`);
const snapshot = {feeds: Object.fromEntries(feeds.map(f => [f.id, {...f, ttl: SOURCES[f.id].ttl, tier: 'reference'}]))};
await writeFile(new URL('../../public/data/world-snapshot.json', import.meta.url), JSON.stringify(snapshot, null, 2) + '\n');
for (const f of feeds) console.log(f.id, f.value, f.unit, f.observedAt);
