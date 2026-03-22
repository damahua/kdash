import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { KubeContext } from '../types.js';
import { T } from '../theme.js';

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
      <Box marginBottom={1}>
        <Text color={T.accent} bold>kdash</Text>
        <Text color={T.fgDim}> — kubernetes dashboard</Text>
      </Box>

      <Box marginBottom={1}>
        <Text color={T.fgMuted}>Select a context to connect:</Text>
      </Box>

      {contexts.map((ctx, i) => {
        const sel = i === selectedIndex;
        return (
          <Box key={ctx.name}>
            <Text
              color={sel ? T.fgBright : T.fgMuted}
              backgroundColor={sel ? T.bgHighlight : undefined}
              bold={sel}
            >
              {sel ? ' ▌ ' : '   '}
              {ctx.name}
            </Text>
            {ctx.isCurrent && <Text color={T.dot} backgroundColor={sel ? T.bgHighlight : undefined}>{' ●'}</Text>}
            <Text color={sel ? T.fgDim : T.fgDim} backgroundColor={sel ? T.bgHighlight : undefined}>
              {'  '}{ctx.cluster}{'  '}
            </Text>
          </Box>
        );
      })}

      <Box marginTop={1}>
        <Text color={T.accent}>j/k</Text>
        <Text color={T.fgDim}> navigate  </Text>
        <Text color={T.accent}>↵</Text>
        <Text color={T.fgDim}> connect</Text>
      </Box>
    </Box>
  );
}
