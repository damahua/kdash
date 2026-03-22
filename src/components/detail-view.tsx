import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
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

// Redact base64-like values in the `data:` block of YAML.
// Matches lines of the form:   key: <base64value>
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
        // Indented key: value pairs inside data block
        const dataFieldMatch = line.match(/^(\s+\S+:\s+)([A-Za-z0-9+/]+=*)(\s*)$/);
        if (dataFieldMatch) {
          return `${dataFieldMatch[1]}<redacted>${dataFieldMatch[3]}`;
        }
        // Any non-indented line ends the data block
        if (line.length > 0 && !/^\s/.test(line)) {
          inDataBlock = false;
        }
      }
      return line;
    })
    .join('\n');
}

// Extract the "Events:" section from kubectl describe output.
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
}: DetailViewProps) {
  const tabConfig = RESOURCE_TABS[tabIndex];
  const { resourceKind, resourceName, subTab } = navigationEntry;

  const [revealed, setRevealed] = useState(false);

  const { describeOutput, yamlOutput, loading, error } = useKubeDetail(
    resourceKind,
    resourceName,
    namespace,
  );

  // RC-9: toggle secret reveal with 'r' key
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

  function renderSubTabContent() {
    if (loading) {
      return (
        <Box>
          <Text color="gray">Loading…</Text>
        </Box>
      );
    }

    if (error) {
      return (
        <Box>
          <Text color="red">Error: {error}</Text>
        </Box>
      );
    }

    switch (activeSubTabKey) {
      case 'overview': {
        const lines = describeOutput.split('\n').slice(0, viewportHeight);
        return (
          <Box flexDirection="column">
            {lines.map((line, i) => (
              <Text key={i}>{line}</Text>
            ))}
          </Box>
        );
      }

      case 'yaml': {
        const isSecret = tabConfig.key === 'secrets';
        const displayYaml =
          isSecret && !revealed ? redactSecretYaml(yamlOutput) : yamlOutput;

        return (
          <Box flexDirection="column">
            {isSecret && (
              <Box marginBottom={1}>
                <Text color="gray">
                  {revealed
                    ? 'Values revealed. Press r to redact.'
                    : 'Values redacted. Press r to reveal.'}
                </Text>
              </Box>
            )}
            <Text>{displayYaml}</Text>
          </Box>
        );
      }

      case 'events': {
        const eventsText = extractEvents(describeOutput);
        return (
          <Box flexDirection="column">
            <Text>{eventsText}</Text>
          </Box>
        );
      }

      case 'pods':
        return (
          <Box>
            <Text color="gray">Sub-tab: Pods (rendered by parent)</Text>
          </Box>
        );

      case 'containers':
        return (
          <Box>
            <Text color="gray">Sub-tab: Containers (rendered by parent)</Text>
          </Box>
        );

      case 'endpoints':
        return (
          <Box>
            <Text color="gray">Sub-tab: Endpoints (rendered by parent)</Text>
          </Box>
        );

      default:
        return (
          <Box>
            <Text color="gray">
              Sub-tab: {activeSubTabKey} (rendered by parent)
            </Text>
          </Box>
        );
    }
  }

  return (
    <Box flexDirection="column">
      <TabBar tabs={subTabConfigs} activeIndex={subTab} />
      <Box marginTop={1}>{renderSubTabContent()}</Box>
    </Box>
  );
}
