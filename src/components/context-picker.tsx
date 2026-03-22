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
        <Text color={T.accent} bold>{T.sym.helm} kdash</Text>
        <Text color={T.fgDim}>{' ─ '}kubernetes dashboard</Text>
      </Box>

      <Box marginBottom={1}>
        <Text color={T.fgMuted}>Connect to a cluster:</Text>
      </Box>

      <Box flexDirection="column" borderStyle="round" borderColor={T.border} paddingX={1}>
        {contexts.map((ctx, i) => {
          const sel = i === selectedIndex;
          return (
            <Box key={ctx.name} flexDirection="row">
              <Text
                color={sel ? T.fgBright : T.fgMuted}
                backgroundColor={sel ? T.bgHighlight : undefined}
                bold={sel}
              >
                {sel ? ` ${T.sym.sel} ` : '   '}
                {ctx.name}
              </Text>
              {ctx.isCurrent && (
                <Text color={T.dot} backgroundColor={sel ? T.bgHighlight : undefined}>
                  {' '}current
                </Text>
              )}
              <Text color={T.fgDim} backgroundColor={sel ? T.bgHighlight : undefined}>
                {'  '}{ctx.cluster}{'  '}
              </Text>
            </Box>
          );
        })}
      </Box>

      <Box marginTop={1}>
        <Text color={T.accent} bold>j/k</Text>
        <Text color={T.fgDim}> navigate  </Text>
        <Text color={T.accent} bold>↵</Text>
        <Text color={T.fgDim}> connect</Text>
      </Box>
    </Box>
  );
}
