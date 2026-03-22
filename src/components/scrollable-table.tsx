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
  if (['pending', 'terminating', 'warning', 'unknown', 'containercreating'].includes(v)) return T.warn;
  if (['failed', 'crashloopbackoff', 'error', 'notready', 'false', 'imagepullbackoff', 'evicted'].includes(v)) return T.err;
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

function colWidth(col: ResourceColumn, rows: ResourceRow[]): number {
  let max = col.label.length;
  for (const row of rows) {
    const v = row.cells[col.key] ?? '';
    if (v.length > max) max = v.length;
  }
  return Math.min(max + 2, 48);
}

export function ScrollableTable({ columns, rows, selectedIndex, viewportHeight, filterText }: ScrollableTableProps) {
  const filtered = filterText
    ? rows.filter(r => Object.values(r.cells).some(v => v.toLowerCase().includes(filterText.toLowerCase())))
    : rows;

  const total = filtered.length;
  const visible = Math.max(1, viewportHeight - 3);
  let start = 0;
  if (selectedIndex >= start + visible) start = selectedIndex - visible + 1;
  if (selectedIndex < start) start = selectedIndex;
  if (start + visible > total) start = Math.max(0, total - visible);

  const shown = filtered.slice(start, start + visible);
  const widths = columns.map(c => colWidth(c, filtered));

  if (total === 0) {
    return (
      <Box flexDirection="column" paddingX={2} paddingY={1}>
        <Box flexDirection="row" marginBottom={1}>
          <Text>{'  '}</Text>
          {columns.map((col, i) => (
            <Box key={col.key} width={widths[i]}>
              <Text color={T.fgDim}>{col.label}</Text>
            </Box>
          ))}
        </Box>
        <Text color={T.fgDim}>
          {'  '}No resources in this namespace {T.sym.nav} press <Text color={T.accent} bold>n</Text> to switch
        </Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* Column headers */}
      <Box flexDirection="row" paddingX={1}>
        <Box width={3}><Text>{' '}</Text></Box>
        {columns.map((col, i) => (
          <Box key={col.key} width={widths[i]}>
            <Text color={T.fgMuted} underline>{col.label.padEnd(widths[i])}</Text>
          </Box>
        ))}
      </Box>

      {/* Data rows */}
      {shown.map((row, vi) => {
        const idx = start + vi;
        const sel = idx === selectedIndex;

        return (
          <Box key={row.name + idx} flexDirection="row" paddingX={1}>
            <Box width={3}>
              <Text color={sel ? T.accent : undefined} backgroundColor={sel ? T.bgHighlight : undefined} bold>
                {sel ? ` ${T.sym.sel}` : '  '}
              </Text>
            </Box>
            {columns.map((col, ci) => {
              const val = row.cells[col.key] ?? '';
              const sc = cellColor(col.key, val);

              // Status dot prefix
              let display = val;
              if (col.key === 'status' && sc) {
                display = `${T.sym.dot} ${val}`;
              }

              const color = sel ? T.fgBright : (sc ?? T.fg);
              return (
                <Box key={col.key} width={widths[ci]}>
                  <Text
                    color={color}
                    backgroundColor={sel ? T.bgHighlight : undefined}
                    bold={sel && ci === 0}
                  >
                    {display.slice(0, widths[ci] - 1).padEnd(widths[ci])}
                  </Text>
                </Box>
              );
            })}
          </Box>
        );
      })}

      {/* Scroll position */}
      {total > visible && (
        <Box paddingX={2}>
          <Text color={T.fgDim}>
            {'  '}{selectedIndex + 1}/{total}
            {start > 0 ? ` ${T.sym.up}` : '  '}
            {start + visible < total ? ` ${T.sym.down}` : '  '}
          </Text>
        </Box>
      )}
    </Box>
  );
}
