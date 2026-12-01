import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { periodKey, formation } from "../src/quest-status.ts";

test("progress changes at 05:00 JST on the quest's own renewal date", () => {
  for (const [cycle, date, month] of [
    ["daily", "2026-12-02"], ["weekly", "2026-12-07"], ["monthly", "2027-01-01"],
    ["quarterly", "2026-12-01"], ["yearly", "2027-09-01", 9],
  ]) {
    const reset = Date.parse(date + "T05:00:00+09:00");
    assert.notEqual(periodKey(cycle, month, reset - 1), periodKey(cycle, month, reset));
    assert.equal(periodKey(cycle, month, reset), periodKey(cycle, month, reset + 3600000));
  }
  for (const cycle of ["normal", "quarterly", "yearly"]) {
    assert.equal(periodKey(cycle, 9, Date.UTC(2026,11,31)), periodKey(cycle, 9, Date.UTC(2027,0,1)));
  }
});

test("free fleets, flagship requirements and insufficient evidence stay distinct", () => {
  const quests = JSON.parse(readFileSync(new URL("../src/quests.json", import.meta.url)));
  const label = id => formation(quests.find(q => q.id === id).text_plain).label;
  assert.equal(label("Bw8"), "編成自由");
  assert.equal(label("Bq2"), "第一艦隊指定");
  assert.equal(label("B215"), "旗艦・編成指定");
  assert.equal(label("B13"), "編成指定");
  assert.equal(formation("海域で敵を撃破せよ！").rank, 2);
});
