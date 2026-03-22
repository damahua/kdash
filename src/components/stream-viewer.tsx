import React from 'react';
import { Box, Text } from 'ink';

interface StreamViewerProps {
  lines: string[];
  scrollOffset: number;
  viewportHeight: number;
  title?: string;
  isLive?: boolean;
  isPaused?: boolean;
}

export function StreamViewer({
  lines,
  scrollOffset,
  viewportHeight,
  title,
  isLive,
  isPaused,
}: StreamViewerProps) {
  const visibleLines = lines.slice(scrollOffset, scrollOffset + viewportHeight);

  return (
    <Box flexDirection="column">
      <Box flexDirection="row" gap={1}>
        {title && (
          <Text color="cyan" bold>
            {title}
          </Text>
        )}
        {isLive && <Text color="red">● LIVE</Text>}
        {isPaused && <Text color="yellow">⏸ PAUSED</Text>}
        <Text color="gray">{lines.length} lines</Text>
      </Box>
      {visibleLines.map((line, i) => (
        <Text key={scrollOffset + i}>{line}</Text>
      ))}
    </Box>
  );
}
