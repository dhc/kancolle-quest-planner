import type { Cycle } from "./types";

// JST 05:00 is the start of the next quest day (UTC 20:00).
export function periodKey(cycle: Cycle | undefined, resetMonth: number | undefined, time = Date.now()) {
  const day = new Date(time + 4 * 3600000);
  const month = day.getUTCMonth() + 1;
  const year = day.getUTCFullYear();
  if (cycle === "weekly") day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  if (cycle === "weekly" || cycle === "daily") return cycle + "-" + day.toISOString().slice(0, 10);
  if (cycle === "monthly") return cycle + "-" + year + "-" + month;
  if (cycle === "quarterly") return cycle + "-" + Math.floor((year * 12 + month - 3) / 3);
  if (cycle === "yearly" && resetMonth) return cycle + "-" + (month < resetMonth ? year - 1 : year);
  return cycle ?? "unknown";
}

export function formation(text: string) {
  // Inspect the Wiki's requirements before map bullets, excluding later strategy notes.
  const paragraphs = text.trim().split(/\n\s*\n/);
  const notes = paragraphs.slice(1).map(p => p.replace(/^※/, "").split(/\n\s*[・※]/)[0].trim());
  const note = notes.find(n => /^(編成自由|旗艦)|自由枠|編成不可/.test(n) && !/^(ルート|推奨|攻略|例[:：])/.test(n)) ?? notes[0] ?? "";
  if (/^編成自由の艦隊とし/.test(note)) return { rank: 0, label: "編成自由", detail: "" };
  if (/^編成自由の第一艦隊/.test(note)) return { rank: 1, label: "第一艦隊指定", detail: "" };
  if (/旗艦|自由枠|隻.*(?:編成|とし)|編成不可/.test(note)) {
    return { rank: 1, label: /旗艦/.test(note) ? "旗艦・編成指定" : "編成指定", detail: note };
  }
  const intro = paragraphs[0];
  if (/を旗艦|旗艦に|旗艦とし|旗艦、/.test(intro)) return { rank: 1, label: "旗艦・編成指定", detail: intro };
  if (/を含む艦隊|を基幹と|隻の艦隊|隻を配備/.test(intro)) return { rank: 1, label: "編成指定", detail: intro };
  return { rank: 2, label: "編成条件を要確認", detail: "" };
}
