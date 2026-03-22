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
      borderColor="#61dafb"
      paddingX={1}
      paddingY={0}
      width={width}
    >
      <Box marginBottom={1}>
        <Text color="#61dafb" bold>{title}</Text>
        <Text color="#444">{' '}(Esc to close)</Text>
      </Box>
      {children}
    </Box>
  );
}
