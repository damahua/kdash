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

const STATUS_COLORS: Record<string, string> = {
  Running: 'green',
  Ready: 'green',
  Pending: 'yellow',
  Failed: 'red',
  CrashLoopBackOff: 'red',
};

function getCellColor(columnKey: string, value: string): string | undefined {
  const lowerKey = columnKey.toLowerCase();
  if (lowerKey === 'status' || lowerKey === 'ready') {
    return STATUS_COLORS[value];
  }
  return undefined;
}

function calcColumnWidth(column: ResourceColumn, rows: ResourceRow[]): number {
  let max = column.label.length;
  for (const row of rows) {
    const val = row.cells[column.key] ?? '';
    if (val.length > max) max = val.length;
  }
  return Math.min(max, 40);
}

export function ScrollableTable({
  columns,
  rows,
  selectedIndex,
  viewportHeight,
  filterText,
}: ScrollableTableProps) {
  // Client-side filtering
  const filteredRows = filterText
    ? rows.filter((row) =>
        Object.values(row.cells).some((val) =>
          val.toLowerCase().includes(filterText.toLowerCase())
        )
      )
    : rows;

  // Virtual scrolling: keep selectedIndex visible
  const total = filteredRows.length;
  const visibleCount = Math.max(1, viewportHeight - 1); // subtract 1 for header

  let startIndex = 0;
  if (selectedIndex >= startIndex + visibleCount) {
    startIndex = selectedIndex - visibleCount + 1;
  }
  if (selectedIndex < startIndex) {
    startIndex = selectedIndex;
  }
  // Clamp
  if (startIndex + visibleCount > total) {
    startIndex = Math.max(0, total - visibleCount);
  }

  const visibleRows = filteredRows.slice(startIndex, startIndex + visibleCount);

  // Column widths based on full filtered dataset for consistent layout
  const colWidths = columns.map((col) => calcColumnWidth(col, filteredRows));

  const showPositionIndicator = total > viewportHeight;

  if (total === 0) {
    return (
      <Box flexDirection="column">
        {/* Header */}
        <Box flexDirection="row">
          {columns.map((col, ci) => (
            <Box key={col.key} width={colWidths[ci] + 2}>
              <Text color="gray" bold>
                {col.label.padEnd(colWidths[ci])}
              </Text>
            </Box>
          ))}
        </Box>
        {/* Empty state */}
        <Box marginTop={1}>
          <Text color="gray">
            {filterText ? 'No matches' : 'No resources found'}
          </Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      {/* Header row */}
      <Box flexDirection="row">
        <Box width={2}>
          <Text> </Text>
        </Box>
        {columns.map((col, ci) => (
          <Box key={col.key} width={colWidths[ci] + 2}>
            <Text color="gray" bold>
              {col.label.padEnd(colWidths[ci])}
            </Text>
          </Box>
        ))}
      </Box>

      {/* Data rows */}
      {visibleRows.map((row, vi) => {
        const absoluteIndex = startIndex + vi;
        const isSelected = absoluteIndex === selectedIndex;
        return (
          <Box key={row.name} flexDirection="row">
            <Box width={2}>
              <Text color="cyan">{isSelected ? '▸' : ' '}</Text>
            </Box>
            {columns.map((col, ci) => {
              const val = row.cells[col.key] ?? '';
              const cellColor = getCellColor(col.key, val);
              const displayColor = isSelected
                ? 'cyan'
                : cellColor ?? undefined;
              return (
                <Box key={col.key} width={colWidths[ci] + 2}>
                  <Text color={displayColor}>
                    {val.padEnd(colWidths[ci])}
                  </Text>
                </Box>
              );
            })}
          </Box>
        );
      })}

      {/* Position indicator */}
      {showPositionIndicator && (
        <Box marginTop={1}>
          <Text color="gray">
            {selectedIndex + 1}/{total}
          </Text>
        </Box>
      )}
    </Box>
  );
}
