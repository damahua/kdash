import React from 'react';
import { Box, Text } from 'ink';
import { NavigationEntry } from '../types.js';

interface BreadcrumbProps {
  context: string;
  namespace: string;
  activeTabLabel: string;
  navigationStack: NavigationEntry[];
}

export function Breadcrumb({ context, namespace, activeTabLabel, navigationStack }: BreadcrumbProps) {
  const segments = [context, namespace, activeTabLabel, ...navigationStack.map(e => e.resourceName)];

  return (
    <Box flexDirection="row">
      <Text color="#ff6b6b" bold>{'▶ '}</Text>
      <Text color="#61dafb" bold>kdash</Text>
      {segments.map((seg, i) => (
        <React.Fragment key={i}>
          <Text color="#555"> {'›'} </Text>
          <Text color={i === segments.length - 1 ? '#ffffff' : '#888'} bold={i === segments.length - 1}>
            {seg}
          </Text>
        </React.Fragment>
      ))}
    </Box>
  );
}
