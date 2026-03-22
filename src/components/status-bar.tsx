import React from 'react';
import { Box, Text } from 'ink';
import { InputMode } from '../types.js';

interface StatusBarProps {
  mode: InputMode;
  statusMessage: string | null;
  lastRefresh: number | null;
  error: string | null;
  panelType: string | null;
}

interface KeyHint {
  key: string;
  label: string;
}

function getHints(mode: InputMode, panelType: string | null): KeyHint[] {
  if (mode === 'input') {
    return [
      { key: 'Enter', label: 'submit' },
      { key: 'Esc', label: 'cancel' },
    ];
  }
  if (mode === 'panel') {
    return [
      { key: 'j/k', label: 'scroll' },
      { key: 'g/G', label: 'top/btm' },
      { key: 'f', label: 'fullscr' },
      { key: 'Tab', label: 'pane' },
      { key: 'Esc', label: 'close' },
    ];
  }
  if (mode === 'overlay') {
    return [
      { key: 'j/k', label: 'navigate' },
      { key: 'Enter', label: 'select' },
      { key: 'Esc', label: 'close' },
    ];
  }
  // normal
  if (panelType) {
    return [
      { key: 'Tab', label: 'pane' },
      { key: 'f', label: 'fullscr' },
      { key: 'Esc', label: 'close' },
      { key: '/', label: 'filter' },
    ];
  }
  return [
    { key: 'j/k', label: 'nav' },
    { key: '↵', label: 'open' },
    { key: '1-8', label: 'tab' },
    { key: 'n', label: 'ns' },
    { key: 'l', label: 'logs' },
    { key: 'a', label: 'ai' },
    { key: 'y', label: 'cmd' },
    { key: '?', label: 'help' },
    { key: 'q', label: 'quit' },
  ];
}

function formatRefreshTime(lastRefresh: number): string {
  const date = new Date(lastRefresh);
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  const s = date.getSeconds().toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function StatusBar({ mode, statusMessage, lastRefresh, error, panelType }: StatusBarProps) {
  if (error) {
    return (
      <Box>
        <Text color="#1a1a2e" backgroundColor="#ff5555" bold>{' ERROR '}</Text>
        <Text color="#ff5555">{' '}{error}</Text>
      </Box>
    );
  }

  if (statusMessage) {
    return (
      <Box>
        <Text color="#1a1a2e" backgroundColor="#f1fa8c" bold>{' INFO '}</Text>
        <Text color="#f1fa8c">{' '}{statusMessage}</Text>
      </Box>
    );
  }

  const hints = getHints(mode, panelType);

  return (
    <Box flexDirection="row" justifyContent="space-between">
      <Box flexDirection="row" gap={0}>
        {hints.map((h, i) => (
          <React.Fragment key={h.key}>
            <Text color="#61dafb" bold>{h.key}</Text>
            <Text color="#555">{' '}{h.label}</Text>
            {i < hints.length - 1 && <Text color="#333">{' │ '}</Text>}
          </React.Fragment>
        ))}
      </Box>
      {lastRefresh !== null && (
        <Text color="#444">{'⟳ '}{formatRefreshTime(lastRefresh)}</Text>
      )}
    </Box>
  );
}
