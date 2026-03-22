import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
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
      if (ctx) onSelect(ctx.name);
    }
  });

  return (
    <Box flexDirection="column" paddingX={2} paddingY={1}>
      <Box marginBottom={1} flexDirection="column">
        <Text color="#61dafb" bold>
          {'  ╔═╗ ┌─┐ ┌─┐ ┌─┐ ┬ ┬'}
        </Text>
        <Text color="#61dafb" bold>
          {'  ╠═╝ ├─┤ └─┐ ├─┤ ├─┤'}
        </Text>
        <Text color="#61dafb" bold>
          {'  ╩   ┴ ┴ └─┘ ┴ ┴ ┴ ┴  '}
          <Text color="#888">kdash v0.1.0</Text>
        </Text>
      </Box>

      <Box marginBottom={1}>
        <Text color="#888">Select a Kubernetes context to connect:</Text>
      </Box>

      {contexts.map((ctx, i) => {
        const isSelected = i === selectedIndex;
        return (
          <Box key={ctx.name}>
            <Text
              color={isSelected ? '#ffffff' : '#666'}
              backgroundColor={isSelected ? '#1a3a5c' : undefined}
              bold={isSelected}
            >
              {isSelected ? ' ▸ ' : '   '}
              {ctx.name}
              {ctx.isCurrent ? <Text color="#50fa7b"> ●</Text> : ''}
              <Text color={isSelected ? '#888' : '#444'}>{' — '}{ctx.cluster}</Text>
              {'  '}
            </Text>
          </Box>
        );
      })}

      <Box marginTop={1}>
        <Text color="#61dafb" bold>j/k</Text>
        <Text color="#555"> navigate</Text>
        <Text color="#333"> │ </Text>
        <Text color="#61dafb" bold>↵</Text>
        <Text color="#555"> connect</Text>
      </Box>
    </Box>
  );
}
