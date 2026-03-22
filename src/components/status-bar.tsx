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

function getKeybindingHints(mode: InputMode, panelType: string | null): string {
  if (mode === 'normal') {
    if (panelType) {
      return '[Tab] switch pane  [f] fullscreen  [Esc] close  [/] filter';
    }
    return '[j/k] nav  [Enter] drill  [1-8] tab  [n] namespace  [a] AI  [l] logs  [y] cmds  [?] help  [q] quit';
  }
  if (mode === 'input') {
    return '[Enter] submit  [Esc] cancel';
  }
  if (mode === 'panel') {
    return '[j/k] scroll  [g/G] top/bottom  [f] fullscreen  [Esc] close  [Tab] switch pane';
  }
  if (mode === 'overlay') {
    return '[j/k] navigate  [Enter] select  [Esc] close';
  }
  return '';
}

function formatRefreshTime(lastRefresh: number): string {
  const date = new Date(lastRefresh);
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  const s = date.getSeconds().toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function StatusBar({ mode, statusMessage, lastRefresh, error, panelType }: StatusBarProps) {
  return (
    <Box flexDirection="row" justifyContent="space-between">
      <Box>
        {error ? (
          <Text color="red">{error}</Text>
        ) : statusMessage ? (
          <Text color="yellow">{statusMessage}</Text>
        ) : (
          <Text color="gray">{getKeybindingHints(mode, panelType)}</Text>
        )}
      </Box>
      {lastRefresh !== null && (
        <Text color="gray">refreshed {formatRefreshTime(lastRefresh)}</Text>
      )}
    </Box>
  );
}
