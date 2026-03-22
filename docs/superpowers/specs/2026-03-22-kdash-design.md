# kdash — Terminal-Based Kubernetes Dashboard

## Overview

kdash is a read-only, terminal-based Kubernetes dashboard built with TypeScript and Ink (React for CLIs). It provides keyboard-driven navigation through cluster resources with real-time log tailing and AI-powered analysis via Claude CLI integration. No mutations are performed directly — dangerous operations are surfaced as copyable kubectl commands.

## Problem

Developers with kubectl access waste time on:
- Complex UI authentication flows for web-based dashboards
- Typing and modifying resource names in kubectl commands
- Context-switching between terminal and browser
- Manually assembling information spread across multiple kubectl calls

kdash solves this by putting a navigable, keyboard-driven resource browser directly in the terminal where developers already have authentication.

## Tech Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Language | TypeScript | Developer's primary language, React mental model |
| TUI Framework | Ink v5 | React components for terminal, JSX, hooks |
| K8s Client | @kubernetes/client-node | Official JS client for API calls |
| Log/Describe | kubectl (child_process.spawn) | Streaming logs, describe output for AI |
| AI | claude -p (CLI) | One-shot prompts with piped context |
| Bundler | tsup | Single-file distribution |
| Dev runner | tsx | Fast TypeScript execution |

## Architecture

```
┌─────────────────────────────────────┐
│  CLI Entry (bin/kdash.ts)           │
│  → Verify kubectl in PATH          │
│  → Load kube config                │
│  → Show context picker             │
│  → Launch Ink app                  │
├─────────────────────────────────────┤
│  Ink React App (src/app.tsx)       │
│  ├── Navigation (tabs, breadcrumb) │
│  ├── Resource Views (tables)       │
│  ├── Detail Views (sub-tabs)       │
│  ├── Log Viewer (bottom panel)     │
│  ├── AI Panel (bottom panel)       │
│  └── Command Overlay (copy cmds)  │
├─────────────────────────────────────┤
│  Kubernetes Service Layer          │
│  → @kubernetes/client-node (API)   │
│  → kubectl spawn (logs, describe)  │
├─────────────────────────────────────┤
│  ~/.kube/config                    │
└─────────────────────────────────────┘
```

## Layout

Tabs + full-width table (maximizes horizontal space for resource columns).

```
┌──────────────────────────────────────────────────────┐
│ kdash > production > Deployments                      │  ← breadcrumb
├──────────────────────────────────────────────────────┤
│ [1 Deploy] [2 STS] [3 Pods] [4 Svc] [5 CM] ...      │  ← tabs
├──────────────────────────────────────────────────────┤
│ NAME            READY  UP-TO-DATE  AVAILABLE  AGE    │
│ > api-gateway   3/3    3           3          5d     │  ← selected row
│   auth-service  2/2    2           2          12d    │
│   payment-svc   1/3    1           1          2d     │  ← full-width table
│   web-frontend  4/4    4           4          1d     │
│   redis-cache   1/1    1           1          30d    │
├──────────────────────────────────────────────────────┤
│ [j/k] nav [Enter] drill [1-8] tab [a] AI [q] quit   │  ← status bar
└──────────────────────────────────────────────────────┘
```

When a bottom panel (logs or AI) is open:

```
┌──────────────────────────────────────────────────────┐
│ kdash > production > Deployments                      │
├──────────────────────────────────────────────────────┤
│ [1 Deploy] [2 STS] [3 Pods] ...                      │
├──────────────────────────────────────────────────────┤
│ NAME            READY  STATUS   AGE                  │  ← main (60%)
│ > api-gw-7f8d9  1/1    Running  5d                   │
│   api-gw-a3b21  1/1    Running  5d                   │
├──────────────────────────────────────────────────────┤
│ LOGS: api-gw-7f8d9 (tailing)              ● LIVE     │  ← bottom panel (40%)
│ 14:23:01 GET /api/health 200 2ms                     │
│ 14:23:02 GET /api/users 200 45ms                     │
│ 14:23:05 GET /api/products 500 89ms                  │
├──────────────────────────────────────────────────────┤
│ [Tab] pane [f] fullscreen [Esc] close [/] filter     │
└──────────────────────────────────────────────────────┘
```

## Navigation

### Launch Flow

1. Run `kdash`
2. Startup checks:
   - Verify `kubectl` in PATH (fatal error with install instructions if missing)
   - Verify `claude` CLI in PATH (warn and disable `a` keybinding if missing — AI is optional)
   - Verify cluster connectivity (fatal error if unreachable)
   - Check minimum terminal size: 80 columns x 24 rows (warn if smaller)
3. Context picker: arrow keys to select from ~/.kube/config contexts, Enter to confirm
4. Namespace defaults to `default`, switchable anytime with `n`

### Top-Level Tabs

```
[1 Deployments] [2 StatefulSets] [3 Pods] [4 Services] [5 ConfigMaps] [6 Secrets] [7 Events] [8 Nodes]
```

Number keys `1-8` jump directly to each tab. The Nodes tab (`8`) is cluster-scoped and ignores the namespace selector.

### Input Modes & Focus

The app has distinct input modes that determine which keybindings are active. This prevents conflicts (e.g., pressing `j` while typing a filter should insert `j`, not navigate rows).

| Mode | Active When | Keys Captured |
|------|-------------|---------------|
| **Normal** | Default browsing | All global keybindings |
| **Input** | Filter (`/`) or AI question input active | All keys go to text input; `Esc` returns to Normal; `Enter` submits |
| **Panel** | Log viewer or AI panel has focus | Panel-specific keys (scroll, close); `Tab` returns focus to main |
| **Overlay** | Namespace picker, command palette, help, container picker open | Overlay-specific keys; `Esc` closes overlay, returns to Normal |

Number keys are context-dependent:
- **Normal mode at top level:** `1-8` switches resource tabs
- **Normal mode in detail view:** `1-5` switches sub-tabs for that resource
- **Overlay mode (command palette):** `1-4` copies the corresponding command
- **Input/Panel mode:** number keys are not intercepted

### State Management

App state is managed via React Context with a single `AppState` provider at the root:

```typescript
interface AppState {
  // Navigation
  currentContext: string;          // kube context
  currentNamespace: string;
  navigationStack: NavigationEntry[]; // breadcrumb history
  activeTab: number;               // current tab index
  selectedRow: number;             // selected row in table

  // Input mode
  mode: 'normal' | 'input' | 'panel' | 'overlay';
  overlayType: 'namespace' | 'command' | 'help' | 'container' | null;
  panelType: 'logs' | 'ai' | null;
  panelFocused: boolean;           // true = panel has focus, false = main has focus

  // AI state
  aiAvailable: boolean;            // claude CLI found at startup
  aiHistory: { question: string; answer: string }[]; // rolling context (max 5)
}
```

State is updated via a `useReducer` dispatch pattern. Components read state from context and dispatch actions. The `useKeybindings` hook reads `mode` to determine which handler to invoke.

### Global Keybindings

| Key | Action |
|-----|--------|
| `1-8` | Jump to resource tab |
| `n` | Namespace picker overlay |
| `j/k` or `↑/↓` | Navigate rows |
| `Enter` | Drill into selected resource |
| `Esc` | Go back one level / close panel |
| `g` / `G` | Jump to top / bottom of list |
| `/` | Filter/search current list |
| `l` | Open log viewer (pods/containers) |
| `a` | Ask AI about selected resource |
| `y` | Copy kubectl command overlay |
| `q` | Quit |
| `?` | Keybinding help overlay |

### Drill-Down with Sub-Tabs

Pressing Enter on a resource opens a detail view with context-aware sub-tabs. Number keys switch sub-tabs at every level.

**Deployment / StatefulSet:**
`1 Overview` · `2 Pods` · `3 Events` · `4 YAML`

**Pod:**
`1 Overview` · `2 Containers` · `3 Events` · `4 YAML` · `5 Logs`

**Service:**
`1 Overview` · `2 Endpoints` · `3 Events` · `4 YAML`

**Other resources:**
`1 Overview` · `2 Events` · `3 YAML`

Breadcrumb always shows current path:
```
kdash > production > Deployments > api-gateway > Pods
```

## Panels

### Log Viewer (`l`)

- Opens as bottom panel (40% height), main content shrinks above
- Streams via `kubectl logs -f <pod> -c <container> -n <namespace>`
- If pod has multiple containers, shows a container picker first
- Header shows pod name + `LIVE` indicator (red dot)

| Key | Action |
|-----|--------|
| `f` | Expand to fullscreen |
| `Esc` | Close panel (or shrink from fullscreen) |
| `p` | Pause/resume tailing |
| `P` | Show previous container logs (--previous) |
| `/` | Search/filter within logs |
| `j/k`, arrows | Scroll |
| `g/G` | Top/bottom |

When live, auto-scrolls to bottom. When paused, free scrolling.

### AI Panel (`a`)

- Only available if `claude` CLI was found at startup (`aiAvailable` flag). If missing, pressing `a` shows "claude CLI not found — install from https://claude.ai/download" in the status bar.
- Opens as bottom panel (same position as logs — they don't coexist)
- Flow:
  1. Press `a` → panel opens with text input (mode switches to `input`)
  2. Runs `kubectl describe <selected-resource>` behind the scenes
  3. Describe output is truncated to 8KB max (tail — keeps the most recent events/conditions which are typically most relevant)
  4. User types question, presses Enter
  5. Pipes the assembled prompt via stdin to `claude -p` (avoids shell argument length limits): `echo "<prompt>" | claude -p`
     Prompt format: `"Given this Kubernetes resource:\n\n<describe output>\n\nQuestion: <user question>"`
  6. Response streams into the scrollable panel (mode switches to `panel`)
  7. Press `a` again for follow-up — rolling context window of last 5 Q&A pairs prepended to the prompt. When context exceeds 16KB total, oldest pairs are dropped.
  8. `Esc` closes the panel (mode returns to `normal`)
- Error handling:
  - `claude` process exits non-zero → show error message in panel ("AI error: <stderr>")
  - `claude` process times out (60s) → kill process, show "Request timed out"
  - Network/auth errors from claude → surface stderr output in panel

| Key | Action |
|-----|--------|
| `a` | Type new question / follow-up |
| `j/k`, arrows | Scroll response |
| `g/G` | Top/bottom of response |
| `Esc` | Close panel |

### Command Overlay (`y`)

- Press `y` on any resource → overlay shows relevant kubectl commands
- Context-aware: deployment shows scale/restart/delete, pod shows delete/exec/port-forward
- Number key copies command to clipboard, shows brief "Copied!" confirmation
- No commands are executed — read-only safety guarantee

Example:
```
kubectl commands for: api-gateway (Deployment)
[1] kubectl delete deployment api-gateway -n production
[2] kubectl scale deployment api-gateway --replicas=5 -n production
[3] kubectl rollout restart deployment api-gateway -n production
[4] kubectl edit deployment api-gateway -n production
```

## Kubernetes Service Layer

### Data Fetching

- `@kubernetes/client-node` for all API calls (list, get)
- `child_process.spawn` for `kubectl logs -f` (streaming) and `kubectl describe` (AI context)
- **Polling only** (no Watch API): refresh resource lists every 5 seconds. Watch adds complexity (reconnection logic, stale data reconciliation) that isn't justified for a dashboard with a 5s refresh. This can be revisited if polling proves insufficient.
- Virtual scrolling: only render visible rows for large datasets

### Resource API Mapping

| Tab | API Call | Key Columns |
|-----|----------|-------------|
| Deployments | `AppsV1Api.listNamespacedDeployment` | Name, Ready, Up-to-date, Available, Age |
| StatefulSets | `AppsV1Api.listNamespacedStatefulSet` | Name, Ready, Age |
| Pods | `CoreV1Api.listNamespacedPod` | Name, Ready, Status, Restarts, Age, Node |
| Services | `CoreV1Api.listNamespacedService` | Name, Type, Cluster-IP, Ports, Age |
| ConfigMaps | `CoreV1Api.listNamespacedConfigMap` | Name, Data keys count, Age |
| Secrets | `CoreV1Api.listNamespacedSecret` | Name, Type, Data keys count, Age |
| Events | `CoreV1Api.listNamespacedEvent` | Type, Reason, Object, Message, Age |
| Nodes | `CoreV1Api.listNode` | Name, Status, Roles, Version, Age |

### Detail Views

Use corresponding `read*` API for specific resources. Related queries use label selectors (e.g., pods for a deployment matched by `spec.selector.matchLabels`).

### Error Handling

- **Connection failure:** inline error banner, auto-retry on next poll cycle
- **RBAC 403:** "No access" message per resource tab, other tabs unaffected
- **Stale data:** indicator in status bar if refresh fails, with last-updated timestamp
- **kubectl not found:** clear error at startup with install instructions
- **claude not found:** warn at startup, disable AI panel, show message when `a` is pressed
- **claude errors:** surface stderr in AI panel (auth failures, rate limits, timeouts)

## Real-World Considerations

- **Multi-container pods:** Log viewer shows container picker when pod has >1 container (sidecars, init containers)
- **CrashLoopBackOff:** `P` key in log viewer shows previous container logs (`--previous` flag)
- **Large clusters:** Virtual scrolling for tables with 100s of resources. Filter (`/`) is client-side — it filters the already-loaded dataset in memory. K8s field selectors are too limited for general-purpose filtering. Label selectors are used only for scoped queries (e.g., pods belonging to a deployment).
- **API rate limiting:** Respect k8s API server rate limits; back off on 429 responses
- **Terminal resize:** Handle SIGWINCH, re-render layout on resize. Minimum usable size: 80x24. Below that, show a "terminal too small" message.
- **NO_COLOR support:** Respect the `NO_COLOR` environment variable (https://no-color.org/). When set, disable all color output.
- **Nodes are cluster-scoped:** The Nodes tab ignores the current namespace selection. Other tabs are namespaced.
- **Secret redaction:** The YAML sub-tab for Secrets masks `data` values by default, showing `<redacted>`. Press `r` to reveal (with a confirmation prompt). This prevents accidental exposure in screen shares or recordings.

## Custom Ink Components Required

Ink's ecosystem doesn't include production-ready dashboard components. These need to be built:

1. **ScrollableTable** — Virtual scrolling, column alignment, row selection, keyboard navigation
2. **SplitPanel** — Top/bottom split with configurable ratio, focus management between panes
3. **Overlay** — Modal-like component that renders on top of main content
4. **StreamViewer** — Scrollable text area with auto-scroll (for logs and AI responses)
5. **TabBar** — Horizontal tabs with number key support and active indicator
6. **TextInput** — Single-line input for filter and AI questions (can use ink-text-input)
7. **SelectList** — Arrow-key navigable list for context/namespace/container pickers

## Project Structure

```
kdash/
├── package.json
├── tsconfig.json
├── bin/
│   └── kdash.ts                # CLI entry point
├── src/
│   ├── app.tsx                 # Root Ink app component
│   ├── components/
│   │   ├── context-picker.tsx  # Launch screen
│   │   ├── namespace-picker.tsx
│   │   ├── breadcrumb.tsx
│   │   ├── tab-bar.tsx
│   │   ├── resource-table.tsx  # Generic scrollable table
│   │   ├── detail-view.tsx     # Sub-tabbed detail
│   │   ├── log-panel.tsx
│   │   ├── ai-panel.tsx
│   │   ├── command-overlay.tsx # Copyable kubectl commands
│   │   ├── help-overlay.tsx    # ? keybinding help
│   │   ├── split-panel.tsx     # Top/bottom split layout
│   │   ├── stream-viewer.tsx   # Scrollable text (logs, AI)
│   │   └── overlay.tsx         # Modal overlay wrapper
│   ├── hooks/
│   │   ├── use-kube.ts         # Kubernetes data fetching
│   │   ├── use-navigation.ts   # Tab/breadcrumb/drill-down state
│   │   ├── use-keybindings.ts  # Global key handler
│   │   └── use-terminal.ts     # Terminal dimensions, resize
│   ├── services/
│   │   ├── kube-client.ts      # @kubernetes/client-node wrapper
│   │   ├── kube-logs.ts        # kubectl logs -f streaming
│   │   └── ai-service.ts       # claude -p integration
│   └── types/
│       └── index.ts            # Shared types
├── scripts/
│   └── setup-test-cluster.sh   # Minikube + sample workloads
└── docs/
```

## Local Testing

Minikube with sample workloads across multiple namespaces:

```bash
minikube start  # on Apple Silicon: minikube start --driver=docker

# Create namespaces
kubectl create namespace staging
kubectl create namespace production

# Deploy varied workloads
kubectl create deployment nginx --image=nginx -n staging
kubectl scale deployment nginx --replicas=3 -n staging
kubectl create deployment redis --image=redis -n staging
kubectl create deployment api --image=nginx -n production
kubectl scale deployment api --replicas=5 -n production

# StatefulSet with required headless service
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

# Services, configmaps, secrets
kubectl expose deployment nginx --port=80 -n staging
kubectl create configmap app-config --from-literal=ENV=dev -n staging
kubectl create secret generic db-creds --from-literal=password=test -n production
```

A `scripts/setup-test-cluster.sh` script automates this to provide a realistic testing environment.

## Build & Distribution

- **Dev:** `npx tsx bin/kdash.ts`
- **Build:** `tsup` to bundle to single file
- **Install:** `npm install -g kdash` or `npx kdash`
- **Binary field:** `"bin": { "kdash": "./dist/kdash.js" }` in package.json

## Testing Strategy

- **Unit tests:** Jest + `ink-testing-library` for component rendering and interaction tests. Mock `@kubernetes/client-node` responses with fixture data.
- **Service layer tests:** Mock `child_process.spawn` for kubectl subprocess tests. Fixture JSON responses for each k8s API call.
- **Integration tests:** Run against a live Minikube cluster using `scripts/setup-test-cluster.sh`. These are opt-in (skipped in CI unless `KUBE_TEST=1` is set).
- **No e2e TUI tests initially** — interactive terminal testing is fragile. Rely on component-level tests with ink-testing-library and manual testing against Minikube.
