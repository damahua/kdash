#!/usr/bin/env node
import { execSync } from 'child_process';
import React from 'react';
import { render } from 'ink';
import { KubeClient } from '../src/services/kube-client.js';
import { AiService } from '../src/services/ai-service.js';
import { ContextPicker } from '../src/components/context-picker.js';
import { App } from '../src/app.js';
import { MIN_TERMINAL_COLS, MIN_TERMINAL_ROWS } from '../src/constants.js';

async function main() {
  // Check minimum terminal size
  const cols = process.stdout.columns ?? 80;
  const rows = process.stdout.rows ?? 24;
  if (cols < MIN_TERMINAL_COLS || rows < MIN_TERMINAL_ROWS) {
    console.warn(
      `\x1b[33mWarning: Terminal size ${cols}x${rows} is below recommended ${MIN_TERMINAL_COLS}x${MIN_TERMINAL_ROWS}. UI may be cramped.\x1b[0m`,
    );
  }

  // Check kubectl
  try {
    execSync('which kubectl', { stdio: 'pipe' });
  } catch {
    console.error(
      '\x1b[31mError: kubectl not found in PATH.\x1b[0m\n' +
      'Install kubectl: https://kubernetes.io/docs/tasks/tools/',
    );
    process.exit(1);
  }

  // Check cluster connectivity
  try {
    execSync('kubectl cluster-info', { stdio: 'pipe', timeout: 10_000 });
  } catch {
    console.error(
      '\x1b[31mError: Cannot connect to Kubernetes cluster.\x1b[0m\n' +
      'Check your kubeconfig and cluster status.',
    );
    process.exit(1);
  }

  // Check claude CLI (optional)
  const aiAvailable = AiService.isAvailable();
  if (!aiAvailable) {
    console.warn(
      '\x1b[33mNote: claude CLI not found. AI features (press a) disabled.\x1b[0m\n' +
      'Install: https://claude.ai/download',
    );
  }

  // Initialize kube client
  const client = new KubeClient();
  const contexts = client.getContexts();

  if (contexts.length === 0) {
    console.error('\x1b[31mError: No Kubernetes contexts found in kubeconfig.\x1b[0m');
    process.exit(1);
  }

  // Context picker
  const selectedContext = await new Promise<string>((resolve) => {
    const { unmount } = render(
      React.createElement(ContextPicker, {
        contexts,
        onSelect: (ctx: string) => {
          unmount();
          resolve(ctx);
        },
      }),
    );
  });

  client.setContext(selectedContext);

  // Launch main app — RC-6: respect NO_COLOR
  const { waitUntilExit } = render(
    React.createElement(App, {
      client,
      initialContext: selectedContext,
      aiAvailable,
    }),
    {
      // If NO_COLOR is set, disable colors
      ...(process.env.NO_COLOR ? { colorLevel: 0 } : {}),
    } as any,
  );

  await waitUntilExit();
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
