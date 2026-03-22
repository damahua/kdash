// src/app.tsx

import React, { useReducer, useState, useCallback, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';
import { AppContext } from './hooks/use-app-state.js';
import { appReducer, initialState } from './state.js';
import { useKeybindings } from './hooks/use-keybindings.js';
import { useTerminalSize } from './hooks/use-terminal-size.js';
import { RESOURCE_TABS } from './constants.js';
import { KubeClient } from './services/kube-client.js';
import type { ResourceRow } from './types.js';
import { spawn } from 'child_process';
import { T } from './theme.js';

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

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <AppContent client={client} />
    </AppContext.Provider>
  );
}

function AppContent({ client }: { client: KubeClient }) {
  const { state, dispatch } = React.useContext(AppContext)!;
  const { exit } = useApp();
  const { rows: termRows } = useTerminalSize();

  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [currentRows, setCurrentRows] = useState<ResourceRow[]>([]);
  const [describeOutput, setDescribeOutput] = useState('');

  useEffect(() => {
    client.getNamespaces().then(setNamespaces).catch(() => setNamespaces(['default']));
  }, [client, state.currentContext]);

  const currentTab = RESOURCE_TABS[state.activeTab];
  const isInDetail = state.navigationStack.length > 0;
  const lastNav = state.navigationStack[state.navigationStack.length - 1];
  const detailMaxRows = 500;
  const contentHeight = termRows - 3;

  const handleDrillIn = useCallback(() => {
    const row = currentRows[state.selectedRow];
    if (!row || !currentTab) return;
    dispatch({
      type: 'DRILL_IN',
      entry: {
        resourceKind: currentTab.kind,
        resourceName: row.name,
        subTab: 0,
      },
    });
  }, [currentRows, state.selectedRow, currentTab, dispatch]);

  const handleOpenLogs = useCallback(() => {
    const tabConfig = RESOURCE_TABS[state.activeTab];
    if (!tabConfig) return;
    if (tabConfig.kind !== 'Pod' && !lastNav) {
      dispatch({ type: 'SET_STATUS', message: 'Select a pod to view logs' });
      return;
    }
    dispatch({ type: 'OPEN_PANEL', panelType: 'logs' });
  }, [state.activeTab, lastNav, dispatch]);

  const handleOpenAi = useCallback(() => {
    if (!state.aiAvailable) {
      dispatch({
        type: 'SET_STATUS',
        message: 'claude CLI not found — install from https://claude.ai/download',
      });
      return;
    }

    const tabConfig = RESOURCE_TABS[state.activeTab];
    const name = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name;
    if (!name || !tabConfig) return;

    const proc = spawn('kubectl', [
      'describe', tabConfig.kind.toLowerCase(), name,
      '-n', state.currentNamespace,
    ], { stdio: ['ignore', 'pipe', 'pipe'] });

    let output = '';
    proc.stdout?.on('data', (d: Buffer) => { output += d.toString(); });
    proc.on('close', () => {
      setDescribeOutput(output);
      dispatch({ type: 'OPEN_PANEL', panelType: 'ai' });
    });
  }, [state.aiAvailable, state.activeTab, state.currentNamespace, currentRows, state.selectedRow, lastNav, dispatch]);

  const handleOpenCommands = useCallback(() => {
    const name = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name;
    if (!name) return;
    dispatch({ type: 'OPEN_OVERLAY', overlayType: 'command' });
  }, [currentRows, state.selectedRow, lastNav, dispatch]);

  useKeybindings({
    maxRows: isInDetail ? detailMaxRows : (currentRows.length || 1),
    onDrillIn: handleDrillIn,
    onOpenLogs: handleOpenLogs,
    onOpenAi: handleOpenAi,
    onOpenCommands: handleOpenCommands,
    onQuit: exit,
  });

  const tabItems = RESOURCE_TABS.map((t) => ({ label: t.label, shortLabel: t.shortLabel }));
  const logPodName = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name ?? '';
  const commandKind = currentTab?.kind ?? '';
  const commandName = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name ?? '';

  // Layout: header (3 rows) + content (dynamic) + footer (1 row)
  const headerH = 3;
  const footerH = 1;
  const bodyH = termRows - headerH - footerH;
  const tableH = state.panelType ? Math.floor(bodyH * 0.6) : bodyH;

  const mainContent = isInDetail && lastNav ? (
    <DetailView
      tabIndex={state.activeTab}
      navigationEntry={lastNav}
      namespace={state.currentNamespace}
      viewportHeight={tableH}
      scrollOffset={state.selectedRow}
      client={client}
    />
  ) : (
    <ResourceTable
      client={client}
      tabIndex={state.activeTab}
      namespace={currentTab?.clusterScoped ? '' : state.currentNamespace}
      selectedRow={state.selectedRow}
      viewportHeight={tableH}
      filterText={state.filterText}
      onRowsLoaded={setCurrentRows}
    />
  );

  const panelContent = state.panelType === 'logs' ? (
    <LogPanel
      pod={logPodName}
      namespace={state.currentNamespace}
      viewportHeight={Math.floor(bodyH * 0.4) - 2}
      isFocused={state.panelFocused}
    />
  ) : state.panelType === 'ai' ? (
    <AiPanel
      describeOutput={describeOutput}
      aiHistory={state.aiHistory}
      viewportHeight={Math.floor(bodyH * 0.4) - 2}
      isFocused={state.panelFocused}
      onAddExchange={(q, a) =>
        dispatch({ type: 'ADD_AI_EXCHANGE', exchange: { question: q, answer: a } })
      }
    />
  ) : null;

  // Only logs panel gets a SplitPanel title — AI panel renders its own header
  const panelTitle = state.panelType === 'logs'
    ? `Logs: ${logPodName}`
    : undefined;

  return (
    <Box flexDirection="column" height={termRows}>
      {/* ── Header Panel ─────────────────────────────────────── */}
      <Breadcrumb
        context={state.currentContext}
        namespace={state.currentNamespace}
        activeTabLabel={currentTab?.label ?? ''}
        navigationStack={state.navigationStack}
        resourceCount={currentRows.length}
      />

      {/* ── Content Panel ────────────────────────────────────── */}
      <Box
        flexDirection="column"
        borderStyle="single"
        borderColor={T.border}
        height={bodyH}
      >
        {/* Tab bar inside content panel */}
        {!isInDetail && (
          <TabBar tabs={tabItems} activeIndex={state.activeTab} />
        )}

        {/* Filter input */}
        {state.mode === 'input' && !state.panelType && (
          <Box paddingX={1}>
            <TextInput
              prompt="Filter:"
              value={state.filterText}
              onChange={(text) => dispatch({ type: 'SET_FILTER', text })}
              onSubmit={() => dispatch({ type: 'SET_MODE', mode: 'normal' })}
            />
          </Box>
        )}

        {/* Main content area (table or detail) + optional bottom panel */}
        {state.panelType && panelContent ? (
          <SplitPanel
            top={mainContent}
            bottom={panelContent}
            bottomTitle={panelTitle}
            totalHeight={bodyH - (isInDetail ? 2 : 3)}
          />
        ) : (
          <Box flexDirection="column">
            {mainContent}
          </Box>
        )}
      </Box>

      {/* ── Footer ───────────────────────────────────────────── */}
      <StatusBar
        mode={state.mode}
        statusMessage={state.statusMessage}
        lastRefresh={state.lastRefresh}
        error={state.error}
        panelType={state.panelType}
      />

      {/* ── Overlays ─────────────────────────────────────────── */}
      {state.overlayType === 'namespace' && (
        <NamespacePicker
          namespaces={namespaces}
          currentNamespace={state.currentNamespace}
          onSelect={(ns) => {
            dispatch({ type: 'SET_NAMESPACE', namespace: ns });
            dispatch({ type: 'CLOSE_OVERLAY' });
          }}
          onClose={() => dispatch({ type: 'CLOSE_OVERLAY' })}
        />
      )}
      {state.overlayType === 'help' && (
        <HelpOverlay onClose={() => dispatch({ type: 'CLOSE_OVERLAY' })} />
      )}
      {state.overlayType === 'command' && commandName && (
        <CommandOverlay
          resourceKind={commandKind}
          resourceName={commandName}
          namespace={state.currentNamespace}
          onClose={() => dispatch({ type: 'CLOSE_OVERLAY' })}
          onStatus={(msg) => dispatch({ type: 'SET_STATUS', message: msg })}
        />
      )}
    </Box>
  );
}
