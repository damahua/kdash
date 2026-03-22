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
  const k = kind.toLowerCase();
  const common = [
    `kubectl describe ${k} ${name} -n ${ns}`,
    `kubectl get ${k} ${name} -o yaml -n ${ns}`,
    `kubectl delete ${k} ${name} -n ${ns}`,
  ];

  if (k === 'deployment') return [...common,
    `kubectl scale deployment ${name} --replicas=<N> -n ${ns}`,
    `kubectl rollout restart deployment/${name} -n ${ns}`,
  ];
  if (k === 'statefulset') return [...common,
    `kubectl scale statefulset ${name} --replicas=<N> -n ${ns}`,
    `kubectl rollout restart statefulset/${name} -n ${ns}`,
  ];
  if (k === 'pod') return [...common,
    `kubectl exec -it ${name} -n ${ns} -- /bin/sh`,
    `kubectl port-forward ${name} <local>:<remote> -n ${ns}`,
    `kubectl logs ${name} --tail=100 -n ${ns}`,
  ];
  if (k === 'service') return [...common,
    `kubectl port-forward svc/${name} <local>:<remote> -n ${ns}`,
  ];
  return common;
}

export function CommandOverlay({ resourceKind, resourceName, namespace, onClose, onStatus }: CommandOverlayProps) {
  const commands = getCommands(resourceKind, resourceName, namespace);

  useInput((input, key) => {
    if (key.escape) { onClose(); return; }
    const num = parseInt(input, 10);
    if (!isNaN(num) && num >= 1 && num <= commands.length) {
      const ok = copyToClipboard(commands[num - 1]);
      onStatus(ok ? `${T.sym.check} Copied: ${commands[num - 1]}` : `${T.sym.cross} Clipboard unavailable`);
      onClose();
    }
  });

  return (
    <Overlay title={`${resourceKind}/${resourceName}`} width={72}>
      <Box flexDirection="column">
        <Box marginBottom={1}>
          <Text color={T.fgMuted}>Press number to copy command:</Text>
        </Box>
        {commands.map((cmd, i) => (
          <Box key={cmd} flexDirection="row">
            <Text color={T.accent} bold>{` ${i + 1} `}</Text>
            <Text color={T.fg}>{cmd}</Text>
          </Box>
        ))}
      </Box>
    </Overlay>
  );
}
