import type { Quest } from "./types";

const format = "kancolle-quest-planner";

function parseBackup(text: string): Map<string, string> {
  const data = JSON.parse(text.replace(/^\uFEFF/, ""));
  if (data?.format !== format || data.version !== 1 || !Array.isArray(data.completed)) {
    throw new Error("このアプリの実施状況JSONを選択してください。");
  }
  const entries = new Map<string, string>();
  for (const entry of data.completed) {
    if (typeof entry?.id !== "string" || typeof entry.period !== "string" || entries.has(entry.id)) {
      throw new Error("任務の記録が不正です。");
    }
    entries.set(entry.id, entry.period);
  }
  return entries;
}

function download(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

export function setupBackup(quests: Quest[], period: (q: Quest) => string, prefix: string,
  status: HTMLElement, refresh: () => void) {
  const picker = document.querySelector<HTMLInputElement>("#backupFile")!;
  document.querySelector("#exportProgress")!.addEventListener("click", async () => {
    status.textContent = "";
    try {
      const completed = quests.map(q => ({ id: q.id, period: period(q) }))
        .filter(q => localStorage.getItem(prefix + q.id) === q.period);
      const date = new Date().toISOString();
      const json = JSON.stringify({ format, version: 1, exportedAt: date, completed }, null, 2);
      const file = new File([json], `kancolle-progress-${date.slice(0, 10)}.json`, { type: "application/json" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }
      download(file);
      status.textContent = `実施済み${completed.length}件のJSONをダウンロードします。`;
    } catch { status.textContent = "実施状況を書き出せませんでした。"; }
  });
  document.querySelector("#importProgress")!.addEventListener("click", () => picker.click());
  picker.addEventListener("change", async () => {
    const file = picker.files?.[0];
    picker.value = "";
    if (!file) return;
    let records: Map<string, string>;
    try {
      if (file.size > 1024 * 1024) throw new Error();
      records = parseBackup(await file.text());
    } catch {
      status.textContent = "読み込めませんでした。このアプリで書き出したJSONを選んでください。";
      return;
    }
    let added = 0;
    let matched = 0;
    try {
      for (const q of quests) {
        const current = period(q);
        if (records.get(q.id) !== current) continue;
        matched++;
        if (localStorage.getItem(prefix + q.id) === current) continue;
        localStorage.setItem(prefix + q.id, current);
        added++;
      }
      status.textContent = `実施済みを${added}件追加しました。登録済み${matched - added}件、期限切れ・対象外${records.size - matched}件。`;
    } catch { status.textContent = `${added}件を追加したところで保存できなくなりました。再度読み込めます。`; }
    refresh();
  });
}
