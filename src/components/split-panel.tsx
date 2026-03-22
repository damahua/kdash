import React from 'react';
import { Box, Text } from 'ink';
import { T } from '../theme.js';

interface SplitPanelProps {
  top: React.ReactNode;
  bottom: React.ReactNode;
  bottomTitle?: string;
  splitRatio?: number;
  totalHeight: number;
  isFullscreen?: boolean;
}

export function SplitPanel({ top, bottom, bottomTitle, splitRatio = 0.6, totalHeight, isFullscreen }: SplitPanelProps) {
  if (isFullscreen) {
    return <Box flexDirection="column" height={totalHeight}>{bottom}</Box>;
  }

  const topH = Math.floor(totalHeight * splitRatio);
  const botH = totalHeight - topH;

  return (
    <Box flexDirection="column">
      <Box height={topH} flexDirection="column">{top}</Box>
      <Box
        height={botH}
        flexDirection="column"
        borderStyle="round"
        borderColor={T.border}
      >
        {bottomTitle && (
          <Box paddingX={1}>
            <Text color={T.accent} bold>{bottomTitle}</Text>
          </Box>
        )}
        {bottom}
      </Box>
    </Box>
  );
}
