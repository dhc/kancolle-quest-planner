export type Cycle = "normal" | "daily" | "weekly" | "monthly" | "quarterly" | "yearly" | "unknown";
export type Quest = {
  id: string; normalized_id?: string; title: string; raw?: string; text_plain?: string;
  maps?: string[]; cycle?: Cycle; text?: string; is_limited?: boolean; hidden?: boolean; manual_maps?: boolean; source_url?: string; checked_at?: string; ended_at?: string;
};
export type MapEntry = { map_id: string; area_name: string; op_name: string; keywords: string[]; aliases: string[] };
