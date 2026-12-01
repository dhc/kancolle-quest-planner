import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { compareFleets, reviewFingerprint } from "../src/fleet-match.ts";
import { fleetRules } from "../src/fleet-rules.ts";

const read = name => JSON.parse(readFileSync(new URL("../src/" + name + ".json", import.meta.url)));
const state = (...ids) => compareFleets(ids).state;

test("reviewed fleet data matches the quest inventory", () => {
  const quests = new Map(read("quests").map(q => [q.id, q]));
  const fingerprints = read("fleet-reviewed");
  for (const id of Object.keys(fleetRules)) {
    assert.equal(reviewFingerprint(quests.get(id).text_plain), fingerprints[id], id);
    assert.notEqual(state(id), "conflict", id);
  }
});

test("compatible candidates can share ships, but not conflicting positions or a seventh slot", () => {
  assert.match(compareFleets(["Bm1", "Bm7"]).reason, /重巡が3隻.*1隻/);
  assert.equal(state("Bm1", "Bd7"), "fits");
  assert.equal(state("B93", "Bq13"), "fits");
  assert.equal(state("By3", "By8"), "conflict");
  for (const pair of [["B34", "B140"], ["B140", "B152"], ["B34", "B152"]]) assert.equal(state(...pair), "fits");
  for (const triple of [["B34", "B140", "B152"], ["B152", "B140", "B34"]]) assert.equal(state(...triple), "conflict");
});

test("alternatives, smaller fleets, fleet numbers and conservative partial rules", () => {
  assert.equal(state("B191", "By14"), "fits");
  assert.equal(state("By14", "Bm5", "By2"), "fits");
  assert.equal(state("By2", "Bm7"), "conflict");
  assert.equal(state("B3", "Bq2"), "conflict");
  assert.equal(state("Bq2", "Bq10"), "fits");
  assert.equal(state("By11", "By9"), "conflict");
  assert.equal(state("By11", "Bw7"), "unknown");
  assert.equal(state("unreviewed", "Bw7"), "unknown");
  assert.equal(compareFleets(["Bm1", "Bm7"], new Set(["Bm7"])).state, "unknown");
});
