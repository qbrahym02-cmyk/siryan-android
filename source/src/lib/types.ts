export type Mode = "agent" | "plan" | "phone";
export type Role = "user" | "assistant";
export type ThemePref = "light" | "dark" | "system";

export type Artifact =
  | {
      kind: "plan";
      title: string;
      meta: string;
      steps: { title: string; detail: string; eta: string }[];
    }
  | {
      kind: "agent";
      title: string;
      meta: string;
      steps: { label: string; tool: string; status: "done" | "running" }[];
    }
  | {
      kind: "phone";
      title: string;
      meta: string;
      note?: string;
      actions: { label: string; detail: string }[];
    };

export interface Message {
  id: string;
  role: Role;
  content: string;
  mode?: Mode;
  artifact?: Artifact;
  suggestions?: string[];
  createdAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  mode: Mode;
  messages: Message[];
}

export interface User {
  name: string;
  email: string;
  guest?: boolean;
}

export interface Settings {
  theme: ThemePref;
  skills: string[];
  serverUrl: string;
  lastMode: Mode;
}

export interface ToastMsg {
  id: number;
  text: string;
}
