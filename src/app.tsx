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
  // RC-3: track rows loaded by ResourceTable via onRowsLoaded callback
  const [currentRows, setCurrentRows] = useState<ResourceRow[]>([]);
  // RC-5: store kubectl describe output for AI panel
  const [describeOutput, setDescribeOutput] = useState('');

  // Fetch namespaces on mount and when context changes
  useEffect(() => {
    client.getNamespaces().then(setNamespaces).catch(() => setNamespaces(['default']));
  }, [client, state.currentContext]);

  const currentTab = RESOURCE_TABS[state.activeTab];
  const isInDetail = state.navigationStack.length > 0;
  const lastNav = state.navigationStack[state.navigationStack.length - 1];
  // breadcrumb (1) + tabs (1) + status bar (1) = 3 rows overhead
  const contentHeight = termRows - 3;

  // RC-3: handleDrillIn uses currentRows to get the selected resource name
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
  }, [currentRows, state.selectedRow, currentTab]);

  // RC-4: handleOpenLogs works from top-level, not just detail view
  const handleOpenLogs = useCallback(() => {
    const tabConfig = RESOURCE_TABS[state.activeTab];
    if (!tabConfig) return;
    // Only open logs for pods
    if (tabConfig.kind !== 'Pod' && !lastNav) {
      dispatch({ type: 'SET_STATUS', message: 'Select a pod to view logs' });
      return;
    }
    dispatch({ type: 'OPEN_PANEL', panelType: 'logs' });
  }, [state.activeTab, lastNav]);

  // RC-5: handleOpenAi runs kubectl describe before opening the AI panel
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

    // Run kubectl describe to get resource details for AI context
    const proc = spawn('kubectl', [
      'describe',
      tabConfig.kind.toLowerCase(),
      name,
      '-n',
      state.currentNamespace,
    ], { stdio: ['ignore', 'pipe', 'pipe'] });

    let output = '';
    proc.stdout?.on('data', (d: Buffer) => {
      output += d.toString();
    });
    proc.on('close', () => {
      setDescribeOutput(output);
      dispatch({ type: 'OPEN_PANEL', panelType: 'ai' });
    });
  }, [state.aiAvailable, state.activeTab, state.currentNamespace, currentRows, state.selectedRow, lastNav]);

  // RC-4: handleOpenCommands works from top-level, not just detail view
  const handleOpenCommands = useCallback(() => {
    const name = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name;
    if (!name) return;
    dispatch({ type: 'OPEN_OVERLAY', overlayType: 'command' });
  }, [currentRows, state.selectedRow, lastNav]);

  useKeybindings({
    maxRows: currentRows.length || 1,
    onDrillIn: handleDrillIn,
    onOpenLogs: handleOpenLogs,
    onOpenAi: handleOpenAi,
    onOpenCommands: handleOpenCommands,
    onQuit: exit,
  });

  const tabItems = RESOURCE_TABS.map((t) => ({ label: t.label, shortLabel: t.shortLabel }));

  // Determine pod name for log panel (from detail nav or selected row)
  const logPodName = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name ?? '';

  // RC-4: derive resource info for command overlay from top-level or detail
  const commandKind = currentTab?.kind ?? '';
  const commandName = lastNav?.resourceName ?? currentRows[state.selectedRow]?.name ?? '';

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
      onRowsLoaded={setCurrentRows}
    />
  );

  const panelContent = state.panelType === 'logs' ? (
    <LogPanel
      pod={logPodName}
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
      onAddExchange={(q, a) =>
        dispatch({ type: 'ADD_AI_EXCHANGE', exchange: { question: q, answer: a } })
      }
    />
  ) : null;

  // Suppress unused variable warning for columns (used implicitly by layout)
  void columns;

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
    </AppContext.Provider>
  );
}
