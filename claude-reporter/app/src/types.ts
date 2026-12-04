export interface Limit {
  key: string;
  label: string;
  utilization: number | null;
  resets_at: string | null;
}
export interface Account {
  id: string;
  label: string;
  email?: string | null;
  org_name?: string | null;
  plan?: string | null;
  profile_dir?: string | null;
  profile_auto?: boolean;
  chrome_email?: string | null;
  limits: Limit[];
  fetched_at?: number | null;
  last_error?: string | null;
  hidden?: boolean;
  pinned?: boolean;
  alias?: string | null;
  note?: string | null;
}
/** [timestamp ms, limit key, % used] */
export type Sample = [number, string, number];
export type Histories = Record<string, Sample[]>;
export interface Settings {
  notify_enabled: boolean;
  notify_threshold: number;
  reset_enabled: boolean;
  warn_enabled: boolean;
  warn_at: number;
  quiet_enabled: boolean;
  /** minutes since 00:00 */
  quiet_from: number;
  quiet_to: number;
  close_to_tray: boolean;
}
export type WindowMode = "remember" | "maximized";
export interface WindowPrefs {
  mode: WindowMode;
  width?: number | null;
  height?: number | null;
  x?: number | null;
  y?: number | null;
  maximized: boolean;
}
export interface AppData {
  token: string;
  port: number;
  accounts: Account[];
  settings: Settings;
  window: WindowPrefs;
  /** Increases whenever the extension reports new data */
  ingest_seq: number;
  /** Last time an extension called the app (epoch ms), 0 = never */
  ext_seen: number;
  autostart?: boolean;
  server_error?: string | null;
}
export interface ChromeProfile {
  dir: string;
  /** Profile display name, e.g. "Work" */
  name: string;
  /** Google account signed in to the profile */
  email: string;
  /** Google account display name */
  user_name?: string;
  /** Real profile picture (data URL), empty if none */
  avatar?: string;
}
