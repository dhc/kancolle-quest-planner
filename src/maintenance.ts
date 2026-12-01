import type { Quest, MapEntry, Cycle } from "./types";
const KEY = "kancolle-quest-overrides-v1";
const cycles: Cycle[] = ["normal", "daily", "weekly", "monthly", "quarterly", "yearly", "unknown"];
const labels = ["単発", "日次", "週次", "月次", "四半期", "年次", "不明"];
const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

export function mountMaintenance(base: Quest[], maps: MapEntry[], baseMaps: (quest: Quest) => string[], onChange: (quests: Quest[]) => void) {
  let overrides: Quest[] = [];
  let loadError = "";
  function validate(value: unknown): Quest[] {
    if (!Array.isArray(value)) throw new Error("任務の配列が必要です。");
    const ids = new Set<string>();
    return value.map((q) => {
      if (!q || typeof q.id !== "string" || !q.id.trim() || typeof q.title !== "string" || !q.title.trim()) throw new Error("任務ID・任務名を確認してください。");
      if (ids.has(q.id.trim())) throw new Error("任務IDが重複しています。");
      ids.add(q.id.trim());
      if (!cycles.includes(q.cycle) || !Array.isArray(q.maps) || q.maps.some((id: unknown) => !maps.some(m => m.map_id === id)) || typeof q.text_plain !== "string" || typeof q.is_limited !== "boolean" || typeof q.hidden !== "boolean") throw new Error("本文・海域・周期・フラグの形式が正しくありません。");
      return { id: q.id.trim(), title: q.title.trim(), text_plain: q.text_plain, maps: q.maps, cycle: q.cycle, is_limited: q.is_limited, hidden: q.hidden };
    });
  }
  try { const saved = localStorage.getItem(KEY); if (saved) overrides = validate(JSON.parse(saved)); }
  catch { loadError = "保存データを読み込めませんでした。元のデータは上書きしていません。JSONの取り込みで復元できます。"; }
  const merged = () => {
    const entries = new Map(base.map(q => [q.id, q]));
    overrides.forEach(q => entries.set(q.id, { ...q, manual_maps: true }));
    return [...entries.values()];
  };
  const publish = () => onChange(merged().filter(q => !q.hidden));
  const panel = document.createElement("details");
  panel.className = "maintenance";
  panel.innerHTML = `<summary>任務マスタのメンテナンス</summary>
    <p>変更はこのブラウザに保存され、逆引きに反映されます。共有・バックアップにはJSONを書き出してください。対象海域は手動指定できます。</p>
    <label>編集する任務 <select id="editQuest"></select></label>
    <form id="questEditor">
      <div class="editor-grid"><label>任務ID（必須）<input name="id" required maxlength="80" placeholder="例: manual-202612-01" /></label>
      <label>任務名（必須）<input name="title" required /></label>
      <label>周期<select name="cycle">${cycles.map((c,i) => `<option value="${c}">${labels[i]}</option>`).join("")}</select></label></div>
      <label>任務本文・編成条件<textarea name="body" rows="5"></textarea></label>
      <fieldset><legend>対象海域（複数選択可）</legend><div class="map-checks">${maps.map(m => `<label><input type="checkbox" name="maps" value="${m.map_id}" />${m.map_id} ${escape(m.area_name)}</label>`).join("")}</div></fieldset>
      <div class="controls"><label><input type="checkbox" name="limited" />期間限定</label><label><input type="checkbox" name="hidden" />逆引きで非表示（終了した任務など）</label></div>
      <div class="controls"><button type="submit">保存して反映</button><button type="button" id="restoreQuest">この任務の手動変更を削除</button></div>
    </form>
    <div class="controls backup"><button id="exportQuests" type="button">手動変更をJSON出力</button><label>JSON取込（同じIDは上書き）<input id="importQuests" type="file" accept=".json,application/json" /></label></div>
    <p id="maintenanceStatus" role="status"></p>`;
  document.querySelector(".wrap")!.prepend(panel);
  const picker = panel.querySelector<HTMLSelectElement>("#editQuest")!;
  const form = panel.querySelector<HTMLFormElement>("form")!;
  const status = panel.querySelector<HTMLElement>("#maintenanceStatus")!;
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  function refresh(selected = "") {
    picker.innerHTML = `<option value="">＋ 新しい任務を追加</option>` + merged().map(q => `<option value="${escape(q.id)}">${overrides.some(o => o.id === q.id) ? "【手動】" : ""}${q.hidden ? "【非表示】" : ""}${escape(q.id)}｜${escape(q.title)}</option>`).join("");
    picker.value = selected;
    edit();
  }
  function edit() {
    form.reset();
    const q = merged().find(q => q.id === picker.value);
    field("id").readOnly = !!q;
    if (q) {
      field("id").value = q.id; field("title").value = q.title;
      field("body").value = q.text_plain ?? q.text ?? q.raw ?? "";
      field("cycle").value = q.cycle ?? "unknown";
      field("limited").checked = !!q.is_limited; field("hidden").checked = !!q.hidden;
      panel.querySelectorAll<HTMLInputElement>('input[name="maps"]').forEach(el => el.checked = (q.manual_maps ? q.maps ?? [] : baseMaps(q)).includes(el.value));
    }
    panel.querySelector<HTMLButtonElement>("#restoreQuest")!.disabled = !overrides.some(q => q.id === picker.value);
  }
  function persist(next: Quest[], selected = "") {
    try {
      if (loadError) throw new Error("保存データの読み込みに失敗しています。先にJSONを取り込んで復元してください。");
      localStorage.setItem(KEY, JSON.stringify(next)); overrides = next;
      publish(); refresh(selected); status.textContent = "保存しました。逆引きに反映済みです。";
    } catch (e) { status.textContent = `保存できませんでした: ${e instanceof Error ? e.message : e}`; }
  }
  picker.addEventListener("change", edit);
  form.addEventListener("submit", e => {
    e.preventDefault();
    const id = field("id").value.trim(), title = field("title").value.trim();
    if (!id || !title) { status.textContent = "任務ID・任務名を入力してください。"; return; }
    if (!picker.value && merged().some(q => q.id === id)) { status.textContent = "同じIDが存在します。編集する任務から選択してください。"; return; }
    const q: Quest = { id, title, text_plain: field("body").value, cycle: field("cycle").value as Cycle,
      maps: [...panel.querySelectorAll<HTMLInputElement>('input[name="maps"]:checked')].map(el => el.value),
      is_limited: field("limited").checked, hidden: field("hidden").checked };
    persist([...overrides.filter(o => o.id !== id), q], id);
  });
  panel.querySelector("#restoreQuest")!.addEventListener("click", () => {
    if (!confirm("この任務の手動変更を削除しますか？ 既存任務は元のマスタに戻り、手動追加任務は削除されます。")) return;
    const id = picker.value; persist(overrides.filter(q => q.id !== id), base.some(q => q.id === id) ? id : "");
  });
  panel.querySelector("#exportQuests")!.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(overrides, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = "quest-overrides.json"; a.click(); URL.revokeObjectURL(url);
  });
  panel.querySelector<HTMLInputElement>("#importQuests")!.addEventListener("change", async e => {
    const input = e.target as HTMLInputElement; const file = input.files?.[0]; if (!file) return;
    try {
      const imported = validate(JSON.parse(await file.text()));
      if (!confirm(`${imported.length}件を取り込みます。同じIDの手動変更は上書きされます。続けますか？`)) return;
      const next = new Map(overrides.map(q => [q.id, q])); imported.forEach(q => next.set(q.id, q));
      loadError = ""; persist([...next.values()]);
    } catch (e) { status.textContent = `取り込めませんでした: ${e instanceof Error ? e.message : e}`; }
    finally { input.value = ""; }
  });
  refresh(); status.textContent = loadError; publish();
}
