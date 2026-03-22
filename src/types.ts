// src/types.ts

export type InputMode = 'normal' | 'input' | 'panel' | 'overlay';
export type OverlayType = 'namespace' | 'command' | 'help' | 'container' | null;
export type PanelType = 'logs' | 'ai' | null;

export interface NavigationEntry {
  resourceKind: string;
  resourceName: string;
  subTab: number;
}

export interface AppState {
  currentContext: string;
  currentNamespace: string;
  navigationStack: NavigationEntry[];
  activeTab: number;
  selectedRow: number;
  mode: InputMode;
  overlayType: OverlayType;
  panelType: PanelType;
  panelFocused: boolean;
  aiAvailable: boolean;
  aiHistory: AiExchange[];
  filterText: string;
  statusMessage: string | null;
  lastRefresh: number | null;
  error: string | null;
}

export interface AiExchange {
  question: string;
  answer: string;
}

export interface ResourceColumn {
  key: string;
  label: string;
  width?: number;
  color?: (value: string) => string;
}

export interface ResourceTabConfig {
  key: string;
  label: string;
  shortLabel: string;
  kind: string;
  columns: ResourceColumn[];
  clusterScoped?: boolean;
  subTabs: SubTabConfig[];
}

export interface SubTabConfig {
  key: string;
  label: string;
}

export interface ResourceRow {
  name: string;
  namespace?: string;
  raw: unknown;
  cells: Record<string, string>;
}

export interface KubeContext {
  name: string;
  cluster: string;
  user: string;
  isCurrent: boolean;
}
