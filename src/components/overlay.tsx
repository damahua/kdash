import React from 'react';
import { Box, Text } from 'ink';
import { T } from '../theme.js';

interface OverlayProps {
  title: string;
  children: React.ReactNode;
  width?: number;
}

export function Overlay({ title, children, width }: OverlayProps) {
  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={T.accent}
      paddingX={1}
      width={width}
    >
      <Box marginBottom={1} flexDirection="row" justifyContent="space-between">
        <Text color={T.accent} bold>{title}</Text>
        <Text color={T.fgDim}>esc to close</Text>
      </Box>
      {children}
    </Box>
  );
}
