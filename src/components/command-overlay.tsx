import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { Overlay } from './overlay.js';
import { copyToClipboard } from '../services/clipboard.js';

interface CommandOverlayProps {
  resourceKind: string;
  resourceName: string;
  namespace: string;
  onClose: () => void;
  onStatus: (message: string) => void;
}

function getCommands(kind: string, name: string, ns: string): string[] {
  const common = [
    `kubectl delete ${kind.toLowerCase()} ${name} -n ${ns}`,
    `kubectl get ${kind.toLowerCase()} ${name} -n ${ns} -o yaml`,
    `kubectl describe ${kind.toLowerCase()} ${name} -n ${ns}`,
  ];

  const normalizedKind = kind.toLowerCase();

  if (normalizedKind === 'deployment') {
    return [
      ...common,
      `kubectl scale deployment ${name} -n ${ns} --replicas=1`,
      `kubectl rollout restart deployment/${name} -n ${ns}`,
      `kubectl rollout status deployment/${name} -n ${ns}`,
    ];
  }

  if (normalizedKind === 'statefulset') {
    return [
      ...common,
      `kubectl scale statefulset ${name} -n ${ns} --replicas=1`,
      `kubectl rollout restart statefulset/${name} -n ${ns}`,
    ];
  }

  if (normalizedKind === 'pod') {
    return [
      ...common,
      `kubectl exec -it ${name} -n ${ns} -- /bin/sh`,
      `kubectl port-forward ${name} -n ${ns} 8080:8080`,
      `kubectl logs ${name} -n ${ns}`,
    ];
  }

  if (normalizedKind === 'service') {
    return [
      ...common,
      `kubectl port-forward svc/${name} -n ${ns} 8080:8080`,
    ];
  }

  return common;
}

export function CommandOverlay({
  resourceKind,
  resourceName,
  namespace,
  onClose,
  onStatus,
}: CommandOverlayProps) {
  const commands = getCommands(resourceKind, resourceName, namespace);

  useInput((input, key) => {
    if (key.escape) {
      onClose();
      return;
    }

    const num = parseInt(input, 10);
    if (!isNaN(num) && num >= 1 && num <= commands.length) {
      const command = commands[num - 1];
      const success = copyToClipboard(command);
      if (success) {
        onStatus(`Copied: ${command}`);
      } else {
        onStatus('Failed to copy to clipboard');
      }
      onClose();
    }
  });

  return (
    <Overlay title={`kubectl commands — ${resourceKind}/${resourceName}`} width={70}>
      <Box flexDirection="column">
        {commands.map((cmd, index) => (
          <Text key={cmd}>
            <Text color="cyan" bold>{`[${index + 1}] `}</Text>
            <Text>{cmd}</Text>
          </Text>
        ))}
      </Box>
    </Overlay>
  );
}
