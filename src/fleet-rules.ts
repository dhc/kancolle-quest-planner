/** Each space-separated token is a separate ship; / gives alternatives for one slot. */
export interface FleetRule {
  flag?: string;
  second?: string;
  ships?: string;
  escorts?: string;
  max?: number;
  only?: string;
  exclude?: string;
  fleet?: number;
  // Known necessary conditions only: a conflict is conclusive, a fit is unconfirmed.
  partial?: boolean;
}

const rules: Record<string, FleetRule[]> = {};
function add(ids: string, ...options: FleetRule[]) {
  for (const id of ids.split(" ")) {
    if (rules[id]) throw new Error("Duplicate fleet rule: " + id);
    rules[id] = options;
  }
}

// Named ships can satisfy a type requirement at the same time. Generic type
// representatives stand for interchangeable ships; they may occupy multiple slots.
export const members: Record<string, string> = {
  重巡: "Zara 妙高 那智 羽黒 足柄 高雄 愛宕 鳥海 摩耶 青葉 衣笠 古鷹 加古 最上",
  軽巡: "阿武隈 名取 鬼怒 球磨 川内 Gotland 夕張改二系 天龍 龍田 由良改二 長良 大淀 能代改二 矢矧改二系 五十鈴改二",
  駆逐: "朝潮 大潮 荒潮 霰 霞 陽炎 不知火 初春 子日 若葉 初霜 五月雨 島風 夕雲 秋雲 村雨 夕立 江風 山風 海風 雪風 Fletcher Samuel 黒潮 巻雲 皐月 文月 長月 水無月 白露 神風 綾波改二 敷波改二 磯波改二 浦波改二 朧改 漣改 曙改系 潮改系 吹雪改三系 白雪改二 深雪改二 初雪 叢雲 睦月 如月 弥生 卯月 菊月 望月 長波改二 高波改 沖波改 朝霜改 早波改二 藤波 浜波 玉波改二 涼波 風雲 清霜 秋霜 早霜改二 秋月改二 初月改二 天津風改二 春雨改二 狭霧改二 天霧改二系 潮 響 竹 桐 榧 杉 樫 花月 時雨 満潮 朝雲 山雲 暁 雷 電",
  特Ⅰ型: "吹雪改三系 白雪改二 深雪改二 初雪 叢雲 磯波改二 浦波改二",
  雷巡: "北上改二系 大井改二",
  航戦: "大和 伊勢改系 日向改系 山城改二補 扶桑航戦",
  戦艦: "金剛 榛名 大和 武蔵 比叡 霧島 長門改二 陸奥改系 扶桑戦艦",
  空母: "翔鶴 瑞鶴 雲龍 Saratoga 赤城改二系 加賀 飛龍改三 蒼龍改二",
  航巡: "鈴谷改二 熊野改二系 最上 三隈改系",
  軽空母: "龍鳳 鳳翔 GambierBay 雲鷹 鈴谷航改二 熊野改二系",
  水母: "三隈改系",
  補給: "第百一号輸送艦",
  揚陸: "第百一号輸送艦",
  工作: "明石",
  鵜来型: "稲木改二",
};
export const shipTypes = "重巡 航巡 軽巡 雷巡 練巡 駆逐 海防 海防戦艦 戦艦 航戦 空母 軽空母 水母 工作 補給 揚陸 潜水 その他";
// Generic subtypes are also members of their parent class.
export const subtypes: Record<string, string> = { 特Ⅰ型: "駆逐", 鵜来型: "海防" };
const carrier = "空母/軽空母";
const light = "軽巡/練巡/雷巡";
const escort = "駆逐/海防/海防戦艦";
const heavy = "重巡/航巡";
const coastal = "海防/海防戦艦";

add("Bd7 Bw6 Bw7 Bw8 Bw9 Bw10 Bm2 Bm5 Bq1 Bq8 Bq12 B162 B175 B176 B1 B2 B4 B5 B10 B48 B62 B64 B67 B80 B81 B82 Bd1 Bd2 Bd3 Bd4 Bd5 Bd6 Bd8 Bw1 Bw2 Bw3 Bw4 Bw5", {});
add("Bq2 Bq10", { fleet: 1 });
add("B3", { fleet: 2 });
add("Bm1", { ships: "妙高 那智 羽黒" });
add("Bm3", { flag: "軽巡", escorts: "駆逐 駆逐 駆逐", only: "軽巡/駆逐" });
add("Bm4", { ships: "戦艦/航戦 戦艦/航戦 戦艦/航戦 軽巡", partial: true });
add("Bm6", { ships: [carrier, carrier, "駆逐", "駆逐"].join(" "), partial: true });
add("Bm7", { flag: "駆逐", ships: "重巡 軽巡 駆逐 駆逐 駆逐" });
add("Bm8 Bq11", { ships: [light + "/軽空母", escort, escort, escort].join(" ") });
add("Bq3", { ships: "航戦/補給 航戦/補給" });
add("Bq4", { ships: "水母 軽巡 軽巡" });
add("Bq5", { ships: "軽巡" });
add("Bq6", { ships: "長波改二 高波改/沖波改/朝霜改" });
const mikawa = "鳥海/青葉/衣笠/加古/古鷹/天龍/夕張改二系";
add("Bq7", { ships: Array(4).fill(mikawa).join(" "), partial: true });
add("Bq9", { ships: carrier });
const squadron = "睦月/如月/弥生/卯月/菊月/望月";
add("Bq13", { flag: "夕張改二系", escorts: squadron + " " + squadron }, { flag: "夕張改二系", escorts: "由良改二" });
add("By1", { ships: "綾波改二 敷波改二" });
add("By2", { ships: [coastal, coastal, coastal].join(" "), max: 5 });
add("By3", { flag: "明石", escorts: "駆逐 駆逐 駆逐" });
add("By4", { ships: "重巡 重巡 重巡 駆逐" });
const cruisers = "羽黒/足柄/妙高/高雄/神風";
add("By5", { ships: cruisers + " " + cruisers });
add("By6", { flag: "重巡/駆逐", escorts: [escort, escort, escort].join(" ") });
add("By7", { flag: "軽巡/練巡/駆逐", escorts: [escort, escort, escort].join(" ") });
add("By8", { flag: carrier, escorts: heavy + " " + heavy });
add("By9", { ships: "軽空母 軽空母" });
add("By10", { fleet: 1, flag: carrier });
add("By11", { exclude: carrier, partial: true });
add("By12", { ships: "磯波改二 浦波改二 綾波改二 敷波改二" });
add("By13", { ships: "朧改 漣改 曙改系 潮改系" });
add("By14", { flag: "鵜来型", escorts: coastal, only: coastal, max: 4 });
add("By15", { ships: "比叡 霧島 駆逐 駆逐", partial: true });
add("By16", { flag: "吹雪改三系", second: "特Ⅰ型" });
add("2609B1", { flag: "北上改二系", escorts: "大井改二 駆逐 駆逐" }, { flag: "大井改二", escorts: "北上改二系 駆逐 駆逐" });
const mogamiGroup = "最上/満潮/朝雲/山雲";
add("2609B2", { flag: "山城改二補", escorts: ["扶桑航戦/扶桑戦艦/時雨", mogamiGroup, mogamiGroup].join(" "), partial: true });
add("2212B1", { flag: "水母", escorts: escort + " " + escort });
add("B7", { flag: "重巡" });
add("B13", { ships: "愛宕 高雄 鳥海 摩耶" });
add("B12", { ships: "暁 響 雷 電", max: 4 });
add("B19 B34", { ships: "古鷹 加古 青葉 衣笠" });
add("B16", { ships: "鳥海 青葉 衣笠 加古 古鷹 天龍" });
add("B23 B131", { ships: "航戦 航戦" });
add("B63", { ships: "軽巡 駆逐", only: "軽巡/駆逐", partial: true });
add("B83", { flag: "水母/航巡" });
add("B87", { flag: heavy, ships: [heavy, heavy, heavy].join(" ") });
add("B93", { flag: "軽巡" });
add("B95", { flag: "鈴谷改二" });
add("B96", { flag: "鈴谷航改二" });
add("B99", { fleet: 1, flag: "長門改二", second: "陸奥改系", partial: true });
add("B101", { fleet: 1, flag: "熊野改二系", second: "鈴谷改二/鈴谷航改二", ships: "最上 三隈改系", partial: true });
add("B102", { fleet: 1, flag: "伊勢改系", second: "日向改系", ships: "軽巡 駆逐 駆逐", partial: true },
  { fleet: 1, flag: "日向改系", second: "伊勢改系", ships: "軽巡 駆逐 駆逐", partial: true });
add("B129 B130", { fleet: 1, flag: "長門改二", second: "陸奥改系", partial: true },
  { fleet: 1, flag: "陸奥改系", second: "長門改二", partial: true });
add("B137", { fleet: 1, flag: "赤城改二系", second: "加賀" });
add("B140", { flag: "夕張改二系" });
add("B155", { flag: "羽黒", max: 5 });
add("B164", { flag: "能代改二", ships: "駆逐 駆逐 駆逐" });
add("B168", { flag: "矢矧改二系", ships: "駆逐 駆逐" });
add("B171", { ships: "駆逐 駆逐 駆逐" });
add("B191", { ships: [coastal, coastal, coastal].join(" ") }, { ships: "駆逐 駆逐 駆逐 駆逐" }, { ships: "水母 水母" });
add("B193", { flag: "天津風改二" });
add("B200", { flag: "稲木改二" });
add("B203", { flag: "初月改二" });
add("B212", { flag: "秋月改二" });
add("B215", { flag: "玉波改二", escorts: "藤波" });
add("B218", { ships: "天霧改二系 狭霧改二" });
// Where only a necessary condition has been reviewed, never report a confirmed fit.
add("B6", { flag: "軽巡", ships: "駆逐 駆逐", partial: true });
add("B8", { flag: "戦艦" });
add("B9", { ships: carrier, max: 4, partial: true });
add("B18", { ships: "航戦 航戦 航巡 航巡" });
add("B30", { flag: "軽巡", only: "軽巡/駆逐", partial: true });
add("B38", { flag: "那智", partial: true });
add("B41", { fleet: 1, flag: "鳥海", partial: true });
add("B49", { flag: carrier, partial: true });
add("B52", { flag: "足柄", partial: true });
add("B69", { flag: "赤城改二系", ships: "加賀", partial: true });
add("B70 B75 B77", { flag: light, ships: "駆逐 駆逐 駆逐 駆逐" });
add("B71", { flag: "軽巡/練巡", ships: "駆逐 駆逐 駆逐 駆逐" });
add("B76", { flag: "軽空母", ships: "駆逐 駆逐 駆逐" });
add("B88", { flag: "戦艦/航戦", ships: "戦艦/航戦" });
add("B91", { fleet: 1, flag: "潜水", ships: "潜水 潜水 潜水" });
add("B94", { flag: carrier + "/水母" });
add("B97", { flag: heavy + "/" + light, ships: "駆逐 駆逐" });
add("B98", { ships: [escort, escort, escort].join(" ") });
add("B100", { fleet: 1, ships: ["軽巡", escort, escort, "航巡/軽空母"].join(" ") });
add("B107", { flag: light, ships: escort + " " + escort });
add("B110", { ships: "軽空母 水母 軽巡" });
add("B113", { flag: light + "/駆逐", escorts: [escort, escort, escort].join(" ") });
add("B115", { ships: "駆逐 駆逐 駆逐 駆逐" });
add("B125", { flag: "軽巡", ships: escort + " " + escort });
add("B127", { flag: light });
add("B128", { flag: "比叡" });
add("B132", { fleet: 1, ships: "伊勢改系 日向改系", partial: true });
add("B134", { flag: "大淀", ships: "明石/水母" });
add("B135", { ships: [light, escort, escort, escort].join(" ") });
add("B139", { ships: "水母/揚陸" });
add("B141", { flag: "夕張改二系", ships: Array(3).fill(squadron).join(" ") });
add("B151", { ships: carrier, partial: true });
add("B152", { ships: "空母 空母" });
add("B153", { flag: "加賀", ships: "空母", partial: true });
add("B154", { ships: "赤城改二系 加賀", partial: true });
add("B158", { ships: "白露 時雨", partial: true });
add("B180", { ships: "磯波改二" });
add("B201", { ships: [coastal, coastal, coastal].join(" ") }, { ships: Array(4).fill(escort).join(" ") });
add("B211", { ships: ["揚陸/補給", "揚陸/補給", coastal, coastal].join(" ") });
add("B213", { flag: "早波改二", partial: true });
add("B214", { flag: "飛龍改三", partial: true });
add("B217", { flag: "北上改二系", partial: true });
add("B11", { ships: "古鷹 加古 青葉 鳥海 天龍", partial: true });
add("B14 B33", { ships: "扶桑戦艦/扶桑航戦 最上 時雨", partial: true });
add("B15", { ships: "翔鶴 瑞鶴" });
add("B17", { ships: "潜水 潜水", partial: true });
add("B20 B108", { ships: "朝潮 満潮 大潮 荒潮" });
add("B109", { ships: "朝潮 満潮 大潮 荒潮", partial: true });
add("B21", { ships: "霰 霞 陽炎 不知火" });
add("B22", { ships: "睦月 如月 弥生 望月" });
add("B24", { ships: "睦月 卯月 弥生 望月" });
add("B25", { flag: "飛龍改三", ships: "蒼龍改二 駆逐 駆逐", partial: true });
add("B26", { flag: "蒼龍改二", ships: "飛龍改三 駆逐 駆逐", partial: true });
add("B27", { ships: "榛名", partial: true });
add("B28", { ships: "雲龍", partial: true });
add("B29", { ships: "軽空母 軽巡 駆逐 駆逐 駆逐", only: "軽空母/軽巡/駆逐", partial: true });
add("B31", { ships: Array(4).fill("戦艦/航戦").join(" "), partial: true });
add("B32", { ships: "戦艦/航戦 戦艦/航戦 軽空母", partial: true });
add("B35 B36", { ships: Array(4).fill("吹雪改三系/白雪改二/初雪/深雪改二/叢雲").join(" "), partial: true });
add("B37", { ships: "初春 子日 若葉 初霜" });
add("B39", { ships: "皐月 文月 長月 駆逐" });
add("B40", { ships: "摩耶 軽巡 駆逐 駆逐", partial: true });
add("B42 B45", { ships: "暁 響 雷 電" });
add("B43", { ships: "天龍 龍田" });
add("B44", { ships: "比叡 霧島 長良 暁 雷 電" });
add("B46", { flag: "阿武隈", ships: "響 初霜 若葉 五月雨 島風" });
add("B47", { flag: "阿武隈", ships: "響 夕雲 長波改二 秋雲 島風", partial: true });
add("B50 B143", { ships: "翔鶴 瑞鶴 朧改 秋雲", partial: true });
add("B51", { ships: "那智 足柄", partial: true });
add("B53 B54", { flag: "瑞鶴", ships: "軽空母 軽空母 軽空母", partial: true });
add("B55", { flag: "名取", ships: "五十鈴改二 鬼怒", partial: true });
add("B56", { ships: [carrier, carrier, "航戦/航巡", "航戦/航巡", "駆逐", "駆逐"].join(" "), partial: true });
add("B57", { flag: "霞", ships: "足柄 大淀 朝霜改 清霜", partial: true });
add("B58", { flag: "霞", ships: "駆逐 駆逐 駆逐", partial: true });
add("B59", { flag: "霞", ships: "駆逐 駆逐", partial: true });
add("B60 B72", { flag: "五十鈴改二", ships: "皐月 卯月", partial: true });
add("B61", { flag: "白露", ships: "時雨 春雨改二 五月雨", partial: true });
add("B65 B66", { flag: "大潮", partial: true });
add("B68", { ships: "川内 江風 時雨 駆逐 駆逐", partial: true });
add("B73", { flag: "朝潮", ships: "満潮 大潮 荒潮", partial: true });
add("B74", { ships: "朝潮 大潮", partial: true });
add("B78 B79", { ships: "磯波改二 浦波改二 綾波改二 敷波改二", partial: true });
add("B84", { ships: "鬼怒 青葉", partial: true });
add("B85", { flag: "鬼怒", partial: true });
add("B86", { flag: "鬼怒", ships: "浦波改二 駆逐 駆逐 駆逐", partial: true });
add("B89", { ships: "戦艦/航戦 戦艦/航戦", partial: true });
add("B90", { fleet: 1, flag: "荒潮", ships: "朝潮/大潮/満潮", partial: true });
add("B92", { fleet: 1, flag: "Zara", partial: true });
add("B103", { fleet: 1, flag: "由良改二", ships: "駆逐 駆逐", partial: true });
add("B104", { ships: "文月 皐月 長月 水無月", partial: true });
add("B105", { fleet: 1, flag: "Saratoga", ships: "軽巡 駆逐 駆逐", partial: true });
add("B106", { fleet: 1, flag: "Saratoga", partial: true });
add("B111", { flag: "龍田", ships: [escort, escort, escort].join(" "), partial: true });
add("B112", { flag: "村雨", partial: true });
add("B114", { ships: "伊勢改系 日向改系 大淀 駆逐", partial: true });
add("B116 B123 B157", { ships: "駆逐 駆逐 駆逐 駆逐", partial: true });
add("B117", { flag: "陽炎/不知火/黒潮", ships: "駆逐 駆逐", partial: true });
add("B118", { flag: "伊勢改系", partial: true });
add("B119", { flag: "伊勢改系", ships: "駆逐 駆逐", partial: true });
add("B120", { ships: "天龍 龍田 駆逐 駆逐", partial: true });
add("B121", { ships: "白露 時雨", partial: true });
add("B122", { ships: "摩耶 鳥海", partial: true });
add("B124", { ships: "駆逐 駆逐", partial: true });
add("B126", { ships: "夕雲 巻雲", partial: true });
add("B133", { flag: "金剛", ships: "戦艦 駆逐 駆逐", partial: true });
add("B136", { flag: "海風", ships: "駆逐 駆逐", partial: true });
add("B138", { ships: "羽黒 神風 重巡/航巡 駆逐 駆逐", max: 5 }, { ships: "羽黒 神風 駆逐 駆逐 駆逐 駆逐" });
add("B142", { ships: "駆逐 駆逐 駆逐 駆逐", partial: true });
add("B144", { ships: ["比叡", "戦艦", light, "駆逐"].join(" "), partial: true });
add("B145 B146", { flag: "Gotland", ships: "駆逐", partial: true });
add("B148 B149", { flag: "Fletcher", partial: true });
add("B150", { ships: "Fletcher", partial: true });
add("B156", { fleet: 1, ships: "潜水 潜水", partial: true });
add("B159", { fleet: 1, flag: "大淀/雪風", ships: [escort, escort, escort].join(" "), partial: true });
add("B160", { flag: "雪風", partial: true });
add("B161", { ships: "雪風 時雨", partial: true });
add("B163", { flag: "球磨", partial: true });
add("B165", { ships: "曙改系 潮改系", partial: true });
add("B166", { flag: "最上", partial: true });
add("B167", { flag: "最上", ships: "駆逐 駆逐", partial: true });
add("B169", { fleet: 1, flag: "龍鳳", ships: "時雨", partial: true });
add("B170", { fleet: 1, flag: "GambierBay", ships: "駆逐", partial: true });
add("B172", { flag: "山風", escorts: escort + " " + escort, partial: true });
add("B173 B184 B185", { ships: "駆逐 駆逐", partial: true });
add("B174", { ships: "黒潮 駆逐", partial: true });
add("B177", { flag: "雲鷹", partial: true });
add("B178", { ships: "天霧改二系", partial: true });
add("B179", { ships: "浦波改二 青葉 鬼怒", partial: true });
add("B181", { flag: "大和", ships: "軽巡 駆逐 駆逐", partial: true });
add("B182", { ships: "大和 武蔵 駆逐 駆逐", partial: true });
add("B183", { flag: "大和", partial: true });
add("B186", { flag: "Samuel", partial: true });
add("B187", { ships: "GambierBay Samuel 駆逐", partial: true });
add("B188", { flag: "鳳翔", partial: true });
add("B189", { ships: "深雪改二 特Ⅰ型" });
add("B190", { ships: "榛名 金剛 駆逐 駆逐", partial: true });
add("B192", { ships: "時雨 駆逐", partial: true });
add("B194", { ships: "清霜", partial: true });
add("B195", { flag: "潜水", partial: true });
add("B196", { flag: "三隈改系", partial: true });
add("B197", { ships: Array(3).fill("村雨/夕立/春雨改二/五月雨").join(" "), partial: true });
add("B198", { flag: "春雨改二", ships: "軽巡 駆逐" });
add("B199", { ships: "夕立 春雨改二", partial: true });
add("B204", { flag: "早霜改二/秋霜/朝霜改/清霜", ships: "駆逐 駆逐", partial: true });
add("B205", { ships: "比叡 霧島 駆逐 駆逐", partial: true });
add("B206", { flag: "早霜改二", ships: "清霜/秋霜" });
add("B207", { flag: "藤波", ships: "鳥海 駆逐", partial: true });
add("B208", { flag: "白雪改二", ships: "特Ⅰ型" });
add("B209", { flag: "浜波", ships: "駆逐 駆逐", partial: true });
add("B210", { flag: "第百一号輸送艦", ships: [light, "駆逐", "駆逐"].join(" "), partial: true });
add("B216", { flag: "涼波", partial: true });
add("B147", { ships: "米艦 米艦", partial: true });
add("B202", { ships: Array(3).fill("駆逐/摩耶/天龍/龍田/五十鈴改二").join(" "), partial: true });
export const fleetRules: Readonly<Record<string, FleetRule[] | undefined>> = rules;
