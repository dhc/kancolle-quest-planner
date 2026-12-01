import "./style.css";
import maps from "./map_master.json";
import quests from "./quests.json";
import yearlyResetMonths from "./yearly_reset_months.json";
import masterUpdate from "./master-update.json";
import { formation, periodKey } from "./quest-status";
import type { Progress } from "./google-progress";

import type { MapEntry, Quest, Cycle } from "./types";

const mapMaster = maps as MapEntry[];
const questList = (quests as Quest[]).filter((q) => !q.hidden);
const yearlyResetMonthMap = yearlyResetMonths as Record<string, number>;

function normalize(s: string): string {
  return (s ?? "").trim();
}

function normalizeSearchText(s: string): string {
  return (s ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWholeKeyword(text: string, word: string): boolean {
  const escaped = escapeRegExp(word);
  const pattern = new RegExp(
    `(^|[^ぁ-んァ-ヶー一-龠a-zA-Z0-9])${escaped}([^ぁ-んァ-ヶー一-龠a-zA-Z0-9]|$)`
  );
  return pattern.test(text);
}

function detectMapIdsFromText(text: string): string[] {
  const normalized = normalizeSearchText(text);
  const hits: string[] = [];

  for (const m of mapMaster) {
    const words = [...(m.keywords ?? []), ...(m.aliases ?? [])].filter(Boolean);

    for (const w of words) {
      if (containsWholeKeyword(normalized, w)) {
        hits.push(m.map_id);
        break;
      }
    }
  }

  return Array.from(new Set(hits));
}

function mapLabel(m: MapEntry) {
  return `${m.map_id}｜${m.area_name}｜${m.op_name}`;
}

function questText(q: Quest): string {
  return q.text_plain ?? q.text ?? q.raw ?? "";
}

function questResetMonth(q: Quest): number | undefined {
  if ((q.cycle ?? "unknown") !== "yearly") return undefined;
  return yearlyResetMonthMap[q.id ?? ""];
}

function questMaps(q: Quest): string[] {
  if (q.maps !== undefined) return q.maps;
  const text = questText(q);
  if (!text) return [];
  return detectMapIdsFromText(text);
}

function cycleLabel(c: Cycle): string {
  switch (c) {
    case "daily": return "日次";
    case "weekly": return "週次";
    case "monthly": return "月次";
    case "quarterly": return "四半期";
    case "yearly": return "年次";
    case "normal": return "単発";
    default: return "不明";
  }
}

function escapeHtml(s: string) {
  return (s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function googleSearchUrl(q: Quest): string {
  const query = q.title ?? "";
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

// Reverse index: map_id -> quests[]
function buildMapToQuests() {
  const mapTo: Record<string, Quest[]> = {};
  for (const q of questList) {
    for (const id of questMaps(q)) {
      (mapTo[id] ??= []).push(q);
    }
  }
  return mapTo;
}
const mapToQuests = buildMapToQuests();

// ---- UI ----
const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <div class="wrap">
    <h1>海域 → 任務 逆引き くん</h1>
    <p class="meta">マスタ確認日: ${masterUpdate.checked_at}（攻略Wiki照合・出撃任務${masterUpdate.active_count}件）</p>

    <div class="controls">
      <input id="mapFilter" type="text" placeholder="海域検索（例: 1-1 / 鎮守府正面海域 / 近海警備）" />
      <select id="map"></select>
    </div>

    <div class="controls">
      <input id="questFilter" type="text" placeholder="任務検索（任務名/本文）" />
      <select id="sort">
        <option value="id_desc">並び: ID 降順</option>
        <option value="id_asc">並び: ID 昇順</option>
        <option value="stack">並び: 同時進行しやすい順</option>
      </select>
    </div>

    <label><input type="checkbox" id="limitedOnly" />期間限定のみ（全周期）</label>
    <label><input type="checkbox" id="hideDone" />実施済みを非表示</label>
    <div class="controls cycles" id="cycles"></div>
    <div class="controls"><span id="account">実施状況はこのブラウザに保存</span><button id="login" hidden>Googleでログイン</button></div>
    <div role="status" id="progressStatus"></div>

    <div id="meta" class="meta"></div>
    <button id="expandAll">全て展開</button>
    <button id="collapseAll">全て折りたたむ</button>
    <ul id="list" class="list"></ul>
  </div>
`;

const mapFilter = document.querySelector<HTMLInputElement>("#mapFilter")!;
const select = document.querySelector<HTMLSelectElement>("#map")!;
const questFilter = document.querySelector<HTMLInputElement>("#questFilter")!;
const sortSelect = document.querySelector<HTMLSelectElement>("#sort")!;
const cyclesWrap = document.querySelector<HTMLDivElement>("#cycles")!;
const limitedOnly = document.querySelector<HTMLInputElement>("#limitedOnly")!;
const meta = document.querySelector<HTMLDivElement>("#meta")!;
const list = document.querySelector<HTMLUListElement>("#list")!;
const expandBtn = document.getElementById("expandAll")!;
const collapseBtn = document.getElementById("collapseAll")!;
const hideDone = document.querySelector<HTMLInputElement>("#hideDone")!;
const progressStatus = document.querySelector<HTMLElement>("#progressStatus")!;
const prefix = "kancolle-quest-planner:done:";
const questsById = new Map(questList.map(q => [q.id, q]));
const formations = new Map(questList.map(q => [q.id, formation(questText(q))]));
const guest: Progress = {
  read(id) { try { return localStorage.getItem(prefix + id); } catch { return null; } },
  async write(id, period) {
    if (period === null) localStorage.removeItem(prefix + id);
    else localStorage.setItem(prefix + id, period);
  },
};
let progress: Progress | null = guest;

expandBtn.addEventListener("click", () => {
  document.querySelectorAll(".text").forEach(el => {
    el.classList.remove("hidden");
  });
});

collapseBtn.addEventListener("click", () => {
  document.querySelectorAll(".text").forEach(el => {
    el.classList.add("hidden");
  });
});

// ---- Map select (All option) ----
let filteredMaps: MapEntry[] = [...mapMaster];

function applyMapFilter() {
  const q = normalize(mapFilter.value).toLowerCase();
  if (!q) {
    filteredMaps = [...mapMaster];
  } else {
    filteredMaps = mapMaster.filter((m) => {
      const hay = `${m.map_id} ${m.area_name} ${m.op_name} ${(m.aliases ?? []).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }
  renderSelect();
}

function renderSelect() {
  const cur = select.value;

  const options =
    [`<option value="">(全海域)</option>`] +
    filteredMaps.map((m) => `<option value="${m.map_id}">${mapLabel(m)}</option>`).join("");

  select.innerHTML = options;

  if (cur && filteredMaps.some((m) => m.map_id === cur)) {
    select.value = cur;
  } else {
    select.value = "";
  }

  renderResult();
}

// ---- Cycles (checkbox OR) ----
const cycleItems: { key: Cycle; label: string }[] = [
  { key: "normal", label: "単発" },
  { key: "daily", label: "日次" },
  { key: "weekly", label: "週次" },
  { key: "monthly", label: "月次" },
  { key: "quarterly", label: "四半期" },
  { key: "yearly", label: "年次" },
  { key: "unknown", label: "不明" },
];

function renderCycleChecks() {
  cyclesWrap.innerHTML = `
    <div class="cycle-row">
      <label class="cycle-all">
        <input type="checkbox" id="cycleAll" />
        <span>周期: 全て</span>
      </label>
      <div class="cycle-list">
        ${cycleItems
          .map(
            (c) => `
            <label class="cycle-item">
              <input type="checkbox" class="cycle" value="${c.key}" ${c.key === "normal" ? "" : "checked"} />
              <span>${c.label}</span>
            </label>
          `
          )
          .join("")}
      </div>
    </div>
  `;

  const all = document.querySelector<HTMLInputElement>("#cycleAll")!;
  const checks = Array.from(document.querySelectorAll<HTMLInputElement>("input.cycle"));

  function syncAllFromChecks() {
    const allChecked = checks.every((x) => x.checked);
    all.checked = allChecked;
    all.indeterminate = !allChecked && checks.some((x) => x.checked);
  }

  syncAllFromChecks();

  all.addEventListener("change", () => {
    checks.forEach((x) => (x.checked = all.checked));
    renderResult();
  });

  checks.forEach((c) =>
    c.addEventListener("change", () => {
      syncAllFromChecks();
      renderResult();
    })
  );
}

function selectedCycles(): Set<Cycle> | null {
  const checks = Array.from(document.querySelectorAll<HTMLInputElement>("input.cycle"));
  const selected = checks.filter((x) => x.checked).map((x) => x.value as Cycle);

  if (selected.length === checks.length) return null;

  return new Set(selected);
}

// ---- Sorting helpers ----
function compareIdAsc(a: Quest, b: Quest): number {
  return a.id.localeCompare(b.id, "ja", { numeric: true });
}
function compareIdDesc(a: Quest, b: Quest): number {
  return b.id.localeCompare(a.id, "ja", { numeric: true });
}

// ---- Render results ----
function renderResult() {
  const now = Date.now();
  const key = (q: Quest) => periodKey(q.cycle, questResetMonth(q), now);
  const done = (q: Quest) => progress?.read(q.id) === key(q);
  const mapId = select.value;
  const qf = normalize(questFilter.value).toLowerCase();
  const cycSet = selectedCycles();

  let qs: Quest[] = [];

  if (!mapId) {
    qs = questList.slice();
  } else {
    qs = (mapToQuests[mapId] ?? []).slice();
  }

  if (limitedOnly.checked) {
    qs = qs.filter((q) => q.is_limited);
  } else if (cycSet !== null) {
    qs = qs.filter((q) => cycSet.has((q.cycle ?? "unknown") as Cycle));
  }

  if (qf) {
    qs = qs.filter((q) => {
      const hay = `${q.id} ${q.title} ${questText(q)}`.toLowerCase();
      return hay.includes(qf);
    });
  }

  const sortMode = sortSelect.value;
  if (hideDone.checked) qs = qs.filter(q => !done(q));
  if (sortMode === "id_asc") {
    qs.sort(compareIdAsc);
  } else if (sortMode === "id_desc") {
    qs.sort(compareIdDesc);
  } else {
    qs.sort((a, b) => formations.get(a.id)!.rank - formations.get(b.id)!.rank || compareIdAsc(a, b));
  }

  if (!mapId) {
    meta.textContent = `(全海域) / ヒット任務: ${qs.length}`;
  } else {
    const m = mapMaster.find((x) => x.map_id === mapId);
    meta.textContent = m
      ? `${mapLabel(m)} / ヒット任務: ${qs.length}`
      : `map_id=${mapId} / ヒット任務: ${qs.length}`;
  }

  list.innerHTML = qs.map((q, index) => {
    const cycleTag = `<span class="tag cycle">${cycleLabel((q.cycle ?? "unknown") as Cycle)}</span>`;

    const resetMonth = questResetMonth(q);
    const resetMonthTag = resetMonth
      ? `<span class="tag reset">${resetMonth}月</span>`
      : "";

    const limitedTag = q.is_limited ? `<span class="tag limited">期間限定</span>` : "";
    const mapTags = questMaps(q).map(id => `<span class="tag map">${id}</span>`).join("");

    const googleUrl = googleSearchUrl(q);
    const fleet = formations.get(q.id)!;
    const sourceLink = q.source_url ? `<a class="search-btn" href="${escapeHtml(q.source_url)}" target="_blank" rel="noopener noreferrer">攻略Wikiの出典</a>` : "";

    return `
      <li class="item">
        <div class="title toggle" data-index="${index}">
          <span class="head">${escapeHtml(q.id)}｜${escapeHtml(q.title)}</span>
          ${cycleTag}
          ${limitedTag}
          ${resetMonthTag}
          <span class="tag">${fleet.label}</span>
          ${mapTags}
        </div>
        ${mapId && fleet.detail ? `<div class="fleet-detail">${escapeHtml(fleet.detail)}</div>` : ""}
        <label><input type="checkbox" data-quest="${escapeHtml(q.id)}" data-period="${key(q)}" ${done(q) ? "checked" : ""} ${progress ? "" : "disabled"} />実施済み</label>
        <div class="text hidden" id="detail-${index}">
          <div class="quest-body">${escapeHtml(questText(q))}</div>
          <div class="detail-actions">
            ${sourceLink}
            <a
              class="search-btn"
              href="${googleUrl}"
              target="_blank"
              rel="noopener noreferrer"
            >
              Googleで検索
            </a>
          </div>
        </div>
      </li>
    `;
  }).join("");

  document.querySelectorAll<HTMLDivElement>(".title.toggle").forEach((el) => {
    el.addEventListener("click", () => {
      const index = el.getAttribute("data-index");
      const detail = document.getElementById(`detail-${index}`);
      if (!detail) return;

      detail.classList.toggle("hidden");
    });
  });
}

mapFilter.addEventListener("input", applyMapFilter);
hideDone.addEventListener("change", renderResult);
list.addEventListener("change", async event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !progress) return;
  const q = questsById.get(input.dataset.quest ?? "");
  if (!q) return;
  const current = periodKey(q.cycle, questResetMonth(q));
  if (current !== input.dataset.period) { renderResult(); return; }
  input.disabled = true;
  progressStatus.textContent = "";
  try { await progress.write(q.id, input.checked ? current : null); }
  catch { progressStatus.textContent = "実施状況を保存できませんでした。"; }
  renderResult();
});
window.addEventListener("storage", e => {
  if (progress === guest && (!e.key || e.key.startsWith(prefix))) renderResult();
});
let currentDay = periodKey("daily", undefined);
function refreshDay() {
  const day = periodKey("daily", undefined);
  if (day !== currentDay) { currentDay = day; renderResult(); }
}
document.addEventListener("visibilitychange", refreshDay);
function scheduleReset() {
  refreshDay();
  setTimeout(scheduleReset, 86400000 - (Date.now() + 4 * 3600000) % 86400000);
}
scheduleReset();
limitedOnly.addEventListener("change", () => {
  cyclesWrap.classList.toggle("hidden", limitedOnly.checked);
  renderResult();
});
select.addEventListener("change", renderResult);
questFilter.addEventListener("input", renderResult);
sortSelect.addEventListener("change", renderResult);

renderCycleChecks();
renderSelect();

const firebaseConfig = import.meta.env.VITE_FIREBASE_CONFIG;
if (firebaseConfig) {
  progress = null;
  renderResult();
  import("./google-progress").then(({ connectGoogle }) => {
    connectGoogle(JSON.parse(firebaseConfig), guest, store => { progress = store; renderResult(); });
  }).catch(() => {
    progress = guest;
    progressStatus.textContent = "Googleログインを初期化できませんでした。";
    renderResult();
  });
}
