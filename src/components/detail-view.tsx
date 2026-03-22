import React, { useState, useMemo } from 'react';
import { Box, Text, useInput } from 'ink';
import { TabBar } from './tab-bar.js';
import { useKubeDetail } from '../hooks/use-kube-detail.js';
import { RESOURCE_TABS } from '../constants.js';
import type { NavigationEntry } from '../types.js';
import { T } from '../theme.js';

interface DetailViewProps {
  tabIndex: number;
  navigationEntry: NavigationEntry;
  namespace: string;
  viewportHeight: number;
  scrollOffset: number;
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
}: DetailViewProps) {
  const tabConfig = RESOURCE_TABS[tabIndex];
  const { resourceKind, resourceName, subTab } = navigationEntry;
  const [revealed, setRevealed] = useState(false);

  const { describeOutput, yamlOutput, loading, error } = useKubeDetail(
    resourceKind,
    resourceName,
    namespace,
  );

  useInput((input) => {
    if (input === 'r' && tabConfig.key === 'secrets') {
      setRevealed((prev) => !prev);
    }
  });

  const subTabConfigs = tabConfig.subTabs.map((st) => ({
    label: st.label,
    shortLabel: st.label,
  }));

  const activeSubTabKey = tabConfig.subTabs[subTab]?.key ?? tabConfig.subTabs[0]?.key;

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
        return ['Sub-tab: Pods (use top-level Pods tab to browse)'];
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
