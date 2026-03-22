import React from 'react';
import { Box, Text } from 'ink';
import { InputMode } from '../types.js';
import { T } from '../theme.js';

interface StatusBarProps {
  mode: InputMode;
  statusMessage: string | null;
  lastRefresh: number | null;
  error: string | null;
  panelType: string | null;
}

interface Hint { key: string; label: string }

function hints(mode: InputMode, panel: string | null): Hint[] {
  if (mode === 'input') return [{ key: '↵', label: 'apply' }, { key: 'esc', label: 'cancel' }];
  if (mode === 'panel') return [
    { key: 'j/k', label: 'scroll' }, { key: 'g/G', label: 'ends' },
    { key: 'f', label: 'expand' }, { key: 'tab', label: 'pane' }, { key: 'esc', label: 'close' },
  ];
  if (mode === 'overlay') return [
    { key: 'j/k', label: 'nav' }, { key: '↵', label: 'select' }, { key: 'esc', label: 'back' },
  ];
  if (panel) return [
    { key: 'tab', label: 'pane' }, { key: 'f', label: 'expand' }, { key: 'esc', label: 'close' },
  ];
  return [
    { key: 'j/k', label: 'nav' }, { key: '↵', label: 'open' }, { key: '1-0', label: 'tab' },
    { key: '[]', label: 'cycle' }, { key: 'n', label: 'ns' }, { key: 'l', label: 'logs' },
    { key: 'a', label: 'ai' }, { key: 'y', label: 'cmd' }, { key: '?', label: 'help' }, { key: 'q', label: 'quit' },
  ];
}

function clock(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
}

export function StatusBar({ mode, statusMessage, lastRefresh, error, panelType }: StatusBarProps) {
  if (error) {
    return (
      <Box paddingX={1}>
        <Text color={T.err} bold>{T.sym.cross} </Text>
        <Text color={T.err}>{error}</Text>
      </Box>
    );
  }

  if (statusMessage) {
    return (
      <Box paddingX={1}>
        <Text color={T.warn}>{T.sym.dot} </Text>
        <Text color={T.warn}>{statusMessage}</Text>
      </Box>
    );
  }

  const h = hints(mode, panelType);

  return (
    <Box flexDirection="row" justifyContent="space-between" paddingX={1}>
      <Box flexDirection="row">
        {h.map((item, i) => (
          <React.Fragment key={item.key}>
            <Text color={T.accent} bold>{item.key}</Text>
            <Text color={T.fgDim}>{' '}{item.label}</Text>
            {i < h.length - 1 && <Text color={T.fgDim}>{'  '}</Text>}
          </React.Fragment>
        ))}
      </Box>
      {lastRefresh !== null && (
        <Text color={T.fgDim}>{'↻ '}{clock(lastRefresh)}</Text>
      )}
    </Box>
  );
}
