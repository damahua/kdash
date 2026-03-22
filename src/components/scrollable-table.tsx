import React from 'react';
import { Box, Text } from 'ink';
import type { ResourceColumn, ResourceRow } from '../types.js';
import { T } from '../theme.js';

interface ScrollableTableProps {
  columns: ResourceColumn[];
  rows: ResourceRow[];
  selectedIndex: number;
  viewportHeight: number;
  filterText?: string;
}

function statusColor(value: string): string | undefined {
  const v = value.toLowerCase();
  if (['running', 'ready', 'active', 'available', 'true'].includes(v)) return T.ok;
  if (['pending', 'terminating', 'warning', 'unknown'].includes(v)) return T.warn;
  if (['failed', 'crashloopbackoff', 'error', 'notready', 'false', 'imagepullbackoff'].includes(v)) return T.err;
  if (['succeeded', 'completed'].includes(v)) return T.info;
  return undefined;
}

function cellColor(key: string, value: string): string | undefined {
  const k = key.toLowerCase();
  if (k === 'status' || k === 'type') return statusColor(value);
  if (k === 'ready' && value.includes('/')) {
    const [cur, total] = value.split('/');
    return cur === total ? T.ok : T.err;
  }
  return undefined;
}

function colWidth(column: ResourceColumn, rows: ResourceRow[]): number {
  let max = column.label.length;
  for (const row of rows) {
    const v = row.cells[column.key] ?? '';
    if (v.length > max) max = v.length;
  }
  return Math.min(max + 2, 48);
}

export function ScrollableTable({ columns, rows, selectedIndex, viewportHeight, filterText }: ScrollableTableProps) {
  const filtered = filterText
    ? rows.filter(r => Object.values(r.cells).some(v => v.toLowerCase().includes(filterText.toLowerCase())))
    : rows;

  const total = filtered.length;
  const visible = Math.max(1, viewportHeight - 2);
  let start = 0;
  if (selectedIndex >= start + visible) start = selectedIndex - visible + 1;
  if (selectedIndex < start) start = selectedIndex;
  if (start + visible > total) start = Math.max(0, total - visible);

  const shown = filtered.slice(start, start + visible);
  const widths = columns.map(c => colWidth(c, filtered));
  const lineW = widths.reduce((s, w) => s + w, 0) + 4;

  if (total === 0) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Box flexDirection="row">
          <Text color={T.fgMuted} bold>{'   '}</Text>
          {columns.map((col, i) => (
            <Box key={col.key} width={widths[i]}>
              <Text color={T.fgMuted} bold>{col.label}</Text>
            </Box>
          ))}
        </Box>
        <Box><Text color={T.fgDim}>{'─'.repeat(lineW)}</Text></Box>
        <Box paddingLeft={3} marginTop={1}>
          <Text color={T.fgMuted} italic>
            {filterText ? `No matches for "${filterText}"` : 'No resources in this namespace'}
          </Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* Header */}
      <Box flexDirection="row">
        <Text>{'   '}</Text>
        {columns.map((col, i) => (
          <Box key={col.key} width={widths[i]}>
            <Text color={T.fgMuted} bold>{col.label}</Text>
          </Box>
        ))}
      </Box>

      {/* Separator */}
      <Box><Text color={T.fgDim}>{'─'.repeat(lineW)}</Text></Box>

      {/* Rows */}
      {shown.map((row, vi) => {
        const idx = start + vi;
        const sel = idx === selectedIndex;

        return (
          <Box key={row.name + idx} flexDirection="row">
            {/* Selection indicator — vertical bar accent */}
            <Text color={sel ? T.accent : undefined} backgroundColor={sel ? T.bgHighlight : undefined}>
              {sel ? ' ▌ ' : '   '}
            </Text>
            {columns.map((col, ci) => {
              const val = row.cells[col.key] ?? '';
              const sc = cellColor(col.key, val);
              const color = sel ? T.fgBright : (sc ?? T.fg);
              return (
                <Box key={col.key} width={widths[ci]}>
                  <Text
                    color={color}
                    backgroundColor={sel ? T.bgHighlight : undefined}
                    bold={sel && ci === 0}
                  >
                    {val.slice(0, widths[ci] - 1).padEnd(widths[ci])}
                  </Text>
                </Box>
              );
            })}
          </Box>
        );
      })}

      {/* Scroll position */}
      {total > visible && (
        <Box paddingLeft={1} marginTop={0}>
          <Text color={T.fgDim}>
            {'  '}{selectedIndex + 1}/{total}
            {start > 0 ? ' ▲' : '  '}
            {start + visible < total ? ' ▼' : '  '}
          </Text>
        </Box>
      )}
    </Box>
  );
}
