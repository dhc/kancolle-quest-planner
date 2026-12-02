export const mapPrefix = "kancolle-quest-planner:map:";
export interface MapRecord { id: string; map: string; period: string; count: number; done: boolean }
export function validMapRecord(r: MapRecord) {
  return r && typeof r.id === "string" && typeof r.map === "string" && typeof r.period === "string"
    && Number.isSafeInteger(r.count) && r.count >= 0 && typeof r.done === "boolean" && (!r.done || r.count > 0);
}
export function readMap(id: string, map: string, period: string): MapRecord {
  const raw = localStorage.getItem(mapPrefix + id + ":" + map);
  if (raw) {
    const r = JSON.parse(raw);
    if (validMapRecord(r) && r.period === period && r.id === id && r.map === map) return r;
  }
  return { id, map, period, count: 0, done: false };
}
export function saveMap(r: MapRecord) {
  const key = mapPrefix + r.id + ":" + r.map;
  if (r.count) localStorage.setItem(key, JSON.stringify(r));
  else localStorage.removeItem(key);
}
