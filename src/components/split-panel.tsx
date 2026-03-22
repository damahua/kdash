import React from 'react';
import { Box, Text } from 'ink';
import { T } from '../theme.js';

interface SplitPanelProps {
  top: React.ReactNode;
  bottom: React.ReactNode;
  splitRatio?: number;
  totalHeight: number;
  isFullscreen?: boolean;
}

export function SplitPanel({ top, bottom, splitRatio = 0.6, totalHeight, isFullscreen }: SplitPanelProps) {
  if (isFullscreen) {
    return <Box flexDirection="column" height={totalHeight}>{bottom}</Box>;
  }

  const topH = Math.floor(totalHeight * splitRatio);
  const botH = totalHeight - topH - 1; // -1 for separator

  return (
    <Box flexDirection="column">
      <Box height={topH} flexDirection="column">{top}</Box>
      <Box><Text color={T.fgDim}>{'─'.repeat(80)}</Text></Box>
      <Box height={botH} flexDirection="column">{bottom}</Box>
    </Box>
  );
}
