import React, { useState, useRef, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import { StreamViewer } from './stream-viewer.js';
import { TextInput } from './text-input.js';
import { AiService } from '../services/ai-service.js';
import type { AiExchange } from '../types.js';

interface AiPanelProps {
  describeOutput: string;
  aiHistory: AiExchange[];
  viewportHeight: number;
  isFocused: boolean;
  onAddExchange: (question: string, answer: string) => void;
}

export function AiPanel({
  describeOutput,
  aiHistory,
  viewportHeight,
  isFocused,
  onAddExchange,
}: AiPanelProps) {
  const [inputValue, setInputValue] = useState('');
  const [isInputMode, setIsInputMode] = useState(true);
  const [responseLines, setResponseLines] = useState<string[]>([]);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const aiRef = useRef<AiService>(new AiService());
  const currentQuestionRef = useRef('');
  const currentAnswerRef = useRef('');

  useEffect(() => {
    return () => {
      aiRef.current.cancel();
    };
  }, []);

  const handleSubmit = (value: string) => {
    if (!value.trim()) return;

    const question = value.trim();
    currentQuestionRef.current = question;
    currentAnswerRef.current = '';

    setIsInputMode(false);
    setResponseLines([]);
    setScrollOffset(0);
    setIsLoading(true);
    setError(null);
    setInputValue('');

    const ai = aiRef.current;
    ai.removeAllListeners();

    ai.on('chunk', (chunk: string) => {
      currentAnswerRef.current += chunk;
      const lines = currentAnswerRef.current.split('\n');
      setResponseLines([...lines]);
    });

    ai.on('done', () => {
      setIsLoading(false);
      onAddExchange(currentQuestionRef.current, currentAnswerRef.current);
    });

    ai.on('error', (err: Error) => {
      setIsLoading(false);
      setError(err.message);
    });

    const prompt = AiService.buildPrompt(describeOutput, question, aiHistory);
    ai.ask(prompt);
  };

  useInput(
    (input, key) => {
      if (input === 'a') {
        setIsInputMode(true);
      } else if (input === 'j' || key.downArrow) {
        setScrollOffset(prev =>
          Math.min(prev + 1, Math.max(0, responseLines.length - viewportHeight)),
        );
      } else if (input === 'k' || key.upArrow) {
        setScrollOffset(prev => Math.max(0, prev - 1));
      } else if (input === 'g') {
        setScrollOffset(0);
      } else if (input === 'G') {
        setScrollOffset(Math.max(0, responseLines.length - viewportHeight));
      }
    },
    { isActive: isFocused && !isInputMode },
  );

  if (isInputMode) {
    return (
      <Box flexDirection="column">
        <Text color="cyan" bold>
          AI Assistant{aiHistory.length > 0 ? ` (${aiHistory.length} exchanges)` : ''}
        </Text>
        <TextInput
          prompt="Ask: "
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmit}
        />
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      {isLoading && <Text color="yellow">Thinking...</Text>}
      {error && <Text color="red">Error: {error}</Text>}
      {!isLoading && !error && (
        <StreamViewer
          lines={responseLines}
          scrollOffset={scrollOffset}
          viewportHeight={viewportHeight}
          title="AI Assistant"
        />
      )}
      <Text color="gray">[a] follow-up  [j/k] scroll  [g/G] top/bottom</Text>
    </Box>
  );
}
