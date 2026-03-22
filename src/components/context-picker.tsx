import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { SelectList } from './select-list.js';
import { KubeContext } from '../types.js';

interface ContextPickerProps {
  contexts: KubeContext[];
  onSelect: (contextName: string) => void;
}

export function ContextPicker({ contexts, onSelect }: ContextPickerProps) {
  const defaultIndex = contexts.findIndex((c) => c.isCurrent);
  const [selectedIndex, setSelectedIndex] = useState(defaultIndex >= 0 ? defaultIndex : 0);

  useInput((_input, key) => {
    if (_input === 'j' || key.downArrow) {
      setSelectedIndex((i) => Math.min(i + 1, contexts.length - 1));
    } else if (_input === 'k' || key.upArrow) {
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (key.return) {
      const ctx = contexts[selectedIndex];
      if (ctx) {
        onSelect(ctx.name);
      }
    }
  });

  const items = contexts.map(({ name, cluster, isCurrent }) =>
    `${name}${isCurrent ? ' (current)' : ''} — ${cluster}`
  );

  return (
    <Box flexDirection="column" padding={1}>
      <Box marginBottom={1}>
        <Text color="cyan" bold>kdash</Text>
        <Text color="gray"> — Select Kubernetes context</Text>
      </Box>
      <SelectList items={items} selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
      <Box marginTop={1}>
        <Text color="gray">[j/k] navigate  [Enter] select</Text>
      </Box>
    </Box>
  );
}
