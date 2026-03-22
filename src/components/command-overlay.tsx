import React from 'react';
import { Box, Text, useInput } from 'ink';
import { Overlay } from './overlay.js';
import { copyToClipboard } from '../services/clipboard.js';
import { T } from '../theme.js';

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

  const k = kind.toLowerCase();
  if (k === 'deployment') return [...common,
    `kubectl scale deployment ${name} -n ${ns} --replicas=<N>`,
    `kubectl rollout restart deployment/${name} -n ${ns}`,
    `kubectl rollout status deployment/${name} -n ${ns}`,
  ];
  if (k === 'statefulset') return [...common,
    `kubectl scale statefulset ${name} -n ${ns} --replicas=<N>`,
    `kubectl rollout restart statefulset/${name} -n ${ns}`,
  ];
  if (k === 'pod') return [...common,
    `kubectl exec -it ${name} -n ${ns} -- /bin/sh`,
    `kubectl port-forward ${name} -n ${ns} <local>:<remote>`,
    `kubectl logs ${name} -n ${ns} --tail=100`,
  ];
  if (k === 'service') return [...common,
    `kubectl port-forward svc/${name} -n ${ns} <local>:<remote>`,
  ];
  return common;
}

export function CommandOverlay({ resourceKind, resourceName, namespace, onClose, onStatus }: CommandOverlayProps) {
  const commands = getCommands(resourceKind, resourceName, namespace);

  useInput((input, key) => {
    if (key.escape) { onClose(); return; }
    const num = parseInt(input, 10);
    if (!isNaN(num) && num >= 1 && num <= commands.length) {
      const success = copyToClipboard(commands[num - 1]);
      onStatus(success ? `Copied: ${commands[num - 1]}` : 'Clipboard not available');
      onClose();
    }
  });

  return (
    <Overlay title={`${resourceKind}/${resourceName}`} width={75}>
      <Box flexDirection="column">
        {commands.map((cmd, i) => (
          <Box key={cmd} flexDirection="row">
            <Text color={T.accent} bold>{`  ${i + 1} `}</Text>
            <Text color={T.fg}>{cmd}</Text>
          </Box>
        ))}
      </Box>
      <Box marginTop={1}>
        <Text color={T.fgDim}>Press number to copy to clipboard</Text>
      </Box>
    </Overlay>
  );
}
