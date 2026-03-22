import React from 'react';
import { Box, Text } from 'ink';
import { NavigationEntry } from '../types.js';
import { T } from '../theme.js';

interface BreadcrumbProps {
  context: string;
  namespace: string;
  activeTabLabel: string;
  navigationStack: NavigationEntry[];
  resourceCount?: number;
}

export function Breadcrumb({ context, namespace, activeTabLabel, navigationStack, resourceCount }: BreadcrumbProps) {
  const crumbs = navigationStack.map(e => e.resourceName);

  return (
    <Box
      borderStyle="round"
      borderColor={T.border}
      paddingX={1}
      flexDirection="row"
      justifyContent="space-between"
    >
      <Box flexDirection="row">
        <Text color={T.accent} bold>{'☸ '}</Text>
        <Text color={T.fg} bold>{context}</Text>
        <Text color={T.fgDim}>{' │ '}</Text>
        <Text color={T.info}>ns:</Text>
        <Text color={T.fg} bold>{namespace}</Text>
        <Text color={T.fgDim}>{' │ '}</Text>
        <Text color={T.fg}>{activeTabLabel}</Text>
        {crumbs.map((c, i) => (
          <React.Fragment key={i}>
            <Text color={T.fgDim}>{' › '}</Text>
            <Text color={T.fgBright} bold>{c}</Text>
          </React.Fragment>
        ))}
      </Box>
      <Box>
        {resourceCount !== undefined && resourceCount > 0 && (
          <Text color={T.fgMuted}>{resourceCount} items</Text>
        )}
      </Box>
    </Box>
  );
}
