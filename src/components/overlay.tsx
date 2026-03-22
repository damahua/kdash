import React from 'react';
import { Box, Text } from 'ink';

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
      borderColor="cyan"
      width={width}
    >
      <Box flexDirection="row" gap={1}>
        <Text color="cyan" bold>
          {title}
        </Text>
        <Text color="gray">(Esc to close)</Text>
      </Box>
      {children}
    </Box>
  );
}
