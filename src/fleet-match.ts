import { fleetRules, members, shipTypes, subtypes } from "./fleet-rules.ts";
import type { FleetRule } from "./fleet-rules.ts";

const words = (value?: string) => value ? value.split(" ") : [];
const domains = new Map<string, bigint>();
let universe = 0n;
let repeatable = 0n;
function representative(tags: string[], generic = false) {
  const bit = universe + 1n;
  universe |= bit;
  if (generic) repeatable |= bit;
  for (const tag of tags) domains.set(tag, (domains.get(tag) ?? 0n) | bit);
}
for (const type of words(shipTypes)) {
  representative([type], true);
  // Allow an unspecified US ship of each type as a conservative upper bound.
  representative([type, "米艦"], true);
}
for (const [sub, parent] of Object.entries(subtypes)) representative([sub, parent], true);
const names = new Map<string, string[]>();
for (const [group, ships] of Object.entries(members)) {
  for (const ship of words(ships)) {
    const tags = names.get(ship) ?? [ship];
    tags.push(group);
    if (subtypes[group]) tags.push(subtypes[group]);
    names.set(ship, tags);
  }
}
for (const ship of ["Fletcher", "Samuel", "Saratoga", "GambierBay"]) names.get(ship)!.push("米艦");
for (const tags of names.values()) representative(tags);
domains.set("潮", domains.get("潮")! | domains.get("潮改系")!);
function mask(group: string) {
  return group.split("/").reduce((bits, tag) => {
    const value = domains.get(tag);
    if (value === undefined) throw new Error("Unknown fleet tag: " + tag);
    return bits | value;
  }, 0n);
}

interface Pattern {
  rule: FleetRule;
  seats: { domain: bigint; start: number; stop: number }[];
  allowed: bigint;
}
function compile(rule: FleetRule): Pattern {
  const seats: Pattern["seats"] = [];
  function add(group: string, start: number, stop: number) {
    seats.push({ domain: mask(group), start, stop });
  }
  if (rule.flag) add(rule.flag, 0, 1);
  if (rule.second) add(rule.second, 1, 2);
  for (const group of words(rule.escorts)) add(group, 1, 6);
  for (const group of words(rule.ships)) add(group, 0, 6);
  const allowed = (rule.only ? mask(rule.only) : universe) & ~(rule.exclude ? mask(rule.exclude) : 0n);
  return { rule, allowed, seats };
}
const patterns = new Map(Object.entries(fleetRules).map(([id, options]) => [id, options!.map(compile)]));

function capacityReason(tasks: Pattern[][]) {
  for (const type of words(shipTypes)) {
    const group = mask(type);
    let required = 0;
    let capacity = 6;
    for (const options of tasks) {
      const minimum = options.map(p => p.seats.filter(s => !(s.domain & ~group)).length);
      const maximum = options.map(p => (p.allowed & group)
        ? (p.rule.max ?? 6) - p.seats.filter(s => !(s.domain & group)).length : 0);
      required = Math.max(required, Math.min(...minimum));
      capacity = Math.min(capacity, Math.max(...maximum));
    }
    if (required > capacity) return `${type}が${required}隻以上必要ですが、他の条件では${capacity}隻までです。`;
  }
  return "選んだ任務の配置・必要艦・艦隊枠を同時に満たせません。";
}

// Each occupied slot must have a possible ship. For named-only slots, find a
// distinct representative; generic candidates stand for multiple eligible ships.
function distinctShips(slots: bigint[], index = 0, used = 0n): boolean {
  if (index === slots.length) return true;
  const available = slots[index] & ~used;
  if (available & repeatable) return distinctShips(slots, index + 1, used);
  for (let bits = available; bits; bits &= bits - 1n) {
    if (distinctShips(slots, index + 1, used | (bits & -bits))) return true;
  }
  return false;
}

export function reviewFingerprint(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16);
}

export function compareFleets(ids: string[], reviewed?: ReadonlySet<string>) {
  let incomplete = false;
  const tasks: Pattern[][] = [];
  for (const id of new Set(ids)) {
    const options = !reviewed || reviewed.has(id) ? patterns.get(id) : undefined;
    if (!options || options.some(p => p.rule.partial)) incomplete = true;
    if (options && options.some(p => Object.keys(p.rule).length)) tasks.push(options);
  }
  tasks.sort((a, b) => b[0].seats.length - a[0].seats.length);
  const allFlags = tasks.map(options => options.reduce((bits, p) => bits | (p.rule.flag ? mask(p.rule.flag) : universe), 0n));
  if (!allFlags.reduce((bits, flag) => bits & flag, universe)) return { state: "conflict", reason: "旗艦の条件を同時に満たす艦がありません。" };
  let budget = 16000;
  const exhausted = new Set<string>();
  function solve(index: number, slots: bigint[], fleet: number): boolean {
    if (--budget <= 0) return false;
    if (index === tasks.length) return distinctShips(slots);
    // Only the first two positions are distinguished after a quest is assigned.
    const key = [index, fleet, slots[0], slots[1], ...slots.slice(2).sort()].join(":");
    if (exhausted.has(key)) return false;
    for (const pattern of tasks[index]) {
      const { rule, allowed, seats } = pattern;
      if (fleet && rule.fleet && fleet !== rule.fleet) continue;
      if (slots.length > (rule.max ?? 6) || seats.length > slots.length) continue;
      const next = slots.map(bits => bits & allowed);
      if (next.includes(0n)) continue;
      function place(pos: number, occupied: number): boolean {
        if (--budget <= 0) return false;
        if (pos === seats.length) return solve(index + 1, next, rule.fleet ?? fleet);
        const seat = seats[pos];
        const interchangeable = new Set<bigint>();
        for (let i = seat.start; i < Math.min(seat.stop, next.length) && budget > 0; i++) {
          const original = next[i];
          if (occupied & (1 << i) || !(original & seat.domain)) continue;
          if (i >= 2 && interchangeable.has(original)) continue;
          if (i >= 2) interchangeable.add(original);
          next[i] = original & seat.domain;
          const fits = place(pos + 1, occupied | (1 << i));
          next[i] = original;
          if (fits) return true;
        }
        return false;
      }
      if (place(0, 0)) return true;
    }
    exhausted.add(key);
    return false;
  }
  const largest = Math.min(6, ...tasks.map(opts => Math.max(...opts.map(p => p.rule.max ?? 6))));
  const smallest = Math.max(1, ...tasks.map(opts => Math.min(...opts.map(p => p.seats.length))));
  let fits = false;
  for (let size = largest; size >= smallest && budget > 0 && !fits; size--) {
    fits = solve(0, Array<bigint>(size).fill(universe), 0);
  }
  if (!fits && budget > 0) return { state: "conflict", reason: capacityReason(tasks) };
  return { state: incomplete || budget <= 0 ? "unknown" : "fits", reason: "" };
}
