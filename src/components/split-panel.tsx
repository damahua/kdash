import React from 'react';
import { Box } from 'ink';

interface SplitPanelProps {
  top: React.ReactNode;
  bottom: React.ReactNode;
  splitRatio?: number;
  totalHeight: number;
  isFullscreen?: boolean;
}

export function SplitPanel({
  top,
  bottom,
  splitRatio = 0.6,
  totalHeight,
  isFullscreen,
}: SplitPanelProps) {
  if (isFullscreen) {
    return (
      <Box flexDirection="column" height={totalHeight}>
        {bottom}
      </Box>
    );
  }

  const topHeight = Math.floor(totalHeight * splitRatio);
  const bottomHeight = totalHeight - topHeight;

  return (
    <Box flexDirection="column">
      <Box height={topHeight} flexDirection="column">
        {top}
      </Box>
      <Box
        height={bottomHeight}
        flexDirection="column"
        borderStyle="single"
        borderTop={true}
        borderBottom={false}
        borderLeft={false}
        borderRight={false}
        borderColor="gray"
      >
        {bottom}
      </Box>
    </Box>
  );
}
