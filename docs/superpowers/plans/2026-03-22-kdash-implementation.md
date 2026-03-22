# kdash Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a terminal-based, read-only Kubernetes dashboard with keyboard navigation, real-time log tailing, and AI analysis via Claude CLI.

**Architecture:** TypeScript Ink app with React component tree, useReducer-based state management, and a Kubernetes service layer wrapping `@kubernetes/client-node` and `kubectl` subprocesses. Navigation uses a modal keybinding system (normal/input/panel/overlay modes).

**Tech Stack:** TypeScript, Ink v5, React, @kubernetes/client-node, tsx, tsup, Jest + ink-testing-library

**Spec:** `docs/superpowers/specs/2026-03-22-kdash-design.md`

---

## File Structure

```
kdash/
├── package.json
├── tsconfig.json
├── jest.config.ts
├── bin/
│   └── kdash.ts                  # CLI entry, startup checks, launches Ink app
├── src/
│   ├── types.ts                  # All shared types and interfaces
│   ├── app.tsx                   # Root Ink component, AppState provider
│   ├── state.ts                  # AppState reducer, actions, initial state
│   ├── constants.ts              # Tab definitions, resource configs, keybindings
│   ├── components/
│   │   ├── tab-bar.tsx           # Horizontal tabs with number key indicators
│   │   ├── breadcrumb.tsx        # Navigation path display
│   │   ├── scrollable-table.tsx  # Virtual-scrolling table with row selection
│   │   ├── select-list.tsx       # Arrow-key navigable list (pickers)
│   │   ├── split-panel.tsx       # Top/bottom split layout with focus
│   │   ├── stream-viewer.tsx     # Scrollable text area (logs, AI response)
│   │   ├── overlay.tsx           # Modal overlay wrapper
│   │   ├── text-input.tsx        # Single-line input (filter, AI question)
│   │   ├── status-bar.tsx        # Bottom bar with keybinding hints + messages
│   │   ├── context-picker.tsx    # Kube context selection at launch
│   │   ├── namespace-picker.tsx  # Namespace switcher overlay
│   │   ├── resource-table.tsx    # Connects kube data to scrollable-table
│   │   ├── detail-view.tsx       # Sub-tabbed resource detail
│   │   ├── log-panel.tsx         # Log viewer with tailing
│   │   ├── ai-panel.tsx          # AI question/response panel
│   │   ├── command-overlay.tsx   # Copyable kubectl commands
│   │   └── help-overlay.tsx      # Keybinding reference
│   ├── hooks/
│   │   ├── use-app-state.ts      # Context consumer hook
│   │   ├── use-keybindings.ts    # Mode-aware key handler
│   │   ├── use-kube-resources.ts # Polling data fetcher for resource lists
│   │   ├── use-kube-detail.ts    # Single resource detail fetcher
│   │   └── use-terminal-size.ts  # Terminal dimensions + resize
│   └── services/
│       ├── kube-client.ts        # @kubernetes/client-node wrapper
│       ├── kube-logs.ts          # kubectl logs -f streaming
│       ├── ai-service.ts         # claude -p integration
│       └── clipboard.ts          # Cross-platform clipboard copy
├── tests/
│   ├── services/
│   │   ├── kube-client.test.ts
│   │   ├── kube-logs.test.ts
│   │   └── ai-service.test.ts
│   ├── components/
│   │   ├── tab-bar.test.tsx
│   │   ├── scrollable-table.test.tsx
│   │   ├── select-list.test.tsx
│   │   └── stream-viewer.test.tsx
│   └── state.test.ts
├── scripts/
│   └── setup-test-cluster.sh
└── docs/
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `jest.config.ts`
- Create: `.gitignore`

- [ ] **Step 1: Initialize package.json**

```json
{
  "name": "kdash",
  "version": "0.1.0",
  "description": "Terminal-based Kubernetes dashboard with AI integration",
  "type": "module",
  "bin": {
    "kdash": "./dist/kdash.js"
  },
  "scripts": {
    "dev": "tsx bin/kdash.ts",
    "build": "tsup",
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "dependencies": {
    "@kubernetes/client-node": "^1.0.0",
    "ink": "^5.1.0",
    "ink-text-input": "^6.0.0",
    "react": "^18.3.1",
    "clipboardy": "^4.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/jest": "^29.5.0",
    "ink-testing-library": "^4.0.0",
    "jest": "^29.7.0",
    "ts-jest": "^29.2.0",
    "tsx": "^4.19.0",
    "tsup": "^8.3.0",
    "typescript": "^5.6.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "./dist",
    "rootDir": ".",
    "declaration": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*", "bin/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 3: Create jest.config.ts**

```typescript
import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { useESM: true, tsconfig: 'tsconfig.json' }],
  },
  testMatch: ['<rootDir>/tests/**/*.test.{ts,tsx}'],
};

export default config;
```

- [ ] **Step 4: Update .gitignore**

Append to existing .gitignore:
```
node_modules/
dist/
.env
*.tgz
```

- [ ] **Step 5: Install dependencies**

Run: `npm install`
Expected: `node_modules/` created, `package-lock.json` generated, no errors

- [ ] **Step 6: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors (no source files yet, should pass cleanly)

- [ ] **Step 7: Commit**

```bash
git add package.json tsconfig.json jest.config.ts .gitignore package-lock.json
git commit -m "feat: scaffold kdash project with dependencies"
```

---

### Task 2: Types and Constants

**Files:**
- Create: `src/types.ts`
- Create: `src/constants.ts`

- [ ] **Step 1: Create shared types**

```typescript
// src/types.ts

export type InputMode = 'normal' | 'input' | 'panel' | 'overlay';
export type OverlayType = 'namespace' | 'command' | 'help' | 'container' | null;
export type PanelType = 'logs' | 'ai' | null;

export interface NavigationEntry {
  resourceKind: string;   // e.g. 'Deployment', 'Pod'
  resourceName: string;   // e.g. 'api-gateway'
  subTab: number;         // active sub-tab index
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
  width?: number;        // fixed width in chars, or flex if omitted
  color?: (value: string) => string; // color function for cell value
}

export interface ResourceTabConfig {
  key: string;           // e.g. 'deployments'
  label: string;         // e.g. 'Deployments'
  shortLabel: string;    // e.g. 'Deploy'
  kind: string;          // e.g. 'Deployment'
  columns: ResourceColumn[];
  clusterScoped?: boolean; // true for Nodes
  subTabs: SubTabConfig[];
}

export interface SubTabConfig {
  key: string;           // e.g. 'overview', 'pods', 'events', 'yaml'
  label: string;
}

export interface ResourceRow {
  name: string;
  namespace?: string;
  raw: unknown;          // original k8s object
  cells: Record<string, string>; // column key → display value
}

export interface KubeContext {
  name: string;
  cluster: string;
  user: string;
  isCurrent: boolean;
}
```

- [ ] **Step 2: Create constants with tab and resource configs**

```typescript
// src/constants.ts
import type { ResourceTabConfig, SubTabConfig } from './types.js';

const COMMON_SUB_TABS: SubTabConfig[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'events', label: 'Events' },
  { key: 'yaml', label: 'YAML' },
];

export const RESOURCE_TABS: ResourceTabConfig[] = [
  {
    key: 'deployments',
    label: 'Deployments',
    shortLabel: 'Deploy',
    kind: 'Deployment',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'ready', label: 'READY' },
      { key: 'upToDate', label: 'UP-TO-DATE' },
      { key: 'available', label: 'AVAILABLE' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: [
      { key: 'overview', label: 'Overview' },
      { key: 'pods', label: 'Pods' },
      { key: 'events', label: 'Events' },
      { key: 'yaml', label: 'YAML' },
    ],
  },
  {
    key: 'statefulsets',
    label: 'StatefulSets',
    shortLabel: 'STS',
    kind: 'StatefulSet',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'ready', label: 'READY' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: [
      { key: 'overview', label: 'Overview' },
      { key: 'pods', label: 'Pods' },
      { key: 'events', label: 'Events' },
      { key: 'yaml', label: 'YAML' },
    ],
  },
  {
    key: 'pods',
    label: 'Pods',
    shortLabel: 'Pods',
    kind: 'Pod',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'ready', label: 'READY' },
      { key: 'status', label: 'STATUS' },
      { key: 'restarts', label: 'RESTARTS' },
      { key: 'age', label: 'AGE' },
      { key: 'node', label: 'NODE' },
    ],
    subTabs: [
      { key: 'overview', label: 'Overview' },
      { key: 'containers', label: 'Containers' },
      { key: 'events', label: 'Events' },
      { key: 'yaml', label: 'YAML' },
      { key: 'logs', label: 'Logs' },
    ],
  },
  {
    key: 'services',
    label: 'Services',
    shortLabel: 'Svc',
    kind: 'Service',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'type', label: 'TYPE' },
      { key: 'clusterIP', label: 'CLUSTER-IP' },
      { key: 'ports', label: 'PORTS' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: [
      { key: 'overview', label: 'Overview' },
      { key: 'endpoints', label: 'Endpoints' },
      { key: 'events', label: 'Events' },
      { key: 'yaml', label: 'YAML' },
    ],
  },
  {
    key: 'configmaps',
    label: 'ConfigMaps',
    shortLabel: 'CM',
    kind: 'ConfigMap',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'dataCount', label: 'DATA' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  {
    key: 'secrets',
    label: 'Secrets',
    shortLabel: 'Sec',
    kind: 'Secret',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'type', label: 'TYPE' },
      { key: 'dataCount', label: 'DATA' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  {
    key: 'events',
    label: 'Events',
    shortLabel: 'Evt',
    kind: 'Event',
    columns: [
      { key: 'type', label: 'TYPE' },
      { key: 'reason', label: 'REASON' },
      { key: 'object', label: 'OBJECT' },
      { key: 'message', label: 'MESSAGE' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  {
    key: 'nodes',
    label: 'Nodes',
    shortLabel: 'Nodes',
    kind: 'Node',
    clusterScoped: true,
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'status', label: 'STATUS' },
      { key: 'roles', label: 'ROLES' },
      { key: 'version', label: 'VERSION' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
];

export const POLL_INTERVAL_MS = 5000;
export const AI_MAX_DESCRIBE_SIZE = 8 * 1024;   // 8KB
export const AI_MAX_CONTEXT_SIZE = 16 * 1024;    // 16KB
export const AI_MAX_HISTORY = 5;
export const AI_TIMEOUT_MS = 60_000;
export const MIN_TERMINAL_COLS = 80;
export const MIN_TERMINAL_ROWS = 24;
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add src/types.ts src/constants.ts
git commit -m "feat: add shared types and resource tab constants"
```

---

### Task 3: State Management

**Files:**
- Create: `src/state.ts`
- Create: `src/hooks/use-app-state.ts`
- Test: `tests/state.test.ts`

- [ ] **Step 1: Write failing tests for state reducer**

```typescript
// tests/state.test.ts
import { appReducer, initialState } from '../src/state.js';
import type { AppState } from '../src/types.js';

describe('appReducer', () => {
  const state: AppState = { ...initialState, currentContext: 'minikube' };

  test('SET_TAB changes activeTab and resets selectedRow', () => {
    const next = appReducer({ ...state, selectedRow: 5 }, { type: 'SET_TAB', tab: 3 });
    expect(next.activeTab).toBe(3);
    expect(next.selectedRow).toBe(0);
  });

  test('NAVIGATE_DOWN increments selectedRow', () => {
    const next = appReducer(state, { type: 'NAVIGATE_DOWN', maxRows: 10 });
    expect(next.selectedRow).toBe(1);
  });

  test('NAVIGATE_DOWN does not exceed maxRows - 1', () => {
    const s = { ...state, selectedRow: 9 };
    const next = appReducer(s, { type: 'NAVIGATE_DOWN', maxRows: 10 });
    expect(next.selectedRow).toBe(9);
  });

  test('NAVIGATE_UP decrements selectedRow', () => {
    const s = { ...state, selectedRow: 5 };
    const next = appReducer(s, { type: 'NAVIGATE_UP' });
    expect(next.selectedRow).toBe(4);
  });

  test('NAVIGATE_UP does not go below 0', () => {
    const next = appReducer(state, { type: 'NAVIGATE_UP' });
    expect(next.selectedRow).toBe(0);
  });

  test('JUMP_TOP sets selectedRow to 0', () => {
    const s = { ...state, selectedRow: 50 };
    const next = appReducer(s, { type: 'JUMP_TOP' });
    expect(next.selectedRow).toBe(0);
  });

  test('JUMP_BOTTOM sets selectedRow to maxRows - 1', () => {
    const next = appReducer(state, { type: 'JUMP_BOTTOM', maxRows: 20 });
    expect(next.selectedRow).toBe(19);
  });

  test('DRILL_IN pushes to navigation stack', () => {
    const next = appReducer(state, {
      type: 'DRILL_IN',
      resourceKind: 'Deployment',
      resourceName: 'api-gateway',
    });
    expect(next.navigationStack).toHaveLength(1);
    expect(next.navigationStack[0].resourceName).toBe('api-gateway');
    expect(next.selectedRow).toBe(0);
  });

  test('DRILL_OUT pops navigation stack', () => {
    const s: AppState = {
      ...state,
      navigationStack: [
        { resourceKind: 'Deployment', resourceName: 'api-gw', subTab: 0 },
      ],
    };
    const next = appReducer(s, { type: 'DRILL_OUT' });
    expect(next.navigationStack).toHaveLength(0);
    expect(next.selectedRow).toBe(0);
  });

  test('SET_MODE changes input mode', () => {
    const next = appReducer(state, { type: 'SET_MODE', mode: 'input' });
    expect(next.mode).toBe('input');
  });

  test('OPEN_OVERLAY sets mode and overlayType', () => {
    const next = appReducer(state, { type: 'OPEN_OVERLAY', overlayType: 'namespace' });
    expect(next.mode).toBe('overlay');
    expect(next.overlayType).toBe('namespace');
  });

  test('CLOSE_OVERLAY returns to normal mode', () => {
    const s: AppState = { ...state, mode: 'overlay', overlayType: 'help' };
    const next = appReducer(s, { type: 'CLOSE_OVERLAY' });
    expect(next.mode).toBe('normal');
    expect(next.overlayType).toBeNull();
  });

  test('SET_NAMESPACE changes namespace and resets navigation', () => {
    const s: AppState = {
      ...state,
      currentNamespace: 'default',
      navigationStack: [{ resourceKind: 'Deployment', resourceName: 'x', subTab: 0 }],
      selectedRow: 5,
    };
    const next = appReducer(s, { type: 'SET_NAMESPACE', namespace: 'production' });
    expect(next.currentNamespace).toBe('production');
    expect(next.navigationStack).toHaveLength(0);
    expect(next.selectedRow).toBe(0);
  });

  test('OPEN_PANEL sets panelType and mode', () => {
    const next = appReducer(state, { type: 'OPEN_PANEL', panelType: 'logs' });
    expect(next.panelType).toBe('logs');
    expect(next.mode).toBe('panel');
    expect(next.panelFocused).toBe(true);
  });

  test('CLOSE_PANEL clears panel and returns to normal', () => {
    const s: AppState = { ...state, panelType: 'logs', mode: 'panel', panelFocused: true };
    const next = appReducer(s, { type: 'CLOSE_PANEL' });
    expect(next.panelType).toBeNull();
    expect(next.mode).toBe('normal');
    expect(next.panelFocused).toBe(false);
  });

  test('ADD_AI_EXCHANGE appends and caps at 5', () => {
    const s: AppState = {
      ...state,
      aiHistory: Array.from({ length: 5 }, (_, i) => ({
        question: `q${i}`,
        answer: `a${i}`,
      })),
    };
    const next = appReducer(s, {
      type: 'ADD_AI_EXCHANGE',
      question: 'q5',
      answer: 'a5',
    });
    expect(next.aiHistory).toHaveLength(5);
    expect(next.aiHistory[0].question).toBe('q1'); // oldest dropped
    expect(next.aiHistory[4].question).toBe('q5');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/state.test.ts`
Expected: FAIL — `Cannot find module '../src/state.js'`

- [ ] **Step 3: Implement state reducer**

```typescript
// src/state.ts
import type { AppState, InputMode, OverlayType, PanelType, NavigationEntry, AiExchange } from './types.js';
import { AI_MAX_HISTORY } from './constants.js';

export const initialState: AppState = {
  currentContext: '',
  currentNamespace: 'default',
  navigationStack: [],
  activeTab: 0,
  selectedRow: 0,
  mode: 'normal',
  overlayType: null,
  panelType: null,
  panelFocused: false,
  aiAvailable: false,
  aiHistory: [],
  filterText: '',
  statusMessage: null,
  lastRefresh: null,
  error: null,
};

export type AppAction =
  | { type: 'SET_TAB'; tab: number }
  | { type: 'NAVIGATE_DOWN'; maxRows: number }
  | { type: 'NAVIGATE_UP' }
  | { type: 'JUMP_TOP' }
  | { type: 'JUMP_BOTTOM'; maxRows: number }
  | { type: 'DRILL_IN'; resourceKind: string; resourceName: string }
  | { type: 'DRILL_OUT' }
  | { type: 'SET_SUB_TAB'; subTab: number }
  | { type: 'SET_MODE'; mode: InputMode }
  | { type: 'OPEN_OVERLAY'; overlayType: OverlayType }
  | { type: 'CLOSE_OVERLAY' }
  | { type: 'SET_NAMESPACE'; namespace: string }
  | { type: 'SET_CONTEXT'; context: string }
  | { type: 'OPEN_PANEL'; panelType: PanelType }
  | { type: 'CLOSE_PANEL' }
  | { type: 'TOGGLE_PANEL_FOCUS' }
  | { type: 'SET_FILTER'; text: string }
  | { type: 'CLEAR_FILTER' }
  | { type: 'SET_STATUS'; message: string | null }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'SET_LAST_REFRESH'; timestamp: number }
  | { type: 'SET_AI_AVAILABLE'; available: boolean }
  | { type: 'ADD_AI_EXCHANGE'; question: string; answer: string }
  | { type: 'CLEAR_AI_HISTORY' };

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_TAB':
      return { ...state, activeTab: action.tab, selectedRow: 0, filterText: '' };

    case 'NAVIGATE_DOWN':
      return {
        ...state,
        selectedRow: Math.min(state.selectedRow + 1, action.maxRows - 1),
      };

    case 'NAVIGATE_UP':
      return {
        ...state,
        selectedRow: Math.max(state.selectedRow - 1, 0),
      };

    case 'JUMP_TOP':
      return { ...state, selectedRow: 0 };

    case 'JUMP_BOTTOM':
      return { ...state, selectedRow: Math.max(action.maxRows - 1, 0) };

    case 'DRILL_IN': {
      const entry: NavigationEntry = {
        resourceKind: action.resourceKind,
        resourceName: action.resourceName,
        subTab: 0,
      };
      return {
        ...state,
        navigationStack: [...state.navigationStack, entry],
        selectedRow: 0,
      };
    }

    case 'DRILL_OUT': {
      if (state.navigationStack.length === 0) return state;
      return {
        ...state,
        navigationStack: state.navigationStack.slice(0, -1),
        selectedRow: 0,
      };
    }

    case 'SET_SUB_TAB': {
      if (state.navigationStack.length === 0) return state;
      const stack = [...state.navigationStack];
      stack[stack.length - 1] = { ...stack[stack.length - 1], subTab: action.subTab };
      return { ...state, navigationStack: stack, selectedRow: 0 };
    }

    case 'SET_MODE':
      return { ...state, mode: action.mode };

    case 'OPEN_OVERLAY':
      return { ...state, mode: 'overlay', overlayType: action.overlayType };

    case 'CLOSE_OVERLAY':
      return { ...state, mode: 'normal', overlayType: null };

    case 'SET_NAMESPACE':
      return {
        ...state,
        currentNamespace: action.namespace,
        navigationStack: [],
        selectedRow: 0,
        filterText: '',
        mode: 'normal',
        overlayType: null,
      };

    case 'SET_CONTEXT':
      return {
        ...state,
        currentContext: action.context,
        currentNamespace: 'default',
        navigationStack: [],
        selectedRow: 0,
        activeTab: 0,
      };

    case 'OPEN_PANEL':
      return {
        ...state,
        panelType: action.panelType,
        mode: 'panel',
        panelFocused: true,
      };

    case 'CLOSE_PANEL':
      return {
        ...state,
        panelType: null,
        mode: 'normal',
        panelFocused: false,
      };

    case 'TOGGLE_PANEL_FOCUS':
      return { ...state, panelFocused: !state.panelFocused };

    case 'SET_FILTER':
      return { ...state, filterText: action.text };

    case 'CLEAR_FILTER':
      return { ...state, filterText: '', mode: 'normal' };

    case 'SET_STATUS':
      return { ...state, statusMessage: action.message };

    case 'SET_ERROR':
      return { ...state, error: action.error };

    case 'SET_LAST_REFRESH':
      return { ...state, lastRefresh: action.timestamp };

    case 'SET_AI_AVAILABLE':
      return { ...state, aiAvailable: action.available };

    case 'ADD_AI_EXCHANGE': {
      const history = [...state.aiHistory, { question: action.question, answer: action.answer }];
      return {
        ...state,
        aiHistory: history.length > AI_MAX_HISTORY
          ? history.slice(history.length - AI_MAX_HISTORY)
          : history,
      };
    }

    case 'CLEAR_AI_HISTORY':
      return { ...state, aiHistory: [] };

    default:
      return state;
  }
}
```

- [ ] **Step 4: Create the context hook**

```typescript
// src/hooks/use-app-state.ts
import { createContext, useContext } from 'react';
import type { AppState } from '../types.js';
import type { AppAction } from '../state.js';

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppContext.Provider');
  }
  return ctx;
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx jest tests/state.test.ts`
Expected: All tests PASS

- [ ] **Step 6: Commit**

```bash
git add src/state.ts src/hooks/use-app-state.ts tests/state.test.ts
git commit -m "feat: add state reducer with full action set and tests"
```

---

### Task 4: Kubernetes Service Layer

**Files:**
- Create: `src/services/kube-client.ts`
- Test: `tests/services/kube-client.test.ts`

- [ ] **Step 1: Write failing tests for kube client**

```typescript
// tests/services/kube-client.test.ts
import { KubeClient } from '../../src/services/kube-client.js';

// Mock @kubernetes/client-node
jest.mock('@kubernetes/client-node', () => {
  const mockCoreV1Api = {
    listNamespacedPod: jest.fn().mockResolvedValue({
      items: [
        {
          metadata: { name: 'nginx-abc123', namespace: 'default', creationTimestamp: new Date('2026-03-17T00:00:00Z') },
          status: {
            phase: 'Running',
            containerStatuses: [{ name: 'nginx', ready: true, restartCount: 0 }],
          },
          spec: { nodeName: 'minikube' },
        },
      ],
    }),
    listNamespacedConfigMap: jest.fn().mockResolvedValue({
      items: [
        {
          metadata: { name: 'app-config', namespace: 'default', creationTimestamp: new Date('2026-03-10T00:00:00Z') },
          data: { ENV: 'dev', LOG_LEVEL: 'info' },
        },
      ],
    }),
    listNode: jest.fn().mockResolvedValue({
      items: [
        {
          metadata: { name: 'minikube', creationTimestamp: new Date('2026-01-01T00:00:00Z') },
          status: {
            conditions: [{ type: 'Ready', status: 'True' }],
          },
          metadata: { name: 'minikube', creationTimestamp: new Date('2026-01-01T00:00:00Z'), labels: { 'node-role.kubernetes.io/control-plane': '' } },
          status: {
            conditions: [{ type: 'Ready', status: 'True' }],
            nodeInfo: { kubeletVersion: 'v1.30.0' },
          },
        },
      ],
    }),
  };

  const mockAppsV1Api = {
    listNamespacedDeployment: jest.fn().mockResolvedValue({
      items: [
        {
          metadata: { name: 'nginx', namespace: 'default', creationTimestamp: new Date('2026-03-17T00:00:00Z') },
          status: { readyReplicas: 3, replicas: 3, updatedReplicas: 3, availableReplicas: 3 },
          spec: { selector: { matchLabels: { app: 'nginx' } } },
        },
      ],
    }),
  };

  return {
    KubeConfig: jest.fn().mockImplementation(() => ({
      loadFromDefault: jest.fn(),
      makeApiClient: jest.fn((api: any) => {
        if (api.name === 'CoreV1Api') return mockCoreV1Api;
        if (api.name === 'AppsV1Api') return mockAppsV1Api;
        return {};
      }),
      getContexts: jest.fn().mockReturnValue([
        { name: 'minikube', cluster: 'minikube', user: 'minikube' },
        { name: 'production', cluster: 'prod-cluster', user: 'admin' },
      ]),
      getCurrentContext: jest.fn().mockReturnValue('minikube'),
      setCurrentContext: jest.fn(),
    })),
    CoreV1Api: { name: 'CoreV1Api' },
    AppsV1Api: { name: 'AppsV1Api' },
  };
});

describe('KubeClient', () => {
  let client: KubeClient;

  beforeEach(() => {
    client = new KubeClient();
  });

  test('getContexts returns available contexts', () => {
    const contexts = client.getContexts();
    expect(contexts).toHaveLength(2);
    expect(contexts[0].name).toBe('minikube');
    expect(contexts[0].isCurrent).toBe(true);
    expect(contexts[1].name).toBe('production');
    expect(contexts[1].isCurrent).toBe(false);
  });

  test('listResources for pods returns formatted rows', async () => {
    const rows = await client.listResources('pods', 'default');
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('nginx-abc123');
    expect(rows[0].cells.status).toBe('Running');
  });

  test('listResources for deployments returns formatted rows', async () => {
    const rows = await client.listResources('deployments', 'default');
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('nginx');
    expect(rows[0].cells.ready).toBe('3/3');
  });

  test('listResources for configmaps returns data count', async () => {
    const rows = await client.listResources('configmaps', 'default');
    expect(rows).toHaveLength(1);
    expect(rows[0].cells.dataCount).toBe('2');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/services/kube-client.test.ts`
Expected: FAIL — `Cannot find module '../../src/services/kube-client.js'`

- [ ] **Step 3: Implement KubeClient**

```typescript
// src/services/kube-client.ts
import * as k8s from '@kubernetes/client-node';
import type { KubeContext, ResourceRow } from '../types.js';

export class KubeClient {
  private kc: k8s.KubeConfig;
  private coreApi: k8s.CoreV1Api;
  private appsApi: k8s.AppsV1Api;

  constructor() {
    this.kc = new k8s.KubeConfig();
    this.kc.loadFromDefault();
    this.coreApi = this.kc.makeApiClient(k8s.CoreV1Api);
    this.appsApi = this.kc.makeApiClient(k8s.AppsV1Api);
  }

  getContexts(): KubeContext[] {
    const current = this.kc.getCurrentContext();
    return this.kc.getContexts().map((ctx) => ({
      name: ctx.name,
      cluster: ctx.cluster,
      user: ctx.user,
      isCurrent: ctx.name === current,
    }));
  }

  setContext(name: string): void {
    this.kc.setCurrentContext(name);
    this.coreApi = this.kc.makeApiClient(k8s.CoreV1Api);
    this.appsApi = this.kc.makeApiClient(k8s.AppsV1Api);
  }

  async listResources(resourceType: string, namespace: string): Promise<ResourceRow[]> {
    switch (resourceType) {
      case 'deployments':
        return this.listDeployments(namespace);
      case 'statefulsets':
        return this.listStatefulSets(namespace);
      case 'pods':
        return this.listPods(namespace);
      case 'services':
        return this.listServices(namespace);
      case 'configmaps':
        return this.listConfigMaps(namespace);
      case 'secrets':
        return this.listSecrets(namespace);
      case 'events':
        return this.listEvents(namespace);
      case 'nodes':
        return this.listNodes();
      default:
        return [];
    }
  }

  async getNamespaces(): Promise<string[]> {
    const res = await this.coreApi.listNamespace();
    return res.items.map((ns) => ns.metadata?.name ?? '').filter(Boolean);
  }

  private async listDeployments(namespace: string): Promise<ResourceRow[]> {
    const res = await this.appsApi.listNamespacedDeployment({ namespace });
    return res.items.map((d) => ({
      name: d.metadata?.name ?? '',
      namespace,
      raw: d,
      cells: {
        name: d.metadata?.name ?? '',
        ready: `${d.status?.readyReplicas ?? 0}/${d.status?.replicas ?? 0}`,
        upToDate: String(d.status?.updatedReplicas ?? 0),
        available: String(d.status?.availableReplicas ?? 0),
        age: formatAge(d.metadata?.creationTimestamp),
      },
    }));
  }

  private async listStatefulSets(namespace: string): Promise<ResourceRow[]> {
    const res = await this.appsApi.listNamespacedStatefulSet({ namespace });
    return res.items.map((s) => ({
      name: s.metadata?.name ?? '',
      namespace,
      raw: s,
      cells: {
        name: s.metadata?.name ?? '',
        ready: `${s.status?.readyReplicas ?? 0}/${s.status?.replicas ?? 0}`,
        age: formatAge(s.metadata?.creationTimestamp),
      },
    }));
  }

  private async listPods(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedPod({ namespace });
    return res.items.map((p) => {
      const containers = p.status?.containerStatuses ?? [];
      const readyCount = containers.filter((c) => c.ready).length;
      const totalCount = containers.length;
      const restarts = containers.reduce((sum, c) => sum + (c.restartCount ?? 0), 0);
      return {
        name: p.metadata?.name ?? '',
        namespace,
        raw: p,
        cells: {
          name: p.metadata?.name ?? '',
          ready: `${readyCount}/${totalCount}`,
          status: p.status?.phase ?? 'Unknown',
          restarts: String(restarts),
          age: formatAge(p.metadata?.creationTimestamp),
          node: p.spec?.nodeName ?? '',
        },
      };
    });
  }

  private async listServices(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedService({ namespace });
    return res.items.map((s) => ({
      name: s.metadata?.name ?? '',
      namespace,
      raw: s,
      cells: {
        name: s.metadata?.name ?? '',
        type: s.spec?.type ?? '',
        clusterIP: s.spec?.clusterIP ?? '',
        ports: (s.spec?.ports ?? []).map((p) => `${p.port}/${p.protocol}`).join(', '),
        age: formatAge(s.metadata?.creationTimestamp),
      },
    }));
  }

  private async listConfigMaps(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedConfigMap({ namespace });
    return res.items.map((c) => ({
      name: c.metadata?.name ?? '',
      namespace,
      raw: c,
      cells: {
        name: c.metadata?.name ?? '',
        dataCount: String(Object.keys(c.data ?? {}).length),
        age: formatAge(c.metadata?.creationTimestamp),
      },
    }));
  }

  private async listSecrets(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedSecret({ namespace });
    return res.items.map((s) => ({
      name: s.metadata?.name ?? '',
      namespace,
      raw: s,
      cells: {
        name: s.metadata?.name ?? '',
        type: s.type ?? '',
        dataCount: String(Object.keys(s.data ?? {}).length),
        age: formatAge(s.metadata?.creationTimestamp),
      },
    }));
  }

  private async listEvents(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedEvent({ namespace });
    return res.items.map((e) => ({
      name: e.metadata?.name ?? '',
      namespace,
      raw: e,
      cells: {
        type: e.type ?? '',
        reason: e.reason ?? '',
        object: `${e.involvedObject?.kind ?? ''}/${e.involvedObject?.name ?? ''}`,
        message: e.message ?? '',
        age: formatAge(e.metadata?.creationTimestamp),
      },
    }));
  }

  private async listNodes(): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNode();
    return res.items.map((n) => {
      const ready = n.status?.conditions?.find((c) => c.type === 'Ready');
      const roles = Object.keys(n.metadata?.labels ?? {})
        .filter((l) => l.startsWith('node-role.kubernetes.io/'))
        .map((l) => l.replace('node-role.kubernetes.io/', ''))
        .join(', ') || '<none>';
      return {
        name: n.metadata?.name ?? '',
        raw: n,
        cells: {
          name: n.metadata?.name ?? '',
          status: ready?.status === 'True' ? 'Ready' : 'NotReady',
          roles,
          version: n.status?.nodeInfo?.kubeletVersion ?? '',
          age: formatAge(n.metadata?.creationTimestamp),
        },
      };
    });
  }
}

function formatAge(timestamp: Date | string | undefined): string {
  if (!timestamp) return '<unknown>';
  const created = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
  const diffMs = Date.now() - created.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay}d`;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest tests/services/kube-client.test.ts`
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/kube-client.ts tests/services/kube-client.test.ts
git commit -m "feat: add KubeClient service with resource listing and tests"
```

---

### Task 5: Log Streaming Service

**Files:**
- Create: `src/services/kube-logs.ts`
- Test: `tests/services/kube-logs.test.ts`

- [ ] **Step 1: Write failing tests for log service**

```typescript
// tests/services/kube-logs.test.ts
import { KubeLogStream } from '../../src/services/kube-logs.js';
import { EventEmitter } from 'events';

// Mock child_process
jest.mock('child_process', () => ({
  spawn: jest.fn(),
}));

import { spawn } from 'child_process';
const mockSpawn = spawn as jest.MockedFunction<typeof spawn>;

function createMockProcess() {
  const proc = new EventEmitter() as any;
  proc.stdout = new EventEmitter();
  proc.stderr = new EventEmitter();
  proc.kill = jest.fn();
  proc.killed = false;
  return proc;
}

describe('KubeLogStream', () => {
  test('emits lines from kubectl logs', (done) => {
    const proc = createMockProcess();
    mockSpawn.mockReturnValue(proc as any);

    const stream = new KubeLogStream('my-pod', 'default', 'my-container');
    const lines: string[] = [];

    stream.on('line', (line: string) => {
      lines.push(line);
      if (lines.length === 2) {
        expect(lines[0]).toBe('log line 1');
        expect(lines[1]).toBe('log line 2');
        stream.stop();
        done();
      }
    });

    stream.start();

    // Simulate kubectl output
    proc.stdout.emit('data', Buffer.from('log line 1\nlog line 2\n'));
  });

  test('emits error on stderr', (done) => {
    const proc = createMockProcess();
    mockSpawn.mockReturnValue(proc as any);

    const stream = new KubeLogStream('bad-pod', 'default');

    stream.on('error', (err: string) => {
      expect(err).toContain('not found');
      done();
    });

    stream.start();
    proc.stderr.emit('data', Buffer.from('Error: pod not found\n'));
  });

  test('stop kills the process', () => {
    const proc = createMockProcess();
    mockSpawn.mockReturnValue(proc as any);

    const stream = new KubeLogStream('my-pod', 'default');
    stream.start();
    stream.stop();

    expect(proc.kill).toHaveBeenCalled();
  });

  test('start with previous flag uses --previous', () => {
    const proc = createMockProcess();
    mockSpawn.mockReturnValue(proc as any);

    const stream = new KubeLogStream('crash-pod', 'default', 'main');
    stream.start({ previous: true });

    expect(mockSpawn).toHaveBeenCalledWith(
      'kubectl',
      expect.arrayContaining(['--previous']),
      expect.any(Object),
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/services/kube-logs.test.ts`
Expected: FAIL — cannot find module

- [ ] **Step 3: Implement KubeLogStream**

```typescript
// src/services/kube-logs.ts
import { spawn, type ChildProcess } from 'child_process';
import { EventEmitter } from 'events';

export interface LogStreamOptions {
  previous?: boolean;
  tailLines?: number;
}

export class KubeLogStream extends EventEmitter {
  private pod: string;
  private namespace: string;
  private container?: string;
  private process: ChildProcess | null = null;
  private buffer = '';

  constructor(pod: string, namespace: string, container?: string) {
    super();
    this.pod = pod;
    this.namespace = namespace;
    this.container = container;
  }

  start(options: LogStreamOptions = {}): void {
    this.stop();

    const args = ['logs', '-f', this.pod, '-n', this.namespace];
    if (this.container) {
      args.push('-c', this.container);
    }
    if (options.previous) {
      args.push('--previous');
    }
    if (options.tailLines) {
      args.push('--tail', String(options.tailLines));
    } else {
      args.push('--tail', '100');
    }

    this.process = spawn('kubectl', args, { stdio: ['ignore', 'pipe', 'pipe'] });

    this.process.stdout?.on('data', (data: Buffer) => {
      this.buffer += data.toString();
      const lines = this.buffer.split('\n');
      this.buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line) this.emit('line', line);
      }
    });

    this.process.stderr?.on('data', (data: Buffer) => {
      this.emit('error', data.toString().trim());
    });

    this.process.on('close', (code) => {
      this.emit('close', code);
    });
  }

  stop(): void {
    if (this.process && !this.process.killed) {
      this.process.kill();
    }
    this.process = null;
    this.buffer = '';
  }

  get isRunning(): boolean {
    return this.process !== null && !this.process.killed;
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest tests/services/kube-logs.test.ts`
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/kube-logs.ts tests/services/kube-logs.test.ts
git commit -m "feat: add KubeLogStream service for tailing pod logs"
```

---

### Task 6: AI Service

**Files:**
- Create: `src/services/ai-service.ts`
- Test: `tests/services/ai-service.test.ts`

- [ ] **Step 1: Write failing tests for AI service**

```typescript
// tests/services/ai-service.test.ts
import { AiService } from '../../src/services/ai-service.js';
import { EventEmitter } from 'events';

jest.mock('child_process', () => ({
  spawn: jest.fn(),
  execSync: jest.fn(),
}));

import { spawn, execSync } from 'child_process';
const mockSpawn = spawn as jest.MockedFunction<typeof spawn>;
const mockExecSync = execSync as jest.MockedFunction<typeof execSync>;

function createMockProcess() {
  const proc = new EventEmitter() as any;
  proc.stdout = new EventEmitter();
  proc.stderr = new EventEmitter();
  proc.stdin = { write: jest.fn(), end: jest.fn() };
  proc.kill = jest.fn();
  proc.killed = false;
  return proc;
}

describe('AiService', () => {
  test('isAvailable returns true when claude is in PATH', () => {
    mockExecSync.mockReturnValue(Buffer.from('/usr/local/bin/claude'));
    expect(AiService.isAvailable()).toBe(true);
  });

  test('isAvailable returns false when claude is not in PATH', () => {
    mockExecSync.mockImplementation(() => { throw new Error('not found'); });
    expect(AiService.isAvailable()).toBe(false);
  });

  test('buildPrompt assembles describe output and question', () => {
    const prompt = AiService.buildPrompt('Description here', 'Why is it failing?', []);
    expect(prompt).toContain('Description here');
    expect(prompt).toContain('Why is it failing?');
  });

  test('buildPrompt includes history', () => {
    const history = [{ question: 'What is this?', answer: 'A deployment.' }];
    const prompt = AiService.buildPrompt('desc', 'Follow up?', history);
    expect(prompt).toContain('What is this?');
    expect(prompt).toContain('A deployment.');
    expect(prompt).toContain('Follow up?');
  });

  test('buildPrompt truncates describe output beyond 8KB', () => {
    const longDesc = 'x'.repeat(10_000);
    const prompt = AiService.buildPrompt(longDesc, 'question', []);
    // Should be truncated: total describe portion <= 8KB
    expect(prompt.length).toBeLessThan(longDesc.length + 200);
  });

  test('ask streams response chunks', (done) => {
    const proc = createMockProcess();
    mockSpawn.mockReturnValue(proc as any);

    const ai = new AiService();
    const chunks: string[] = [];

    ai.on('chunk', (text: string) => chunks.push(text));
    ai.on('done', () => {
      expect(chunks.join('')).toBe('Hello world');
      done();
    });

    ai.ask('prompt text');

    // Simulate claude response
    proc.stdout.emit('data', Buffer.from('Hello '));
    proc.stdout.emit('data', Buffer.from('world'));
    proc.emit('close', 0);
  });

  test('ask emits error on non-zero exit', (done) => {
    const proc = createMockProcess();
    mockSpawn.mockReturnValue(proc as any);

    const ai = new AiService();

    ai.on('error', (err: string) => {
      expect(err).toContain('auth failed');
      done();
    });

    ai.ask('prompt');

    proc.stderr.emit('data', Buffer.from('auth failed'));
    proc.emit('close', 1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/services/ai-service.test.ts`
Expected: FAIL — cannot find module

- [ ] **Step 3: Implement AiService**

```typescript
// src/services/ai-service.ts
import { spawn, execSync, type ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import { AI_MAX_DESCRIBE_SIZE, AI_TIMEOUT_MS } from '../constants.js';
import type { AiExchange } from '../types.js';

export class AiService extends EventEmitter {
  private process: ChildProcess | null = null;
  private timeout: ReturnType<typeof setTimeout> | null = null;

  static isAvailable(): boolean {
    try {
      execSync('which claude', { stdio: 'pipe' });
      return true;
    } catch {
      return false;
    }
  }

  static buildPrompt(describeOutput: string, question: string, history: AiExchange[]): string {
    // Truncate describe output to 8KB (keep tail — most recent events/conditions)
    let desc = describeOutput;
    if (Buffer.byteLength(desc) > AI_MAX_DESCRIBE_SIZE) {
      const bytes = Buffer.from(desc);
      desc = bytes.subarray(bytes.length - AI_MAX_DESCRIBE_SIZE).toString('utf-8');
      desc = '...(truncated)\n' + desc;
    }

    const parts: string[] = [];
    parts.push(`Given this Kubernetes resource:\n\n${desc}`);

    if (history.length > 0) {
      parts.push('\nPrevious conversation:');
      for (const exchange of history) {
        parts.push(`\nQ: ${exchange.question}\nA: ${exchange.answer}`);
      }
    }

    parts.push(`\nQuestion: ${question}`);
    return parts.join('\n');
  }

  ask(prompt: string): void {
    this.cancel();

    this.process = spawn('claude', ['-p'], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stderr = '';

    this.process.stdout?.on('data', (data: Buffer) => {
      this.emit('chunk', data.toString());
    });

    this.process.stderr?.on('data', (data: Buffer) => {
      stderr += data.toString();
    });

    this.process.on('close', (code) => {
      this.clearTimeout();
      if (code !== 0 && stderr) {
        this.emit('error', `AI error: ${stderr.trim()}`);
      } else {
        this.emit('done');
      }
    });

    // Write prompt to stdin and close
    this.process.stdin?.write(prompt);
    this.process.stdin?.end();

    // Timeout
    this.timeout = setTimeout(() => {
      if (this.process && !this.process.killed) {
        this.process.kill();
        this.emit('error', 'Request timed out');
      }
    }, AI_TIMEOUT_MS);
  }

  cancel(): void {
    this.clearTimeout();
    if (this.process && !this.process.killed) {
      this.process.kill();
    }
    this.process = null;
  }

  private clearTimeout(): void {
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest tests/services/ai-service.test.ts`
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/ai-service.ts tests/services/ai-service.test.ts
git commit -m "feat: add AiService for claude -p integration with tests"
```

---

### Task 7: Clipboard Service

**Files:**
- Create: `src/services/clipboard.ts`

- [ ] **Step 1: Create clipboard wrapper**

```typescript
// src/services/clipboard.ts
import { execSync } from 'child_process';

export function copyToClipboard(text: string): boolean {
  try {
    // macOS
    if (process.platform === 'darwin') {
      execSync('pbcopy', { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
      return true;
    }
    // Linux (X11 or Wayland)
    if (process.platform === 'linux') {
      try {
        execSync('xclip -selection clipboard', { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
        return true;
      } catch {
        execSync('xsel --clipboard --input', { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}
```

Note: Replaced `clipboardy` dependency with native clipboard to avoid extra dependency. Remove `clipboardy` from `package.json` dependencies.

- [ ] **Step 2: Commit**

```bash
git add src/services/clipboard.ts
git commit -m "feat: add cross-platform clipboard service"
```

---

### Task 8: Core UI Components — TabBar, Breadcrumb, StatusBar

**Files:**
- Create: `src/components/tab-bar.tsx`
- Create: `src/components/breadcrumb.tsx`
- Create: `src/components/status-bar.tsx`
- Test: `tests/components/tab-bar.test.tsx`

- [ ] **Step 1: Write failing test for TabBar**

```typescript
// tests/components/tab-bar.test.tsx
import React from 'react';
import { render } from 'ink-testing-library';
import { TabBar } from '../../src/components/tab-bar.js';

describe('TabBar', () => {
  const tabs = [
    { label: 'Deploy', shortLabel: 'Deploy' },
    { label: 'Pods', shortLabel: 'Pods' },
    { label: 'Services', shortLabel: 'Svc' },
  ];

  test('renders all tabs with number keys', () => {
    const { lastFrame } = render(<TabBar tabs={tabs} activeIndex={0} />);
    const output = lastFrame() ?? '';
    expect(output).toContain('1');
    expect(output).toContain('Deploy');
    expect(output).toContain('2');
    expect(output).toContain('Pods');
    expect(output).toContain('3');
    expect(output).toContain('Svc');
  });

  test('highlights active tab', () => {
    const { lastFrame } = render(<TabBar tabs={tabs} activeIndex={1} />);
    const output = lastFrame() ?? '';
    // Active tab should be visually distinct — we just verify it renders
    expect(output).toContain('Pods');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/components/tab-bar.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement TabBar**

```tsx
// src/components/tab-bar.tsx
import React from 'react';
import { Box, Text } from 'ink';

interface TabBarProps {
  tabs: { label: string; shortLabel: string }[];
  activeIndex: number;
}

export function TabBar({ tabs, activeIndex }: TabBarProps) {
  return (
    <Box flexDirection="row" gap={1}>
      {tabs.map((tab, i) => {
        const isActive = i === activeIndex;
        return (
          <Box key={tab.label}>
            <Text color={isActive ? 'cyan' : 'gray'} bold={isActive}>
              {isActive ? '▸' : ' '}{i + 1} {tab.shortLabel}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}
```

- [ ] **Step 4: Run TabBar test**

Run: `npx jest tests/components/tab-bar.test.tsx`
Expected: PASS

- [ ] **Step 5: Implement Breadcrumb**

```tsx
// src/components/breadcrumb.tsx
import React from 'react';
import { Box, Text } from 'ink';
import type { NavigationEntry } from '../types.js';

interface BreadcrumbProps {
  context: string;
  namespace: string;
  activeTabLabel: string;
  navigationStack: NavigationEntry[];
}

export function Breadcrumb({ context, namespace, activeTabLabel, navigationStack }: BreadcrumbProps) {
  const parts = [context, namespace];

  if (navigationStack.length === 0) {
    parts.push(activeTabLabel);
  } else {
    parts.push(activeTabLabel); // resource type
    for (const entry of navigationStack) {
      parts.push(entry.resourceName);
    }
  }

  return (
    <Box>
      <Text bold color="cyan">kdash</Text>
      {parts.map((part, i) => (
        <React.Fragment key={i}>
          <Text color="gray"> {'>'} </Text>
          <Text color={i === parts.length - 1 ? 'white' : 'gray'}>{part}</Text>
        </React.Fragment>
      ))}
    </Box>
  );
}
```

- [ ] **Step 6: Implement StatusBar**

```tsx
// src/components/status-bar.tsx
import React from 'react';
import { Box, Text } from 'ink';
import type { InputMode } from '../types.js';

interface StatusBarProps {
  mode: InputMode;
  statusMessage: string | null;
  lastRefresh: number | null;
  error: string | null;
  panelType: string | null;
}

export function StatusBar({ mode, statusMessage, lastRefresh, error, panelType }: StatusBarProps) {
  if (error) {
    return (
      <Box>
        <Text color="red" bold>Error: {error}</Text>
      </Box>
    );
  }

  if (statusMessage) {
    return (
      <Box>
        <Text color="yellow">{statusMessage}</Text>
      </Box>
    );
  }

  const hints: Record<InputMode, string> = {
    normal: panelType
      ? '[Tab] switch pane  [f] fullscreen  [Esc] close  [/] filter'
      : '[j/k] nav  [Enter] drill  [1-8] tab  [n] namespace  [a] AI  [l] logs  [y] cmds  [?] help  [q] quit',
    input: '[Enter] submit  [Esc] cancel',
    panel: '[j/k] scroll  [g/G] top/bottom  [f] fullscreen  [Esc] close  [Tab] switch pane',
    overlay: '[j/k] navigate  [Enter] select  [Esc] close',
  };

  return (
    <Box justifyContent="space-between">
      <Text color="gray">{hints[mode]}</Text>
      {lastRefresh && (
        <Text color="gray" dimColor>
          {new Date(lastRefresh).toLocaleTimeString()}
        </Text>
      )}
    </Box>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add src/components/tab-bar.tsx src/components/breadcrumb.tsx src/components/status-bar.tsx tests/components/tab-bar.test.tsx
git commit -m "feat: add TabBar, Breadcrumb, and StatusBar components"
```

---

### Task 9: Core UI Components — ScrollableTable

**Files:**
- Create: `src/components/scrollable-table.tsx`
- Test: `tests/components/scrollable-table.test.tsx`

- [ ] **Step 1: Write failing tests**

```typescript
// tests/components/scrollable-table.test.tsx
import React from 'react';
import { render } from 'ink-testing-library';
import { ScrollableTable } from '../../src/components/scrollable-table.js';
import type { ResourceColumn, ResourceRow } from '../../src/types.js';

const columns: ResourceColumn[] = [
  { key: 'name', label: 'NAME' },
  { key: 'status', label: 'STATUS' },
];

const rows: ResourceRow[] = [
  { name: 'pod-a', raw: {}, cells: { name: 'pod-a', status: 'Running' } },
  { name: 'pod-b', raw: {}, cells: { name: 'pod-b', status: 'Pending' } },
  { name: 'pod-c', raw: {}, cells: { name: 'pod-c', status: 'Failed' } },
];

describe('ScrollableTable', () => {
  test('renders column headers', () => {
    const { lastFrame } = render(
      <ScrollableTable columns={columns} rows={rows} selectedIndex={0} viewportHeight={10} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('NAME');
    expect(output).toContain('STATUS');
  });

  test('renders all rows within viewport', () => {
    const { lastFrame } = render(
      <ScrollableTable columns={columns} rows={rows} selectedIndex={0} viewportHeight={10} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('pod-a');
    expect(output).toContain('pod-b');
    expect(output).toContain('pod-c');
  });

  test('highlights selected row', () => {
    const { lastFrame } = render(
      <ScrollableTable columns={columns} rows={rows} selectedIndex={1} viewportHeight={10} />
    );
    const output = lastFrame() ?? '';
    // Selected row (pod-b) should contain the selection indicator
    expect(output).toContain('pod-b');
  });

  test('shows empty message when no rows', () => {
    const { lastFrame } = render(
      <ScrollableTable columns={columns} rows={[]} selectedIndex={0} viewportHeight={10} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('No resources found');
  });

  test('filters rows by filterText', () => {
    const { lastFrame } = render(
      <ScrollableTable columns={columns} rows={rows} selectedIndex={0} viewportHeight={10} filterText="pod-a" />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('pod-a');
    expect(output).not.toContain('pod-b');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/components/scrollable-table.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement ScrollableTable with virtual scrolling**

```tsx
// src/components/scrollable-table.tsx
import React, { useMemo } from 'react';
import { Box, Text } from 'ink';
import type { ResourceColumn, ResourceRow } from '../types.js';

interface ScrollableTableProps {
  columns: ResourceColumn[];
  rows: ResourceRow[];
  selectedIndex: number;
  viewportHeight: number;
  filterText?: string;
}

export function ScrollableTable({
  columns,
  rows,
  selectedIndex,
  viewportHeight,
  filterText,
}: ScrollableTableProps) {
  // Filter rows
  const filteredRows = useMemo(() => {
    if (!filterText) return rows;
    const lower = filterText.toLowerCase();
    return rows.filter((row) =>
      Object.values(row.cells).some((v) => v.toLowerCase().includes(lower))
    );
  }, [rows, filterText]);

  // Calculate viewport window
  const maxVisible = Math.max(viewportHeight - 1, 1); // -1 for header
  const clampedSelected = Math.min(selectedIndex, filteredRows.length - 1);

  let startIndex = 0;
  if (clampedSelected >= startIndex + maxVisible) {
    startIndex = clampedSelected - maxVisible + 1;
  }
  // Keep selected row visible
  if (clampedSelected < startIndex) {
    startIndex = clampedSelected;
  }

  const visibleRows = filteredRows.slice(startIndex, startIndex + maxVisible);

  // Calculate column widths from data
  const colWidths = columns.map((col) => {
    const maxDataWidth = Math.max(
      col.label.length,
      ...filteredRows.map((r) => (r.cells[col.key] ?? '').length),
    );
    return col.width ?? Math.min(maxDataWidth + 2, 40);
  });

  if (filteredRows.length === 0) {
    return (
      <Box flexDirection="column">
        <HeaderRow columns={columns} widths={colWidths} />
        <Box paddingTop={1}>
          <Text color="gray">{filterText ? 'No matches' : 'No resources found'}</Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      <HeaderRow columns={columns} widths={colWidths} />
      {visibleRows.map((row, i) => {
        const absoluteIndex = startIndex + i;
        const isSelected = absoluteIndex === clampedSelected;
        return (
          <Box key={row.name} flexDirection="row">
            <Text color={isSelected ? 'cyan' : 'white'} bold={isSelected}>
              {isSelected ? '▸ ' : '  '}
            </Text>
            {columns.map((col, ci) => (
              <Box key={col.key} width={colWidths[ci]}>
                <Text
                  color={isSelected ? 'cyan' : cellColor(col.key, row.cells[col.key] ?? '')}
                  bold={isSelected}
                >
                  {(row.cells[col.key] ?? '').slice(0, colWidths[ci] - 1)}
                </Text>
              </Box>
            ))}
          </Box>
        );
      })}
      {filteredRows.length > maxVisible && (
        <Box>
          <Text color="gray" dimColor>
            {clampedSelected + 1}/{filteredRows.length}
          </Text>
        </Box>
      )}
    </Box>
  );
}

function HeaderRow({ columns, widths }: { columns: ResourceColumn[]; widths: number[] }) {
  return (
    <Box flexDirection="row">
      <Text>  </Text>
      {columns.map((col, i) => (
        <Box key={col.key} width={widths[i]}>
          <Text color="gray" bold>{col.label}</Text>
        </Box>
      ))}
    </Box>
  );
}

function cellColor(key: string, value: string): string | undefined {
  if (key === 'status' || key === 'ready') {
    if (value === 'Running' || value === 'Ready' || value === 'Active') return 'green';
    if (value === 'Pending' || value === 'Terminating') return 'yellow';
    if (value === 'Failed' || value === 'CrashLoopBackOff' || value === 'Error') return 'red';
    if (value.includes('/') && value.split('/')[0] === value.split('/')[1]) return 'green';
    if (value.includes('/') && value.split('/')[0] !== value.split('/')[1]) return 'red';
  }
  if (key === 'type' && value === 'Warning') return 'yellow';
  return undefined;
}
```

- [ ] **Step 4: Run tests**

Run: `npx jest tests/components/scrollable-table.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/scrollable-table.tsx tests/components/scrollable-table.test.tsx
git commit -m "feat: add ScrollableTable with virtual scrolling and filtering"
```

---

### Task 10: Core UI Components — SelectList, StreamViewer, Overlay, TextInput, SplitPanel

**Files:**
- Create: `src/components/select-list.tsx`
- Create: `src/components/stream-viewer.tsx`
- Create: `src/components/overlay.tsx`
- Create: `src/components/text-input.tsx`
- Create: `src/components/split-panel.tsx`
- Test: `tests/components/select-list.test.tsx`
- Test: `tests/components/stream-viewer.test.tsx`

- [ ] **Step 1: Write failing tests for SelectList**

```typescript
// tests/components/select-list.test.tsx
import React from 'react';
import { render } from 'ink-testing-library';
import { SelectList } from '../../src/components/select-list.js';

describe('SelectList', () => {
  const items = ['minikube', 'production', 'staging'];

  test('renders all items', () => {
    const { lastFrame } = render(
      <SelectList items={items} selectedIndex={0} onSelect={() => {}} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('minikube');
    expect(output).toContain('production');
    expect(output).toContain('staging');
  });

  test('highlights selected item', () => {
    const { lastFrame } = render(
      <SelectList items={items} selectedIndex={1} onSelect={() => {}} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('production');
  });
});
```

- [ ] **Step 2: Write failing tests for StreamViewer**

```typescript
// tests/components/stream-viewer.test.tsx
import React from 'react';
import { render } from 'ink-testing-library';
import { StreamViewer } from '../../src/components/stream-viewer.js';

describe('StreamViewer', () => {
  test('renders lines', () => {
    const lines = ['line 1', 'line 2', 'line 3'];
    const { lastFrame } = render(
      <StreamViewer lines={lines} scrollOffset={0} viewportHeight={10} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('line 1');
    expect(output).toContain('line 2');
    expect(output).toContain('line 3');
  });

  test('respects viewport height', () => {
    const lines = Array.from({ length: 20 }, (_, i) => `line ${i}`);
    const { lastFrame } = render(
      <StreamViewer lines={lines} scrollOffset={0} viewportHeight={5} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('line 0');
    expect(output).not.toContain('line 10');
  });

  test('applies scroll offset', () => {
    const lines = Array.from({ length: 20 }, (_, i) => `line ${i}`);
    const { lastFrame } = render(
      <StreamViewer lines={lines} scrollOffset={10} viewportHeight={5} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('line 10');
    expect(output).not.toContain('line 0');
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx jest tests/components/select-list.test.tsx tests/components/stream-viewer.test.tsx`
Expected: FAIL

- [ ] **Step 4: Implement SelectList**

```tsx
// src/components/select-list.tsx
import React from 'react';
import { Box, Text } from 'ink';

interface SelectListProps {
  items: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  title?: string;
}

export function SelectList({ items, selectedIndex, onSelect, title }: SelectListProps) {
  return (
    <Box flexDirection="column">
      {title && (
        <Box marginBottom={1}>
          <Text bold color="cyan">{title}</Text>
        </Box>
      )}
      {items.map((item, i) => {
        const isSelected = i === selectedIndex;
        return (
          <Box key={item}>
            <Text color={isSelected ? 'cyan' : 'white'} bold={isSelected}>
              {isSelected ? '▸ ' : '  '}{item}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}
```

- [ ] **Step 5: Implement StreamViewer**

```tsx
// src/components/stream-viewer.tsx
import React, { useMemo } from 'react';
import { Box, Text } from 'ink';

interface StreamViewerProps {
  lines: string[];
  scrollOffset: number;
  viewportHeight: number;
  title?: string;
  isLive?: boolean;
  isPaused?: boolean;
}

export function StreamViewer({
  lines,
  scrollOffset,
  viewportHeight,
  title,
  isLive,
  isPaused,
}: StreamViewerProps) {
  const visibleLines = useMemo(() => {
    const headerLines = title ? 1 : 0;
    const available = viewportHeight - headerLines;
    const start = Math.max(0, Math.min(scrollOffset, lines.length - available));
    return lines.slice(start, start + available);
  }, [lines, scrollOffset, viewportHeight, title]);

  return (
    <Box flexDirection="column">
      {title && (
        <Box justifyContent="space-between">
          <Text color="cyan" bold>{title}</Text>
          <Box gap={2}>
            {isLive && !isPaused && <Text color="red">● LIVE</Text>}
            {isPaused && <Text color="yellow">⏸ PAUSED</Text>}
            <Text color="gray" dimColor>Lines: {lines.length}</Text>
          </Box>
        </Box>
      )}
      {visibleLines.map((line, i) => (
        <Box key={i}>
          <Text>{line}</Text>
        </Box>
      ))}
    </Box>
  );
}
```

- [ ] **Step 6: Implement Overlay**

```tsx
// src/components/overlay.tsx
import React from 'react';
import { Box, Text } from 'ink';

interface OverlayProps {
  title: string;
  children: React.ReactNode;
  width?: number;
}

export function Overlay({ title, children, width }: OverlayProps) {
  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor="cyan"
      paddingX={1}
      width={width}
    >
      <Box marginBottom={1}>
        <Text bold color="cyan">{title}</Text>
        <Text color="gray"> (Esc to close)</Text>
      </Box>
      {children}
    </Box>
  );
}
```

- [ ] **Step 7: Implement TextInput wrapper**

```tsx
// src/components/text-input.tsx
import React from 'react';
import { Box, Text } from 'ink';
import InkTextInput from 'ink-text-input';

interface TextInputProps {
  prompt: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
}

export function TextInput({ prompt, value, onChange, onSubmit }: TextInputProps) {
  return (
    <Box>
      <Text color="cyan">{prompt} </Text>
      <InkTextInput value={value} onChange={onChange} onSubmit={onSubmit} />
    </Box>
  );
}
```

- [ ] **Step 8: Implement SplitPanel**

```tsx
// src/components/split-panel.tsx
import React from 'react';
import { Box } from 'ink';

interface SplitPanelProps {
  top: React.ReactNode;
  bottom: React.ReactNode;
  splitRatio?: number;  // 0-1, portion for top panel
  totalHeight: number;
  isFullscreen?: boolean;
}

export function SplitPanel({
  top,
  bottom,
  splitRatio = 0.6,
  totalHeight,
  isFullscreen,
}: SplitPanelProps) {
  if (isFullscreen) {
    return <Box flexDirection="column" height={totalHeight}>{bottom}</Box>;
  }

  const topHeight = Math.floor(totalHeight * splitRatio);
  const bottomHeight = totalHeight - topHeight;

  return (
    <Box flexDirection="column">
      <Box flexDirection="column" height={topHeight}>{top}</Box>
      <Box flexDirection="column" height={bottomHeight} borderStyle="single" borderTop borderColor="gray">
        {bottom}
      </Box>
    </Box>
  );
}
```

- [ ] **Step 9: Run tests**

Run: `npx jest tests/components/select-list.test.tsx tests/components/stream-viewer.test.tsx`
Expected: PASS

- [ ] **Step 10: Commit**

```bash
git add src/components/select-list.tsx src/components/stream-viewer.tsx src/components/overlay.tsx src/components/text-input.tsx src/components/split-panel.tsx tests/components/select-list.test.tsx tests/components/stream-viewer.test.tsx
git commit -m "feat: add SelectList, StreamViewer, Overlay, TextInput, SplitPanel components"
```

---

### Task 11: Context Picker and Namespace Picker

**Files:**
- Create: `src/components/context-picker.tsx`
- Create: `src/components/namespace-picker.tsx`

- [ ] **Step 1: Implement ContextPicker**

```tsx
// src/components/context-picker.tsx
import React, { useState, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import { SelectList } from './select-list.js';
import type { KubeContext } from '../types.js';

interface ContextPickerProps {
  contexts: KubeContext[];
  onSelect: (contextName: string) => void;
}

export function ContextPicker({ contexts, onSelect }: ContextPickerProps) {
  const currentIndex = contexts.findIndex((c) => c.isCurrent);
  const [selectedIndex, setSelectedIndex] = useState(Math.max(currentIndex, 0));

  useInput((input, key) => {
    if (key.upArrow || input === 'k') {
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (key.downArrow || input === 'j') {
      setSelectedIndex((i) => Math.min(i + 1, contexts.length - 1));
    } else if (key.return) {
      onSelect(contexts[selectedIndex].name);
    }
  });

  return (
    <Box flexDirection="column" paddingX={2} paddingY={1}>
      <Box marginBottom={1}>
        <Text bold color="cyan">kdash</Text>
        <Text color="gray"> — Select Kubernetes context</Text>
      </Box>
      <SelectList
        items={contexts.map((c) => `${c.name}${c.isCurrent ? ' (current)' : ''} — ${c.cluster}`)}
        selectedIndex={selectedIndex}
        onSelect={(i) => onSelect(contexts[i].name)}
      />
      <Box marginTop={1}>
        <Text color="gray">[j/k] navigate  [Enter] select</Text>
      </Box>
    </Box>
  );
}
```

- [ ] **Step 2: Implement NamespacePicker**

```tsx
// src/components/namespace-picker.tsx
import React, { useState, useCallback } from 'react';
import { useInput } from 'ink';
import { Overlay } from './overlay.js';
import { SelectList } from './select-list.js';

interface NamespacePickerProps {
  namespaces: string[];
  currentNamespace: string;
  onSelect: (namespace: string) => void;
  onClose: () => void;
}

export function NamespacePicker({ namespaces, currentNamespace, onSelect, onClose }: NamespacePickerProps) {
  const currentIndex = namespaces.indexOf(currentNamespace);
  const [selectedIndex, setSelectedIndex] = useState(Math.max(currentIndex, 0));

  useInput((input, key) => {
    if (key.escape) {
      onClose();
    } else if (key.upArrow || input === 'k') {
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (key.downArrow || input === 'j') {
      setSelectedIndex((i) => Math.min(i + 1, namespaces.length - 1));
    } else if (key.return) {
      onSelect(namespaces[selectedIndex]);
    }
  });

  return (
    <Overlay title="Select Namespace" width={50}>
      <SelectList
        items={namespaces.map((ns) => ns === currentNamespace ? `${ns} (current)` : ns)}
        selectedIndex={selectedIndex}
        onSelect={(i) => onSelect(namespaces[i])}
      />
    </Overlay>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/context-picker.tsx src/components/namespace-picker.tsx
git commit -m "feat: add ContextPicker and NamespacePicker components"
```

---

### Task 12: Help Overlay and Command Overlay

**Files:**
- Create: `src/components/help-overlay.tsx`
- Create: `src/components/command-overlay.tsx`

- [ ] **Step 1: Implement HelpOverlay**

```tsx
// src/components/help-overlay.tsx
import React from 'react';
import { Box, Text, useInput } from 'ink';
import { Overlay } from './overlay.js';

interface HelpOverlayProps {
  onClose: () => void;
}

const KEYBINDINGS = [
  ['1-8', 'Switch resource tab'],
  ['j/k ↑/↓', 'Navigate rows'],
  ['Enter', 'Drill into resource'],
  ['Esc', 'Go back / close panel'],
  ['g/G', 'Jump to top / bottom'],
  ['/', 'Filter current list'],
  ['n', 'Switch namespace'],
  ['l', 'View logs (pods)'],
  ['a', 'Ask AI about resource'],
  ['y', 'Copy kubectl command'],
  ['Tab', 'Switch pane focus'],
  ['f', 'Fullscreen panel'],
  ['p/P', 'Pause logs / Previous logs'],
  ['?', 'This help'],
  ['q', 'Quit'],
];

export function HelpOverlay({ onClose }: HelpOverlayProps) {
  useInput((input, key) => {
    if (key.escape || input === '?' || input === 'q') {
      onClose();
    }
  });

  return (
    <Overlay title="Keybindings" width={50}>
      {KEYBINDINGS.map(([key, desc]) => (
        <Box key={key} gap={2}>
          <Box width={14}>
            <Text color="cyan" bold>{key}</Text>
          </Box>
          <Text>{desc}</Text>
        </Box>
      ))}
    </Overlay>
  );
}
```

- [ ] **Step 2: Implement CommandOverlay**

```tsx
// src/components/command-overlay.tsx
import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { Overlay } from './overlay.js';
import { copyToClipboard } from '../services/clipboard.js';

interface CommandOverlayProps {
  resourceKind: string;
  resourceName: string;
  namespace: string;
  onClose: () => void;
  onStatus: (message: string) => void;
}

function getCommands(kind: string, name: string, ns: string): string[] {
  const nsFlag = `-n ${ns}`;
  const kindLower = kind.toLowerCase();

  const common = [
    `kubectl delete ${kindLower} ${name} ${nsFlag}`,
    `kubectl get ${kindLower} ${name} -o yaml ${nsFlag}`,
    `kubectl describe ${kindLower} ${name} ${nsFlag}`,
  ];

  switch (kind) {
    case 'Deployment':
      return [
        ...common,
        `kubectl scale deployment ${name} --replicas=<N> ${nsFlag}`,
        `kubectl rollout restart deployment ${name} ${nsFlag}`,
        `kubectl rollout status deployment ${name} ${nsFlag}`,
      ];
    case 'StatefulSet':
      return [
        ...common,
        `kubectl scale statefulset ${name} --replicas=<N> ${nsFlag}`,
        `kubectl rollout restart statefulset ${name} ${nsFlag}`,
      ];
    case 'Pod':
      return [
        ...common,
        `kubectl exec -it ${name} ${nsFlag} -- /bin/sh`,
        `kubectl port-forward ${name} <local>:<remote> ${nsFlag}`,
        `kubectl logs ${name} --tail=100 ${nsFlag}`,
      ];
    case 'Service':
      return [
        ...common,
        `kubectl port-forward svc/${name} <local>:<remote> ${nsFlag}`,
      ];
    default:
      return common;
  }
}

export function CommandOverlay({ resourceKind, resourceName, namespace, onClose, onStatus }: CommandOverlayProps) {
  const commands = getCommands(resourceKind, resourceName, namespace);

  useInput((input, key) => {
    if (key.escape) {
      onClose();
      return;
    }
    const num = parseInt(input, 10);
    if (num >= 1 && num <= commands.length) {
      const success = copyToClipboard(commands[num - 1]);
      onStatus(success ? `Copied: ${commands[num - 1]}` : 'Failed to copy to clipboard');
      onClose();
    }
  });

  return (
    <Overlay title={`kubectl commands for: ${resourceName} (${resourceKind})`} width={80}>
      {commands.map((cmd, i) => (
        <Box key={i}>
          <Text color="cyan" bold>[{i + 1}] </Text>
          <Text>{cmd}</Text>
        </Box>
      ))}
      <Box marginTop={1}>
        <Text color="gray">Press number to copy  [Esc] close</Text>
      </Box>
    </Overlay>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/help-overlay.tsx src/components/command-overlay.tsx
git commit -m "feat: add HelpOverlay and CommandOverlay components"
```

---

### Task 13: Keybinding Hook and Terminal Size Hook

**Files:**
- Create: `src/hooks/use-keybindings.ts`
- Create: `src/hooks/use-terminal-size.ts`

- [ ] **Step 1: Implement useTerminalSize**

```typescript
// src/hooks/use-terminal-size.ts
import { useState, useEffect } from 'react';
import { useStdout } from 'ink';

interface TerminalSize {
  columns: number;
  rows: number;
}

export function useTerminalSize(): TerminalSize {
  const { stdout } = useStdout();
  const [size, setSize] = useState<TerminalSize>({
    columns: stdout?.columns ?? 80,
    rows: stdout?.rows ?? 24,
  });

  useEffect(() => {
    if (!stdout) return;

    const handleResize = () => {
      setSize({ columns: stdout.columns, rows: stdout.rows });
    };

    stdout.on('resize', handleResize);
    return () => { stdout.off('resize', handleResize); };
  }, [stdout]);

  return size;
}
```

- [ ] **Step 2: Implement useKeybindings**

This hook is the central key router. It reads the current input mode from state and delegates to the appropriate handler.

```typescript
// src/hooks/use-keybindings.ts
import { useInput } from 'ink';
import { useAppState } from './use-app-state.js';
import { RESOURCE_TABS } from '../constants.js';

interface KeybindingHandlers {
  maxRows: number;
  onDrillIn: () => void;
  onOpenLogs: () => void;
  onOpenAi: () => void;
  onOpenCommands: () => void;
  onQuit: () => void;
}

export function useKeybindings(handlers: KeybindingHandlers) {
  const { state, dispatch } = useAppState();

  useInput((input, key) => {
    // Input mode: all keys go to text input component, only Esc handled here
    if (state.mode === 'input') {
      if (key.escape) {
        dispatch({ type: 'CLEAR_FILTER' });
      }
      return;
    }

    // Overlay mode: handled by overlay components directly
    if (state.mode === 'overlay') {
      return;
    }

    // Panel mode
    if (state.mode === 'panel') {
      if (key.escape) {
        dispatch({ type: 'CLOSE_PANEL' });
      } else if (key.tab) {
        dispatch({ type: 'TOGGLE_PANEL_FOCUS' });
      } else if (input === 'q') {
        dispatch({ type: 'CLOSE_PANEL' });
      }
      // Scroll keys are handled by panel components
      return;
    }

    // Normal mode
    if (key.escape) {
      if (state.navigationStack.length > 0) {
        dispatch({ type: 'DRILL_OUT' });
      }
      return;
    }

    if (input === 'q') {
      handlers.onQuit();
      return;
    }

    // Number keys for tab switching
    const num = parseInt(input, 10);
    if (num >= 1 && num <= 9) {
      if (state.navigationStack.length === 0) {
        // Top-level: switch resource tab
        if (num <= RESOURCE_TABS.length) {
          dispatch({ type: 'SET_TAB', tab: num - 1 });
        }
      } else {
        // Detail view: switch sub-tab
        const currentTab = RESOURCE_TABS[state.activeTab];
        if (currentTab && num <= currentTab.subTabs.length) {
          dispatch({ type: 'SET_SUB_TAB', subTab: num - 1 });
        }
      }
      return;
    }

    // Navigation
    if (key.downArrow || input === 'j') {
      dispatch({ type: 'NAVIGATE_DOWN', maxRows: handlers.maxRows });
    } else if (key.upArrow || input === 'k') {
      dispatch({ type: 'NAVIGATE_UP' });
    } else if (input === 'g') {
      dispatch({ type: 'JUMP_TOP' });
    } else if (input === 'G') {
      dispatch({ type: 'JUMP_BOTTOM', maxRows: handlers.maxRows });
    } else if (key.return) {
      handlers.onDrillIn();
    }

    // Actions
    if (input === '/') {
      dispatch({ type: 'SET_MODE', mode: 'input' });
    } else if (input === 'n') {
      dispatch({ type: 'OPEN_OVERLAY', overlayType: 'namespace' });
    } else if (input === '?') {
      dispatch({ type: 'OPEN_OVERLAY', overlayType: 'help' });
    } else if (input === 'l') {
      handlers.onOpenLogs();
    } else if (input === 'a') {
      handlers.onOpenAi();
    } else if (input === 'y') {
      handlers.onOpenCommands();
    } else if (key.tab && state.panelType) {
      dispatch({ type: 'TOGGLE_PANEL_FOCUS' });
    }
  });
}
```

- [ ] **Step 3: Commit**

```bash
git add src/hooks/use-keybindings.ts src/hooks/use-terminal-size.ts
git commit -m "feat: add useKeybindings and useTerminalSize hooks"
```

---

### Task 14: Resource Data Hooks

**Files:**
- Create: `src/hooks/use-kube-resources.ts`
- Create: `src/hooks/use-kube-detail.ts`

- [ ] **Step 1: Implement useKubeResources (polling hook)**

```typescript
// src/hooks/use-kube-resources.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import type { ResourceRow } from '../types.js';
import { KubeClient } from '../services/kube-client.js';
import { POLL_INTERVAL_MS } from '../constants.js';

interface UseKubeResourcesResult {
  rows: ResourceRow[];
  loading: boolean;
  error: string | null;
  lastRefresh: number | null;
}

export function useKubeResources(
  client: KubeClient,
  resourceType: string,
  namespace: string,
  isClusterScoped: boolean,
): UseKubeResourcesResult {
  const [rows, setRows] = useState<ResourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const data = await client.listResources(resourceType, namespace);
      setRows(data);
      setError(null);
      setLastRefresh(Date.now());
    } catch (err: any) {
      if (err?.statusCode === 403) {
        setError('No access (RBAC 403)');
      } else {
        setError(err?.message ?? 'Failed to fetch resources');
      }
    } finally {
      setLoading(false);
    }
  }, [client, resourceType, namespace]);

  useEffect(() => {
    setLoading(true);
    fetchData();

    intervalRef.current = setInterval(fetchData, POLL_INTERVAL_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchData]);

  return { rows, loading, error, lastRefresh };
}
```

- [ ] **Step 2: Implement useKubeDetail**

```typescript
// src/hooks/use-kube-detail.ts
import { useState, useEffect } from 'react';
import { spawn } from 'child_process';

interface UseKubeDetailResult {
  describeOutput: string;
  yamlOutput: string;
  loading: boolean;
  error: string | null;
}

export function useKubeDetail(
  kind: string,
  name: string,
  namespace: string,
): UseKubeDetailResult {
  const [describeOutput, setDescribe] = useState('');
  const [yamlOutput, setYaml] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!name) return;
    setLoading(true);

    const kindLower = kind.toLowerCase();

    // kubectl describe
    const descProc = spawn('kubectl', ['describe', kindLower, name, '-n', namespace], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let desc = '';
    descProc.stdout?.on('data', (d: Buffer) => { desc += d.toString(); });
    descProc.on('close', () => { setDescribe(desc); });

    // kubectl get -o yaml
    const yamlProc = spawn('kubectl', ['get', kindLower, name, '-o', 'yaml', '-n', namespace], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let yaml = '';
    yamlProc.stdout?.on('data', (d: Buffer) => { yaml += d.toString(); });
    yamlProc.stderr?.on('data', (d: Buffer) => { setError(d.toString().trim()); });
    yamlProc.on('close', () => {
      setYaml(yaml);
      setLoading(false);
    });

    return () => {
      if (!descProc.killed) descProc.kill();
      if (!yamlProc.killed) yamlProc.kill();
    };
  }, [kind, name, namespace]);

  return { describeOutput, yamlOutput, loading, error };
}
```

- [ ] **Step 3: Commit**

```bash
git add src/hooks/use-kube-resources.ts src/hooks/use-kube-detail.ts
git commit -m "feat: add useKubeResources and useKubeDetail data hooks"
```

---

### Task 15: Log Panel and AI Panel

**Files:**
- Create: `src/components/log-panel.tsx`
- Create: `src/components/ai-panel.tsx`

- [ ] **Step 1: Implement LogPanel**

```tsx
// src/components/log-panel.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Box, useInput } from 'ink';
import { StreamViewer } from './stream-viewer.js';
import { KubeLogStream } from '../services/kube-logs.js';

interface LogPanelProps {
  pod: string;
  namespace: string;
  container?: string;
  viewportHeight: number;
  isFocused: boolean;
}

export function LogPanel({ pod, namespace, container, viewportHeight, isFocused }: LogPanelProps) {
  const [lines, setLines] = useState<string[]>([]);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isLive, setIsLive] = useState(true);
  const streamRef = useRef<KubeLogStream | null>(null);

  useEffect(() => {
    const stream = new KubeLogStream(pod, namespace, container);
    streamRef.current = stream;

    stream.on('line', (line: string) => {
      setLines((prev) => {
        const next = [...prev, line];
        // Keep max 10000 lines in memory
        return next.length > 10000 ? next.slice(-10000) : next;
      });
    });

    stream.on('error', (err: string) => {
      setLines((prev) => [...prev, `[ERROR] ${err}`]);
    });

    stream.on('close', () => {
      setIsLive(false);
    });

    stream.start();

    return () => { stream.stop(); };
  }, [pod, namespace, container]);

  // Auto-scroll when live and not paused
  useEffect(() => {
    if (!isPaused && isLive) {
      setScrollOffset(Math.max(0, lines.length - viewportHeight + 1));
    }
  }, [lines.length, isPaused, isLive, viewportHeight]);

  useInput((input, key) => {
    if (!isFocused) return;

    if (input === 'p') {
      setIsPaused((p) => !p);
    } else if (input === 'P') {
      // Restart with --previous
      streamRef.current?.stop();
      setLines([]);
      const stream = new KubeLogStream(pod, namespace, container);
      streamRef.current = stream;
      stream.on('line', (line: string) => {
        setLines((prev) => [...prev, line]);
      });
      stream.start({ previous: true });
    } else if (input === 'j' || key.downArrow) {
      setIsPaused(true);
      setScrollOffset((o) => Math.min(o + 1, Math.max(0, lines.length - viewportHeight + 1)));
    } else if (input === 'k' || key.upArrow) {
      setIsPaused(true);
      setScrollOffset((o) => Math.max(o - 1, 0));
    } else if (input === 'g') {
      setScrollOffset(0);
    } else if (input === 'G') {
      setScrollOffset(Math.max(0, lines.length - viewportHeight + 1));
      setIsPaused(false);
    }
  });

  return (
    <StreamViewer
      lines={lines}
      scrollOffset={scrollOffset}
      viewportHeight={viewportHeight}
      title={`LOGS: ${pod}${container ? ` (${container})` : ''}`}
      isLive={isLive}
      isPaused={isPaused}
    />
  );
}
```

- [ ] **Step 2: Implement AiPanel**

```tsx
// src/components/ai-panel.tsx
import React, { useState, useRef, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import { StreamViewer } from './stream-viewer.js';
import { TextInput } from './text-input.js';
import { AiService } from '../services/ai-service.js';
import type { AiExchange } from '../types.js';

interface AiPanelProps {
  describeOutput: string;
  aiHistory: AiExchange[];
  viewportHeight: number;
  isFocused: boolean;
  onAddExchange: (question: string, answer: string) => void;
}

export function AiPanel({
  describeOutput,
  aiHistory,
  viewportHeight,
  isFocused,
  onAddExchange,
}: AiPanelProps) {
  const [inputValue, setInputValue] = useState('');
  const [isInputMode, setIsInputMode] = useState(true);
  const [responseLines, setResponseLines] = useState<string[]>([]);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const aiRef = useRef(new AiService());
  const currentAnswer = useRef('');

  const handleSubmit = (question: string) => {
    if (!question.trim()) return;

    setIsInputMode(false);
    setIsLoading(true);
    setResponseLines([]);
    setError(null);
    currentAnswer.current = '';

    const prompt = AiService.buildPrompt(describeOutput, question, aiHistory);

    const ai = aiRef.current;
    ai.removeAllListeners();

    ai.on('chunk', (text: string) => {
      currentAnswer.current += text;
      setResponseLines(currentAnswer.current.split('\n'));
    });

    ai.on('done', () => {
      setIsLoading(false);
      onAddExchange(question, currentAnswer.current);
    });

    ai.on('error', (err: string) => {
      setIsLoading(false);
      setError(err);
    });

    ai.ask(prompt);
    setInputValue('');
  };

  useInput((input, key) => {
    if (!isFocused || isInputMode) return;

    if (input === 'a') {
      setIsInputMode(true);
    } else if (input === 'j' || key.downArrow) {
      setScrollOffset((o) => Math.min(o + 1, Math.max(0, responseLines.length - viewportHeight + 3)));
    } else if (input === 'k' || key.upArrow) {
      setScrollOffset((o) => Math.max(o - 1, 0));
    } else if (input === 'g') {
      setScrollOffset(0);
    } else if (input === 'G') {
      setScrollOffset(Math.max(0, responseLines.length - viewportHeight + 3));
    }
  });

  useEffect(() => {
    // Clean up AI process on unmount
    return () => { aiRef.current.cancel(); };
  }, []);

  if (isInputMode) {
    return (
      <Box flexDirection="column">
        <Box>
          <Text color="cyan" bold>AI Assistant</Text>
          {aiHistory.length > 0 && (
            <Text color="gray"> ({aiHistory.length} previous exchanges)</Text>
          )}
        </Box>
        <TextInput
          prompt="Ask:"
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmit}
        />
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      {isLoading && <Text color="yellow">Thinking...</Text>}
      {error && <Text color="red">{error}</Text>}
      <StreamViewer
        lines={responseLines}
        scrollOffset={scrollOffset}
        viewportHeight={viewportHeight - 1}
        title="AI Response"
      />
      {!isLoading && (
        <Text color="gray">[a] follow-up  [j/k] scroll  [g/G] top/bottom</Text>
      )}
    </Box>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/log-panel.tsx src/components/ai-panel.tsx
git commit -m "feat: add LogPanel and AiPanel components"
```

---

### Task 16: ResourceTable and DetailView

**Files:**
- Create: `src/components/resource-table.tsx`
- Create: `src/components/detail-view.tsx`

- [ ] **Step 1: Implement ResourceTable (connects data to ScrollableTable)**

```tsx
// src/components/resource-table.tsx
import React from 'react';
import { Box, Text } from 'ink';
import { ScrollableTable } from './scrollable-table.js';
import { useKubeResources } from '../hooks/use-kube-resources.js';
import { KubeClient } from '../services/kube-client.js';
import { RESOURCE_TABS } from '../constants.js';

interface ResourceTableProps {
  client: KubeClient;
  tabIndex: number;
  namespace: string;
  selectedRow: number;
  viewportHeight: number;
  filterText: string;
}

export function ResourceTable({
  client,
  tabIndex,
  namespace,
  selectedRow,
  viewportHeight,
  filterText,
}: ResourceTableProps) {
  const tabConfig = RESOURCE_TABS[tabIndex];
  if (!tabConfig) return <Text color="red">Unknown tab</Text>;

  const { rows, loading, error } = useKubeResources(
    client,
    tabConfig.key,
    namespace,
    tabConfig.clusterScoped ?? false,
  );

  if (loading && rows.length === 0) {
    return <Text color="yellow">Loading {tabConfig.label}...</Text>;
  }

  if (error) {
    return <Text color="red">{error}</Text>;
  }

  return (
    <ScrollableTable
      columns={tabConfig.columns}
      rows={rows}
      selectedIndex={selectedRow}
      viewportHeight={viewportHeight}
      filterText={filterText}
    />
  );
}
```

- [ ] **Step 2: Implement DetailView with sub-tabs**

```tsx
// src/components/detail-view.tsx
import React from 'react';
import { Box, Text } from 'ink';
import { TabBar } from './tab-bar.js';
import { useKubeDetail } from '../hooks/use-kube-detail.js';
import { RESOURCE_TABS } from '../constants.js';
import type { NavigationEntry } from '../types.js';

interface DetailViewProps {
  tabIndex: number;
  navigationEntry: NavigationEntry;
  namespace: string;
  viewportHeight: number;
}

export function DetailView({ tabIndex, navigationEntry, namespace, viewportHeight }: DetailViewProps) {
  const tabConfig = RESOURCE_TABS[tabIndex];
  if (!tabConfig) return <Text color="red">Unknown tab</Text>;

  const { describeOutput, yamlOutput, loading } = useKubeDetail(
    tabConfig.kind,
    navigationEntry.resourceName,
    namespace,
  );

  const subTab = tabConfig.subTabs[navigationEntry.subTab];
  const tabItems = tabConfig.subTabs.map((st) => ({ label: st.label, shortLabel: st.label }));

  return (
    <Box flexDirection="column">
      <TabBar tabs={tabItems} activeIndex={navigationEntry.subTab} />
      <Box flexDirection="column" marginTop={1}>
        {loading && <Text color="yellow">Loading...</Text>}
        {!loading && subTab?.key === 'overview' && (
          <OverviewTab describeOutput={describeOutput} viewportHeight={viewportHeight - 2} />
        )}
        {!loading && subTab?.key === 'yaml' && (
          <YamlTab yamlOutput={yamlOutput} viewportHeight={viewportHeight - 2} isSecret={tabConfig.key === 'secrets'} />
        )}
        {!loading && subTab?.key === 'events' && (
          <EventsTab describeOutput={describeOutput} viewportHeight={viewportHeight - 2} />
        )}
        {!loading && !['overview', 'yaml', 'events'].includes(subTab?.key ?? '') && (
          <Text color="gray">Sub-tab: {subTab?.label} (content rendered by parent for pods/endpoints)</Text>
        )}
      </Box>
    </Box>
  );
}

function OverviewTab({ describeOutput, viewportHeight }: { describeOutput: string; viewportHeight: number }) {
  const lines = describeOutput.split('\n').slice(0, viewportHeight);
  return (
    <Box flexDirection="column">
      {lines.map((line, i) => (
        <Text key={i}>{line}</Text>
      ))}
    </Box>
  );
}

function YamlTab({ yamlOutput, viewportHeight, isSecret }: { yamlOutput: string; viewportHeight: number; isSecret: boolean }) {
  let output = yamlOutput;
  if (isSecret) {
    // Redact secret data values
    output = output.replace(/^(\s+\S+:\s+)(.+)$/gm, (match, prefix, value) => {
      // Only redact inside 'data:' block — simple heuristic: base64-like values
      if (/^[A-Za-z0-9+/=]+$/.test(value.trim()) && value.trim().length > 10) {
        return `${prefix}<redacted>`;
      }
      return match;
    });
  }
  const lines = output.split('\n').slice(0, viewportHeight);
  return (
    <Box flexDirection="column">
      {lines.map((line, i) => (
        <Text key={i} color="gray">{line}</Text>
      ))}
    </Box>
  );
}

function EventsTab({ describeOutput, viewportHeight }: { describeOutput: string; viewportHeight: number }) {
  // Extract events section from describe output
  const eventsStart = describeOutput.indexOf('Events:');
  if (eventsStart === -1) return <Text color="gray">No events</Text>;

  const eventsText = describeOutput.slice(eventsStart);
  const lines = eventsText.split('\n').slice(0, viewportHeight);
  return (
    <Box flexDirection="column">
      {lines.map((line, i) => (
        <Text key={i}>{line}</Text>
      ))}
    </Box>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/resource-table.tsx src/components/detail-view.tsx
git commit -m "feat: add ResourceTable and DetailView with sub-tabs"
```

---

### Task 17: Root App Component

**Files:**
- Create: `src/app.tsx`

- [ ] **Step 1: Implement the root App component**

This is the main orchestrator that wires state, keybindings, and all components together.

```tsx
// src/app.tsx
import React, { useReducer, useState, useCallback, useMemo, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';
import { AppContext } from './hooks/use-app-state.js';
import { appReducer, initialState } from './state.js';
import { useKeybindings } from './hooks/use-keybindings.js';
import { useTerminalSize } from './hooks/use-terminal-size.js';
import { RESOURCE_TABS } from './constants.js';
import { KubeClient } from './services/kube-client.js';

import { Breadcrumb } from './components/breadcrumb.js';
import { TabBar } from './components/tab-bar.js';
import { StatusBar } from './components/status-bar.js';
import { ResourceTable } from './components/resource-table.js';
import { DetailView } from './components/detail-view.js';
import { SplitPanel } from './components/split-panel.js';
import { LogPanel } from './components/log-panel.js';
import { AiPanel } from './components/ai-panel.js';
import { NamespacePicker } from './components/namespace-picker.js';
import { HelpOverlay } from './components/help-overlay.js';
import { CommandOverlay } from './components/command-overlay.js';
import { TextInput } from './components/text-input.js';

interface AppProps {
  client: KubeClient;
  initialContext: string;
  aiAvailable: boolean;
}

export function App({ client, initialContext, aiAvailable }: AppProps) {
  const [state, dispatch] = useReducer(appReducer, {
    ...initialState,
    currentContext: initialContext,
    aiAvailable,
  });
  const { exit } = useApp();
  const { columns, rows: termRows } = useTerminalSize();

  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [describeOutput, setDescribeOutput] = useState('');

  // Fetch namespaces on mount and context change
  useEffect(() => {
    client.getNamespaces().then(setNamespaces).catch(() => setNamespaces(['default']));
  }, [client, state.currentContext]);

  const currentTab = RESOURCE_TABS[state.activeTab];
  const isInDetail = state.navigationStack.length > 0;
  const lastNav = state.navigationStack[state.navigationStack.length - 1];

  // Content area height (total - breadcrumb - tabs - status bar)
  const contentHeight = termRows - 3;

  const handleDrillIn = useCallback(() => {
    // TODO: Get selected resource name from current table data
    // This requires lifting resource data up or using a ref
    // For now, dispatch is handled in the resource table
  }, []);

  const handleOpenLogs = useCallback(() => {
    dispatch({ type: 'OPEN_PANEL', panelType: 'logs' });
  }, []);

  const handleOpenAi = useCallback(() => {
    if (!state.aiAvailable) {
      dispatch({ type: 'SET_STATUS', message: 'claude CLI not found — install from https://claude.ai/download' });
      return;
    }
    dispatch({ type: 'OPEN_PANEL', panelType: 'ai' });
  }, [state.aiAvailable]);

  const handleOpenCommands = useCallback(() => {
    dispatch({ type: 'OPEN_OVERLAY', overlayType: 'command' });
  }, []);

  useKeybindings({
    maxRows: 100, // Will be dynamic based on loaded data
    onDrillIn: handleDrillIn,
    onOpenLogs: handleOpenLogs,
    onOpenAi: handleOpenAi,
    onOpenCommands: handleOpenCommands,
    onQuit: exit,
  });

  const tabItems = RESOURCE_TABS.map((t) => ({ label: t.label, shortLabel: t.shortLabel }));

  const mainContent = isInDetail && lastNav ? (
    <DetailView
      tabIndex={state.activeTab}
      navigationEntry={lastNav}
      namespace={state.currentNamespace}
      viewportHeight={state.panelType ? Math.floor(contentHeight * 0.6) : contentHeight}
    />
  ) : (
    <ResourceTable
      client={client}
      tabIndex={state.activeTab}
      namespace={currentTab?.clusterScoped ? '' : state.currentNamespace}
      selectedRow={state.selectedRow}
      viewportHeight={state.panelType ? Math.floor(contentHeight * 0.6) : contentHeight}
      filterText={state.filterText}
    />
  );

  const panelContent = state.panelType === 'logs' && lastNav ? (
    <LogPanel
      pod={lastNav.resourceName}
      namespace={state.currentNamespace}
      viewportHeight={Math.floor(contentHeight * 0.4)}
      isFocused={state.panelFocused}
    />
  ) : state.panelType === 'ai' ? (
    <AiPanel
      describeOutput={describeOutput}
      aiHistory={state.aiHistory}
      viewportHeight={Math.floor(contentHeight * 0.4)}
      isFocused={state.panelFocused}
      onAddExchange={(q, a) => dispatch({ type: 'ADD_AI_EXCHANGE', question: q, answer: a })}
    />
  ) : null;

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <Box flexDirection="column" height={termRows}>
        <Breadcrumb
          context={state.currentContext}
          namespace={state.currentNamespace}
          activeTabLabel={currentTab?.label ?? ''}
          navigationStack={state.navigationStack}
        />
        {!isInDetail && <TabBar tabs={tabItems} activeIndex={state.activeTab} />}

        {state.mode === 'input' && !state.panelType && (
          <TextInput
            prompt="Filter:"
            value={state.filterText}
            onChange={(text) => dispatch({ type: 'SET_FILTER', text })}
            onSubmit={() => dispatch({ type: 'SET_MODE', mode: 'normal' })}
          />
        )}

        {state.panelType && panelContent ? (
          <SplitPanel
            top={mainContent}
            bottom={panelContent}
            totalHeight={contentHeight}
          />
        ) : (
          <Box flexDirection="column" height={contentHeight}>
            {mainContent}
          </Box>
        )}

        <StatusBar
          mode={state.mode}
          statusMessage={state.statusMessage}
          lastRefresh={state.lastRefresh}
          error={state.error}
          panelType={state.panelType}
        />

        {/* Overlays */}
        {state.overlayType === 'namespace' && (
          <NamespacePicker
            namespaces={namespaces}
            currentNamespace={state.currentNamespace}
            onSelect={(ns) => dispatch({ type: 'SET_NAMESPACE', namespace: ns })}
            onClose={() => dispatch({ type: 'CLOSE_OVERLAY' })}
          />
        )}
        {state.overlayType === 'help' && (
          <HelpOverlay onClose={() => dispatch({ type: 'CLOSE_OVERLAY' })} />
        )}
        {state.overlayType === 'command' && lastNav && (
          <CommandOverlay
            resourceKind={lastNav.resourceKind}
            resourceName={lastNav.resourceName}
            namespace={state.currentNamespace}
            onClose={() => dispatch({ type: 'CLOSE_OVERLAY' })}
            onStatus={(msg) => dispatch({ type: 'SET_STATUS', message: msg })}
          />
        )}
      </Box>
    </AppContext.Provider>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No errors (or only minor type issues to fix)

- [ ] **Step 3: Commit**

```bash
git add src/app.tsx
git commit -m "feat: add root App component wiring all state and UI together"
```

---

### Task 18: CLI Entry Point

**Files:**
- Create: `bin/kdash.ts`

- [ ] **Step 1: Implement CLI entry with startup checks**

```typescript
#!/usr/bin/env node
// bin/kdash.ts
import { execSync } from 'child_process';
import React from 'react';
import { render } from 'ink';
import { KubeClient } from '../src/services/kube-client.js';
import { AiService } from '../src/services/ai-service.js';
import { ContextPicker } from '../src/components/context-picker.js';
import { App } from '../src/app.js';
import { MIN_TERMINAL_COLS, MIN_TERMINAL_ROWS } from '../src/constants.js';

async function main() {
  // Check minimum terminal size
  const cols = process.stdout.columns ?? 80;
  const rows = process.stdout.rows ?? 24;
  if (cols < MIN_TERMINAL_COLS || rows < MIN_TERMINAL_ROWS) {
    console.warn(
      `\x1b[33mWarning: Terminal size ${cols}x${rows} is below recommended ${MIN_TERMINAL_COLS}x${MIN_TERMINAL_ROWS}. UI may be cramped.\x1b[0m`,
    );
  }

  // Check kubectl
  try {
    execSync('which kubectl', { stdio: 'pipe' });
  } catch {
    console.error(
      '\x1b[31mError: kubectl not found in PATH.\x1b[0m\n' +
      'Install kubectl: https://kubernetes.io/docs/tasks/tools/',
    );
    process.exit(1);
  }

  // Check cluster connectivity
  try {
    execSync('kubectl cluster-info', { stdio: 'pipe', timeout: 10_000 });
  } catch {
    console.error(
      '\x1b[31mError: Cannot connect to Kubernetes cluster.\x1b[0m\n' +
      'Check your kubeconfig and cluster status.',
    );
    process.exit(1);
  }

  // Check claude CLI (optional)
  const aiAvailable = AiService.isAvailable();
  if (!aiAvailable) {
    console.warn(
      '\x1b[33mNote: claude CLI not found. AI features (press a) disabled.\x1b[0m\n' +
      'Install: https://claude.ai/download',
    );
  }

  // Initialize kube client
  const client = new KubeClient();
  const contexts = client.getContexts();

  if (contexts.length === 0) {
    console.error('\x1b[31mError: No Kubernetes contexts found in kubeconfig.\x1b[0m');
    process.exit(1);
  }

  // Context picker
  const selectedContext = await new Promise<string>((resolve) => {
    const { unmount } = render(
      React.createElement(ContextPicker, {
        contexts,
        onSelect: (ctx: string) => {
          unmount();
          resolve(ctx);
        },
      }),
    );
  });

  client.setContext(selectedContext);

  // Launch main app
  const { waitUntilExit } = render(
    React.createElement(App, {
      client,
      initialContext: selectedContext,
      aiAvailable,
    }),
  );

  await waitUntilExit();
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add bin/kdash.ts
git commit -m "feat: add CLI entry point with startup checks and context picker"
```

---

### Task 19: Test Cluster Setup Script

**Files:**
- Create: `scripts/setup-test-cluster.sh`

- [ ] **Step 1: Create the setup script**

```bash
#!/usr/bin/env bash
# scripts/setup-test-cluster.sh
# Sets up a minikube cluster with sample workloads for kdash development
set -euo pipefail

echo "=== kdash Test Cluster Setup ==="

# Start minikube if not running
if ! minikube status | grep -q "Running"; then
  echo "Starting minikube..."
  if [[ "$(uname -m)" == "arm64" ]]; then
    minikube start --driver=docker
  else
    minikube start
  fi
else
  echo "Minikube already running"
fi

echo ""
echo "Creating namespaces..."
kubectl create namespace staging --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace production --dry-run=client -o yaml | kubectl apply -f -

echo ""
echo "Deploying workloads to staging..."
kubectl create deployment nginx --image=nginx -n staging --dry-run=client -o yaml | kubectl apply -f -
kubectl scale deployment nginx --replicas=3 -n staging
kubectl create deployment redis --image=redis -n staging --dry-run=client -o yaml | kubectl apply -f -
kubectl expose deployment nginx --port=80 -n staging --dry-run=client -o yaml | kubectl apply -f -
kubectl create configmap app-config --from-literal=ENV=dev --from-literal=LOG_LEVEL=info -n staging --dry-run=client -o yaml | kubectl apply -f -

echo ""
echo "Deploying workloads to production..."
kubectl create deployment api --image=nginx -n production --dry-run=client -o yaml | kubectl apply -f -
kubectl scale deployment api --replicas=5 -n production

# StatefulSet with headless service
kubectl apply -n production -f - <<'EOF'
apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  clusterIP: None
  selector:
    app: db
  ports:
  - port: 5432
    targetPort: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: 2
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
      - name: postgres
        image: postgres:16
        env:
        - name: POSTGRES_PASSWORD
          value: testpass
EOF

kubectl create secret generic db-creds --from-literal=password=testpass123 -n production --dry-run=client -o yaml | kubectl apply -f -
kubectl expose deployment api --port=80 -n production --dry-run=client -o yaml | kubectl apply -f -

echo ""
echo "Waiting for pods to be ready..."
kubectl wait --for=condition=available deployment/nginx -n staging --timeout=120s
kubectl wait --for=condition=available deployment/api -n production --timeout=120s

echo ""
echo "=== Cluster ready ==="
echo "Namespaces: default, staging, production"
echo "Run: npx tsx bin/kdash.ts"
```

- [ ] **Step 2: Make script executable**

Run: `chmod +x scripts/setup-test-cluster.sh`

- [ ] **Step 3: Commit**

```bash
git add scripts/setup-test-cluster.sh
git commit -m "feat: add test cluster setup script for minikube"
```

---

### Task 20: Build Config and Final Integration

**Files:**
- Create: `tsup.config.ts`

- [ ] **Step 1: Create tsup config**

```typescript
// tsup.config.ts
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['bin/kdash.ts'],
  format: ['esm'],
  target: 'node20',
  outDir: 'dist',
  clean: true,
  banner: {
    js: '#!/usr/bin/env node',
  },
  external: ['@kubernetes/client-node'],
  noExternal: ['ink', 'react', 'ink-text-input'],
});
```

- [ ] **Step 2: Remove clipboardy from package.json (replaced with native clipboard)**

Edit `package.json`: remove `"clipboardy": "^4.0.0"` from dependencies.

- [ ] **Step 3: Verify full build**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 4: Run all tests**

Run: `npx jest`
Expected: All tests pass

- [ ] **Step 5: Test manually against minikube**

Run: `bash scripts/setup-test-cluster.sh && npx tsx bin/kdash.ts`
Expected: Context picker appears, select minikube, dashboard renders with resource tabs

- [ ] **Step 6: Commit**

```bash
git add tsup.config.ts package.json
git commit -m "feat: add build config and finalize integration"
```

---

## Review Corrections (MUST apply during implementation)

These corrections were identified during plan review. Apply them when implementing the corresponding task.

### RC-1 (Critical): @kubernetes/client-node API shape — Task 4

The `@kubernetes/client-node` v0.x (most common) uses positional args and returns `{ body: { items: [...] } }`. Fix both the service and tests:

**In `kube-client.ts`**, all API calls must access `.body`:
```typescript
// WRONG:
const res = await this.appsApi.listNamespacedDeployment({ namespace });
return res.items.map(...)

// CORRECT:
const res = await this.appsApi.listNamespacedDeployment(namespace);
return res.body.items.map(...)
```

Apply this pattern to ALL `list*` and `read*` calls. Same for `listNamespace()` → `listNamespace()` → `res.body.items`.

**In `kube-client.test.ts`**, wrap mock returns in `{ body: { items: [...] } }`:
```typescript
// WRONG:
listNamespacedPod: jest.fn().mockResolvedValue({ items: [...] })

// CORRECT:
listNamespacedPod: jest.fn().mockResolvedValue({ body: { items: [...] } })
```

### RC-2 (Critical): Fix duplicate metadata in Node mock — Task 4

The `listNode` mock has two `metadata` and two `status` keys. Merge into one:
```typescript
listNode: jest.fn().mockResolvedValue({ body: { items: [
  {
    metadata: {
      name: 'minikube',
      creationTimestamp: new Date('2026-01-01T00:00:00Z'),
      labels: { 'node-role.kubernetes.io/control-plane': '' },
    },
    status: {
      conditions: [{ type: 'Ready', status: 'True' }],
      nodeInfo: { kubeletVersion: 'v1.30.0' },
    },
  },
] } }),
```

### RC-3 (Critical): Fix handleDrillIn — Task 17

The `App` component needs to track resource data to enable drill-in. Add a `currentRows` state that `ResourceTable` populates via a callback:

```tsx
// In App component:
const [currentRows, setCurrentRows] = useState<ResourceRow[]>([]);

const handleDrillIn = useCallback(() => {
  const row = currentRows[state.selectedRow];
  if (!row) return;
  const tabConfig = RESOURCE_TABS[state.activeTab];
  dispatch({
    type: 'DRILL_IN',
    resourceKind: tabConfig.kind,
    resourceName: row.name,
  });
}, [currentRows, state.selectedRow, state.activeTab]);
```

Add `onRowsLoaded` prop to `ResourceTable`:
```tsx
<ResourceTable
  ...
  onRowsLoaded={setCurrentRows}
/>
```

In `ResourceTable`, call `onRowsLoaded(rows)` via `useEffect` when data changes.

### RC-4 (Medium): Command overlay and log panel from top-level — Task 17

Both `y` (command overlay) and `l` (log panel) must work from the top-level list, not just detail view. Derive resource info from `currentRows`:

```tsx
// Command overlay:
{state.overlayType === 'command' && (() => {
  const kind = RESOURCE_TABS[state.activeTab]?.kind ?? '';
  const name = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name ?? '';
  return name ? (
    <CommandOverlay
      resourceKind={kind}
      resourceName={name}
      namespace={state.currentNamespace}
      onClose={() => dispatch({ type: 'CLOSE_OVERLAY' })}
      onStatus={(msg) => dispatch({ type: 'SET_STATUS', message: msg })}
    />
  ) : null;
})()}

// Log panel — only allow when resource is a pod:
const handleOpenLogs = useCallback(() => {
  const tabConfig = RESOURCE_TABS[state.activeTab];
  const podName = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name;
  if (!podName) return;
  // Only open logs for pods or when drilled into a deployment's pods
  if (tabConfig?.kind !== 'Pod' && !lastNav) {
    dispatch({ type: 'SET_STATUS', message: 'Select a pod to view logs' });
    return;
  }
  dispatch({ type: 'OPEN_PANEL', panelType: 'logs' });
}, [state.activeTab, currentRows, state.selectedRow, lastNav]);
```

### RC-5 (Medium): Fix AI panel describeOutput — Task 17

Run `kubectl describe` when AI panel opens. Add state + effect:

```tsx
const [describeOutput, setDescribeOutput] = useState('');

const handleOpenAi = useCallback(() => {
  if (!state.aiAvailable) {
    dispatch({ type: 'SET_STATUS', message: 'claude CLI not found — install from https://claude.ai/download' });
    return;
  }

  // Get current resource info
  const tabConfig = RESOURCE_TABS[state.activeTab];
  const name = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name;
  if (!name || !tabConfig) return;

  // Run kubectl describe
  const { spawn } = require('child_process');
  const proc = spawn('kubectl', [
    'describe', tabConfig.kind.toLowerCase(), name,
    '-n', state.currentNamespace,
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  let output = '';
  proc.stdout.on('data', (d: Buffer) => { output += d.toString(); });
  proc.on('close', () => {
    setDescribeOutput(output);
    dispatch({ type: 'OPEN_PANEL', panelType: 'ai' });
  });
}, [state.aiAvailable, state.activeTab, state.currentNamespace, currentRows, state.selectedRow, lastNav]);
```

### RC-6 (Medium): Add NO_COLOR support — Task 17

At the top of `app.tsx`, check `NO_COLOR`:
```tsx
const noColor = !!process.env.NO_COLOR;
// Pass to Ink's render options or conditionally use colorless text
```

In `bin/kdash.ts`, pass `NO_COLOR` awareness to Ink's render:
```typescript
render(React.createElement(App, { ... }), {
  colorLevel: process.env.NO_COLOR ? 0 : undefined,
});
```

### RC-7 (Medium): Add container picker — between Task 11 and Task 15

Create `src/components/container-picker.tsx`:
```tsx
// Same pattern as NamespacePicker but lists containers from pod spec
// Open when pressing 'l' on a multi-container pod
// After selection, pass container name to LogPanel
```

When `handleOpenLogs` detects multiple containers, dispatch `OPEN_OVERLAY` with `overlayType: 'container'` first. Store selected container in state. Then open log panel with that container.

### RC-8 (Low): Move clipboardy removal to Task 7

In Task 7, after creating `clipboard.ts`, add a step:
> Edit `package.json`: remove `"clipboardy": "^4.0.0"` from dependencies. Run `npm install`.

Remove the duplicate instruction from Task 20 Step 2.

### RC-9 (Low): Secret YAML reveal with `r` key — Task 16

In `YamlTab`, add state and input handler:
```tsx
const [revealed, setRevealed] = useState(false);

useInput((input) => {
  if (input === 'r' && isSecret && !revealed) {
    setRevealed(true);
  }
});

// Use revealed flag to skip redaction
```

### RC-10 (Low): formatAge precision — Task 4

Improve `formatAge` for two-unit output:
```typescript
if (diffHour < 24) return `${diffHour}h${diffMin % 60}m`;
if (diffDay < 7) return `${diffDay}d${diffHour % 24}h`;
```

## Post-Implementation Checklist

After all tasks are complete, verify:

- [ ] `npx tsc --noEmit` — no type errors
- [ ] `npx jest` — all tests pass
- [ ] `npx tsx bin/kdash.ts` — context picker works, dashboard renders
- [ ] Number keys `1-8` switch tabs
- [ ] `j/k` navigate rows, `g/G` jump top/bottom
- [ ] `Enter` drills into resource, `Esc` goes back
- [ ] `n` opens namespace picker
- [ ] `/` opens filter, typing narrows results
- [ ] `l` opens log panel on a pod
- [ ] `a` opens AI panel (or shows disabled message if no claude)
- [ ] `y` shows copyable commands
- [ ] `?` shows help overlay
- [ ] `q` quits
