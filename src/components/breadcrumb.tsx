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
  const drillCrumbs = navigationStack.map(e => e.resourceName);

  return (
    <Box
      borderStyle="round"
      borderColor={T.border}
      paddingX={1}
      flexDirection="row"
      justifyContent="space-between"
    >
      <Box flexDirection="row">
        <Text color={T.accent} bold>{T.sym.helm} </Text>
        <Text color={T.fg} bold>{context}</Text>
        <Text color={T.fgDim}> {T.sym.bar} </Text>
        <Text color={T.namespace} bold>{namespace}</Text>
        <Text color={T.fgDim}> {T.sym.bar} </Text>
        <Text color={T.fgMuted}>{activeTabLabel}</Text>
        {drillCrumbs.map((c, i) => (
          <React.Fragment key={i}>
            <Text color={T.fgDim}> {T.sym.nav} </Text>
            <Text color={T.fgBright} bold>{c}</Text>
          </React.Fragment>
        ))}
      </Box>
      <Box gap={1}>
        {resourceCount !== undefined && resourceCount > 0 && (
          <Text color={T.fgDim}>{resourceCount} items</Text>
        )}
      </Box>
    </Box>
  );
}
