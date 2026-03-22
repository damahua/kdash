import React from 'react';
import { Box, Text } from 'ink';
import { T } from '../theme.js';

interface StreamViewerProps {
  lines: string[];
  scrollOffset: number;
  viewportHeight: number;
  title?: string;
  isLive?: boolean;
  isPaused?: boolean;
}

export function StreamViewer({ lines, scrollOffset, viewportHeight, title, isLive, isPaused }: StreamViewerProps) {
  const headerH = title ? 1 : 0;
  const available = viewportHeight - headerH;
  const start = Math.max(0, Math.min(scrollOffset, lines.length - available));
  const visible = lines.slice(start, start + available);

  return (
    <Box flexDirection="column">
      {title && (
        <Box flexDirection="row" justifyContent="space-between" paddingX={1}>
          <Text color={T.accent} bold>{title}</Text>
          <Box gap={2}>
            {isLive && !isPaused && <Text color={T.ok}>{T.sym.live} live</Text>}
            {isPaused && <Text color={T.warn}>{T.sym.pause} paused</Text>}
            <Text color={T.fgDim}>{lines.length} lines</Text>
          </Box>
        </Box>
      )}
      {visible.map((line, i) => (
        <Box key={start + i} paddingX={1}>
          <Text color={T.fg}>{line}</Text>
        </Box>
      ))}
    </Box>
  );
}
