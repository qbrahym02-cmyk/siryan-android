export type Mode = "plan" | "agent" | "phone";
export type Role = "user" | "assistant";

export interface Attachment {
  name: string;
  size: number;
  /** نص الملف إن كان نصيًا (TXT/MD/CSV/JSON) ليعمل التلخيص عليه */
  text?: string;
}

export interface PlanPhase {
  title: string;
  duration: string;
  items: string[];
}

export interface PlanArtifact {
  kind: "plan";
  title: string;
  goal: string;
  total: string;
  phases: PlanPhase[];
}

export type ActionKind =
  | "open_app"
  | "open_url"
  | "share"
  | "vibrate"
  | "torch_on"
  | "torch_off"
  | "volume_up"
  | "volume_down"
  | "volume_mute"
  | "device_info";

export type ActionStatus = "pending" | "done" | "failed" | "skipped";

export interface DeviceAction {
  id: string;
  kind: ActionKind;
  label: string;
  detail: string;
  payload?: string;
  status: ActionStatus;
  result?: string;
}

export interface TraceStep {
  label: string;
  detail?: string;
}

export interface TraceArtifact {
  kind: "trace";
  title: string;
  steps: TraceStep[];
}

export interface DeviceArtifact {
  kind: "device";
  title: string;
  summary: string;
  actions: DeviceAction[];
  status: "proposed" | "executing" | "executed" | "cancelled";
  simulated?: boolean;
}

export interface DeviceInfoArtifact {
  kind: "deviceInfo";
  title: string;
  rows: { label: string; value: string }[];
  source: "native" | "simulated";
}

export type Artifact = PlanArtifact | TraceArtifact | DeviceArtifact | DeviceInfoArtifact;

export interface Message {
  id: string;
  role: Role;
  mode?: Mode;
  text: string;
  artifacts?: Artifact[];
  createdAt: number;
  status?: "streaming" | "done" | "stopped" | "error";
  attachment?: Attachment;
}

export interface Conversation {
  id: string;
  title: string;
  mode: Mode;
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
}

export interface User {
  name: string;
  email: string;
}

export type ThemePref = "dark" | "light" | "system";
export type FontPref = "sm" | "md" | "lg";

export interface Settings {
  theme: ThemePref;
  font: FontPref;
  haptics: boolean;
  sidebarCollapsed: boolean;
}

export interface DeviceSnapshot {
  native: boolean;
  model: string;
  android: string;
  battery: number | null;
  charging: boolean | null;
  network: string;
  storage: string;
}

export interface UpdateInfo {
  version: string;
  codename?: string;
  notes?: string;
  apkUrl?: string;
  size?: string;
  simulated?: boolean;
}

export interface ToastMsg {
  id: string;
  text: string;
}
