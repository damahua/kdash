import React, { useState, useMemo, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import { TabBar } from './tab-bar.js';
import { ScrollableTable } from './scrollable-table.js';
import { useKubeDetail } from '../hooks/use-kube-detail.js';
import { RESOURCE_TABS } from '../constants.js';
import type { NavigationEntry, ResourceRow } from '../types.js';
import type { KubeClient } from '../services/kube-client.js';
import { T } from '../theme.js';

const POD_COLUMNS = [
  { key: 'name', label: 'NAME' },
  { key: 'ready', label: 'READY' },
  { key: 'status', label: 'STATUS' },
  { key: 'restarts', label: 'RESTARTS' },
  { key: 'age', label: 'AGE' },
  { key: 'node', label: 'NODE' },
];

interface DetailViewProps {
  tabIndex: number;
  navigationEntry: NavigationEntry;
  namespace: string;
  viewportHeight: number;
  scrollOffset: number;
  client: KubeClient;
}

function redactSecretYaml(yaml: string): string {
  let inDataBlock = false;
  return yaml
    .split('\n')
    .map((line) => {
      if (/^data:/.test(line)) {
        inDataBlock = true;
        return line;
      }
      if (inDataBlock) {
        const dataFieldMatch = line.match(/^(\s+\S+:\s+)([A-Za-z0-9+/]+=*)(\s*)$/);
        if (dataFieldMatch) {
          return `${dataFieldMatch[1]}<redacted>${dataFieldMatch[3]}`;
        }
        if (line.length > 0 && !/^\s/.test(line)) {
          inDataBlock = false;
        }
      }
      return line;
    })
    .join('\n');
}

function extractEvents(describeOutput: string): string {
  const idx = describeOutput.indexOf('\nEvents:');
  if (idx === -1) return 'No events found.';
  return describeOutput.slice(idx + 1).trim();
}

export function DetailView({
  tabIndex,
  navigationEntry,
  namespace,
  viewportHeight,
  scrollOffset,
  client,
}: DetailViewProps) {
  const tabConfig = RESOURCE_TABS[tabIndex];
  const { resourceKind, resourceName, subTab } = navigationEntry;
  const [revealed, setRevealed] = useState(false);
  const [childPods, setChildPods] = useState<ResourceRow[]>([]);
  const [podsLoading, setPodsLoading] = useState(false);

  const { describeOutput, yamlOutput, loading, error } = useKubeDetail(
    resourceKind,
    resourceName,
    namespace,
  );

  // Fetch child pods when on pods sub-tab for Deployments/StatefulSets
  const activeSubTabKey = tabConfig.subTabs[subTab]?.key ?? tabConfig.subTabs[0]?.key;
  useEffect(() => {
    if (activeSubTabKey !== 'pods') return;
    if (!['Deployment', 'StatefulSet', 'DaemonSet', 'Job'].includes(resourceKind)) return;

    setPodsLoading(true);
    client.getResourceLabelSelector(resourceKind, resourceName, namespace).then(async (selector) => {
      if (selector) {
        const pods = await client.listPodsByLabel(namespace, selector);
        setChildPods(pods);
      }
      setPodsLoading(false);
    }).catch(() => setPodsLoading(false));
  }, [activeSubTabKey, resourceKind, resourceName, namespace, client]);

  useInput((input) => {
    if (input === 'r' && tabConfig.key === 'secrets') {
      setRevealed((prev) => !prev);
    }
  });

  const subTabConfigs = tabConfig.subTabs.map((st) => ({
    label: st.label,
    shortLabel: st.label,
  }));

  // Get all lines for the current sub-tab
  const allLines = useMemo((): string[] => {
    if (loading) return ['Loading…'];
    if (error) return [`Error: ${error}`];

    switch (activeSubTabKey) {
      case 'overview':
        return describeOutput.split('\n');
      case 'yaml': {
        const isSecret = tabConfig.key === 'secrets';
        const raw = isSecret && !revealed ? redactSecretYaml(yamlOutput) : yamlOutput;
        const lines = raw.split('\n');
        if (isSecret) {
          lines.unshift(revealed ? '(r to redact)' : '(r to reveal)');
        }
        return lines;
      }
      case 'events':
        return extractEvents(describeOutput).split('\n');
      case 'pods':
        // Pods are rendered separately via ScrollableTable, not as text lines
        return [];
      case 'containers':
        return ['Sub-tab: Containers'];
      case 'endpoints':
        return ['Sub-tab: Endpoints'];
      default:
        return [`Sub-tab: ${activeSubTabKey}`];
    }
  }, [activeSubTabKey, describeOutput, yamlOutput, loading, error, revealed, tabConfig.key]);

  // Scrolling: use scrollOffset (driven by selectedRow in parent state)
  const contentH = viewportHeight - 2; // sub-tabs + margin
  const totalLines = allLines.length;
  const clampedOffset = Math.min(scrollOffset, Math.max(0, totalLines - contentH));
  const visibleLines = allLines.slice(clampedOffset, clampedOffset + contentH);

  // Pods sub-tab: render a scrollable table instead of text
  if (activeSubTabKey === 'pods') {
    return (
      <Box flexDirection="column">
        <TabBar tabs={subTabConfigs} activeIndex={subTab} />
        <Box flexDirection="column" marginTop={0}>
          {podsLoading ? (
            <Box paddingX={2}><Text color={T.fgDim}>Loading pods…</Text></Box>
          ) : childPods.length === 0 ? (
            <Box paddingX={2}><Text color={T.fgDim}>No pods found for this {resourceKind.toLowerCase()}</Text></Box>
          ) : (
            <ScrollableTable
              columns={POD_COLUMNS}
              rows={childPods}
              selectedIndex={scrollOffset}
              viewportHeight={contentH}
            />
          )}
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      <TabBar tabs={subTabConfigs} activeIndex={subTab} />
      <Box flexDirection="column" paddingX={1} marginTop={0}>
        {visibleLines.map((line, i) => (
          <Text key={clampedOffset + i} color={loading ? T.fgDim : T.fg}>{line}</Text>
        ))}
        {totalLines > contentH && (
          <Text color={T.fgDim}>
            {' '}{T.sym.nav} {clampedOffset + 1}-{Math.min(clampedOffset + contentH, totalLines)}/{totalLines}
            {clampedOffset > 0 ? ` ${T.sym.up}` : '  '}
            {clampedOffset + contentH < totalLines ? ` ${T.sym.down}` : '  '}
          </Text>
        )}
      </Box>
    </Box>
  );
}
