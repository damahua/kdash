import React from 'react';
import { Box, Text } from 'ink';
import type { ResourceColumn, ResourceRow } from '../types.js';

interface ScrollableTableProps {
  columns: ResourceColumn[];
  rows: ResourceRow[];
  selectedIndex: number;
  viewportHeight: number;
  filterText?: string;
}

function getStatusColor(value: string): string | undefined {
  const v = value.toLowerCase();
  if (v === 'running' || v === 'ready' || v === 'active' || v === 'available') return '#50fa7b';
  if (v === 'pending' || v === 'terminating' || v === 'warning') return '#f1fa8c';
  if (v === 'failed' || v === 'crashloopbackoff' || v === 'error' || v === 'notready') return '#ff5555';
  if (v === 'succeeded' || v === 'completed') return '#8be9fd';
  return undefined;
}

function getCellColor(columnKey: string, value: string): string | undefined {
  const k = columnKey.toLowerCase();
  if (k === 'status' || k === 'type') return getStatusColor(value);
  if (k === 'ready') {
    if (value.includes('/')) {
      const [cur, total] = value.split('/');
      return cur === total ? '#50fa7b' : '#ff5555';
    }
  }
  return undefined;
}

function calcColumnWidth(column: ResourceColumn, rows: ResourceRow[]): number {
  let max = column.label.length;
  for (const row of rows) {
    const val = row.cells[column.key] ?? '';
    if (val.length > max) max = val.length;
  }
  return Math.min(max + 1, 45);
}

export function ScrollableTable({
  columns,
  rows,
  selectedIndex,
  viewportHeight,
  filterText,
}: ScrollableTableProps) {
  const filteredRows = filterText
    ? rows.filter((row) =>
        Object.values(row.cells).some((val) =>
          val.toLowerCase().includes(filterText.toLowerCase())
        )
      )
    : rows;

  const total = filteredRows.length;
  const visibleCount = Math.max(1, viewportHeight - 2);

  let startIndex = 0;
  if (selectedIndex >= startIndex + visibleCount) {
    startIndex = selectedIndex - visibleCount + 1;
  }
  if (selectedIndex < startIndex) {
    startIndex = selectedIndex;
  }
  if (startIndex + visibleCount > total) {
    startIndex = Math.max(0, total - visibleCount);
  }

  const visibleRows = filteredRows.slice(startIndex, startIndex + visibleCount);
  const colWidths = columns.map((col) => calcColumnWidth(col, filteredRows));

  if (total === 0) {
    return (
      <Box flexDirection="column" paddingLeft={1}>
        <Box flexDirection="row" marginBottom={0}>
          {columns.map((col, ci) => (
            <Box key={col.key} width={colWidths[ci] + 2}>
              <Text color="#6272a4" bold>{col.label}</Text>
            </Box>
          ))}
        </Box>
        <Text color="#555" dimColor>
          {filterText ? `  No matches for "${filterText}"` : '  No resources in this namespace'}
        </Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" paddingLeft={1}>
      {/* Header */}
      <Box flexDirection="row">
        <Box width={3}><Text> </Text></Box>
        {columns.map((col, ci) => (
          <Box key={col.key} width={colWidths[ci] + 2}>
            <Text color="#6272a4" bold>{col.label}</Text>
          </Box>
        ))}
      </Box>

      {/* Separator */}
      <Box>
        <Text color="#333">{'─'.repeat(colWidths.reduce((s, w) => s + w + 2, 3))}</Text>
      </Box>

      {/* Rows */}
      {visibleRows.map((row, vi) => {
        const absoluteIndex = startIndex + vi;
        const isSelected = absoluteIndex === selectedIndex;
        const rowBg = isSelected ? '#1a3a5c' : undefined;

        return (
          <Box key={row.name + absoluteIndex} flexDirection="row">
            <Box width={3}>
              <Text color="#61dafb" backgroundColor={rowBg}>
                {isSelected ? ' ▸ ' : '   '}
              </Text>
            </Box>
            {columns.map((col, ci) => {
              const val = row.cells[col.key] ?? '';
              const cellColor = getCellColor(col.key, val);
              const color = isSelected ? '#ffffff' : (cellColor ?? '#bbbbbb');
              return (
                <Box key={col.key} width={colWidths[ci] + 2}>
                  <Text color={color} backgroundColor={rowBg} bold={isSelected && ci === 0}>
                    {val.slice(0, colWidths[ci] + 1).padEnd(colWidths[ci] + 1)}
                  </Text>
                </Box>
              );
            })}
          </Box>
        );
      })}

      {/* Footer */}
      {total > visibleCount && (
        <Box marginTop={0}>
          <Text color="#555">
            {'   '}↕ {selectedIndex + 1}/{total}
            {startIndex > 0 ? ' ↑' : '  '}
            {startIndex + visibleCount < total ? ' ↓' : '  '}
          </Text>
        </Box>
      )}
    </Box>
  );
}
