import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Consume DOM table snapshots collected from the rendered Wiki, never comment threads.
// Usage: node scripts/sync-wiki-snapshot.mjs <active.json> <confirmed-archive.json> <YYYY-MM-DD>
const [activePath, archivedPath, checkedAt] = process.argv.slice(2);
if (!activePath || !archivedPath || !/^\d{4}-\d{2}-\d{2}$/.test(checkedAt ?? '')) {
  throw new Error('Expected active snapshot, confirmed archive snapshot, and verification date.');
}
const read = path => JSON.parse(readFileSync(resolve(path), 'utf8').replace(/^\uFEFF/, ''));
const active = read(activePath), archive = read(archivedPath);
const previous = read('src/quests.json');
const mapMaster = read('src/map_master.json');
const knownMaps = new Set(mapMaster.map(m => m.map_id));
const regions = { '鎮守府海域': 1, '南西諸島海域': 2, '北方海域': 3, '西方海域': 4, '南方海域': 5, '中部海域': 6, '南西海域': 7 };
const cycleByCode = { d: 'daily', w: 'weekly', m: 'monthly', q: 'quarterly', y: 'yearly' };
const sorted = values => [...new Set(values)].sort((a,b) => a.localeCompare(b, 'en', {numeric:true}));
function mapsFor(row) {
  // An explicit target list takes precedence over other map mentions in warnings.
  const bullets = [...row.body.matchAll(/^\s*・\s*[（(]([1-7]-[1-6])(?:[-/）)]|\b)/gm)].map(m => m[1]);
  if (bullets.length) return sorted(bullets);
  const links = row.links.flatMap(link => {
    const path = decodeURIComponent(link.href).match(/\/([^/]+)#area(\d+)(?:$|\D)/);
    return path && regions[path[1]] ? [`${regions[path[1]]}-${path[2]}`] : [];
  });
  if (links.length) return sorted(links);
  // Only unambiguous numeric map references; negative/reference-only cases are reviewed below.
  const ids = [...row.body.matchAll(/(?<![\d-])([1-7]-[1-6])(?!\d)/g)].map(m=>m[1]);
  return sorted(ids);
}
function cycleFor(row) {
  const code = row.id.match(/^B([dwmqy])\d+$/)?.[1];
  if (code) return cycleByCode[code];
  if (/^B\d+$/.test(row.id)) return 'normal';
  if (/デイリー/.test(row.notes)) return 'daily';
  if (/ウィークリー/.test(row.notes)) return 'weekly';
  if (/マンスリー/.test(row.notes)) return 'monthly';
  if (/クォータリー/.test(row.notes)) return 'quarterly';
  if (/イヤーリー/.test(row.notes)) return 'yearly';
  if (/単発/.test(row.notes)) return 'normal';
  return 'unknown';
}
function convert(row, ended = false) {
  if (!row.id || !row.title || !row.body) throw new Error('Incomplete wiki row');
  const maps = mapsFor(row);
  if (maps.some(id => !knownMaps.has(id))) throw new Error(`Unknown map: ${row.id}: ${maps}`);
  const cycle = cycleFor(row);
  const result = {
    id: row.id, normalized_id: row.id, title: row.title,
    text_plain: row.body.trim().replace(/\*\d+/g, ''), maps, cycle,
    is_limited: /^\d/.test(row.id),
    source_url: `https://wikiwiki.jp/kancolle/任務${ended ? '/過去の期間限定任務' : ''}#id-${row.id}`,
    checked_at: checkedAt,
  };
  if (ended) {
    const dates = [...row.date.matchAll(/(20\d{2})\s+(\d{1,2})\/(\d{1,2})/g)];
    if (dates.length !== 2) throw new Error(`Archive needs confirmed end date: ${row.id}`);
    const [,year,month,day] = dates[1];
    result.ended_at = `${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}`;
    if (result.ended_at > checkedAt) throw new Error(`Not yet expired: ${row.id}`);
    result.hidden = true;
  }
  return result;
}
if (active.length < 270) throw new Error('Unexpectedly incomplete active quest snapshot');
const rows = [...active.map(row => convert(row)), ...archive.map(row => convert(row,true))];
if (new Set(rows.map(q => q.id)).size !== rows.length) throw new Error('Duplicate quest IDs');
const missing = previous.filter(q => !rows.some(row => row.id === q.id));
if (missing.length) throw new Error(`Unaccounted existing quests: ${missing.map(q=>q.id)}`);
// Reviewed exceptions: a reference to the other task/map is not an objective.
const reviewedMaps = { '2605B1': ['1-2','1-3','1-4','1-5'], B17: ['2-3'], Bw1: [], Bd7: ['2-1','2-2','2-3','2-4','2-5'] };
for (const [id, maps] of Object.entries(reviewedMaps)) rows.find(q => q.id === id).maps = maps;
const resets = {};
for (const row of [...active,...archive]) {
  const month = row.notes.match(/イヤーリー\s*[（(](\d{1,2})月/);
  if (month) resets[row.id] = Number(month[1]);
}
const report = {
  checked_at: checkedAt, active_count: active.length, archived_count: archive.length,
  added: rows.filter(q=>!previous.some(p=>p.id===q.id)).map(q=>q.id),
  archived: rows.filter(q=>q.hidden).map(q=>({id:q.id,ended_at:q.ended_at})),
  sources: ['https://wikiwiki.jp/kancolle/任務','https://wikiwiki.jp/kancolle/任務/出撃任務','https://wikiwiki.jp/kancolle/任務/出撃定期','https://wikiwiki.jp/kancolle/任務/新着任務','https://wikiwiki.jp/kancolle/任務/過去の期間限定任務','https://wikiwiki.jp/kancolle/南方海域#area6'],
};
writeFileSync('src/quests.json', JSON.stringify(rows,null,2)+'\n');
writeFileSync('src/yearly_reset_months.json', JSON.stringify(resets,null,2)+'\n');
writeFileSync('src/master-update.json', JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
