import React, { useState, useEffect, useRef } from 'react';
import { useInput } from 'ink';
import { StreamViewer } from './stream-viewer.js';
import { KubeLogStream } from '../services/kube-logs.js';

const MAX_LINES = 10000;

interface LogPanelProps {
  pod: string;
  namespace: string;
  container?: string;
  viewportHeight: number;
  isFocused: boolean;
}

export function LogPanel({ pod, namespace, container, viewportHeight, isFocused }: LogPanelProps) {
  const [lines, setLines] = useState<string[]>([]);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isLive, setIsLive] = useState(true);
  const streamRef = useRef<KubeLogStream | null>(null);

  const startStream = (previous = false) => {
    if (streamRef.current) {
      streamRef.current.stop();
    }
    const stream = new KubeLogStream(pod, namespace, container);
    streamRef.current = stream;

    stream.on('line', (line: string) => {
      setLines(prev => {
        const next = [...prev, line];
        return next.length > MAX_LINES ? next.slice(next.length - MAX_LINES) : next;
      });
    });

    stream.start({ previous });
    setIsLive(true);
  };

  useEffect(() => {
    startStream();
    return () => {
      streamRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll to bottom when live and not paused
  useEffect(() => {
    if (isLive && !isPaused) {
      const maxOffset = Math.max(0, lines.length - viewportHeight);
      setScrollOffset(maxOffset);
    }
  }, [lines, isLive, isPaused, viewportHeight]);

  useInput(
    (input, key) => {
      if (input === 'p') {
        setIsPaused(prev => !prev);
      } else if (input === 'P') {
        setLines([]);
        setScrollOffset(0);
        setIsPaused(false);
        startStream(true);
      } else if (input === 'j' || key.downArrow) {
        setIsPaused(true);
        setScrollOffset(prev => Math.min(prev + 1, Math.max(0, lines.length - viewportHeight)));
      } else if (input === 'k' || key.upArrow) {
        setIsPaused(true);
        setScrollOffset(prev => Math.max(0, prev - 1));
      } else if (input === 'g') {
        setScrollOffset(0);
      } else if (input === 'G') {
        setScrollOffset(Math.max(0, lines.length - viewportHeight));
        setIsPaused(false);
      }
    },
    { isActive: isFocused },
  );

  const title = `LOGS: ${pod}${container ? ` (${container})` : ''}`;

  return (
    <StreamViewer
      lines={lines}
      scrollOffset={scrollOffset}
      viewportHeight={viewportHeight}
      title={title}
      isLive={isLive}
      isPaused={isPaused}
    />
  );
}
