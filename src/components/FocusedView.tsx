import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type { AgentInstance, AgentStatus } from '../types/index.js';

interface FocusedViewProps {
  instance: AgentInstance;
  onSendInput: (input: string) => void;
  onBack: () => void;
  onStop: () => void;
  onRestart?: () => void;
}

const OUTPUT_LINES = 20;
const SCROLL_PAGE_SIZE = 10;

function getStatusColor(status: AgentStatus): string {
  switch (status) {
    case 'running':
      return 'green';
    case 'blocked':
      return 'yellow';
    case 'idle':
      return 'blue';
    case 'done':
      return 'gray';
    case 'error':
      return 'red';
    default:
      return 'white';
  }
}

function getStatusIcon(status: AgentStatus): string {
  switch (status) {
    case 'running':
      return '●';
    case 'blocked':
      return '◐';
    case 'idle':
      return '○';
    case 'done':
      return '✓';
    case 'error':
      return '✗';
    default:
      return '?';
  }
}

export function FocusedView({ instance, onSendInput, onBack, onStop, onRestart }: FocusedViewProps) {
  const [inputValue, setInputValue] = useState('');
  const [isInputActive, setIsInputActive] = useState(false);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [autoScroll, setAutoScroll] = useState(true);

  const statusColor = getStatusColor(instance.status);
  const statusIcon = getStatusIcon(instance.status);

  const totalLines = instance.output.length;
  const maxScrollOffset = Math.max(0, totalLines - OUTPUT_LINES);

  // Auto-scroll to bottom when new output arrives (if autoScroll is enabled)
  useEffect(() => {
    if (autoScroll) {
      setScrollOffset(maxScrollOffset);
    }
  }, [totalLines, autoScroll, maxScrollOffset]);

  // Get the visible lines based on scroll offset
  const startLine = Math.max(0, totalLines - OUTPUT_LINES - scrollOffset);
  const endLine = Math.max(0, totalLines - scrollOffset);
  const outputLines = instance.output.slice(startLine, endLine);

  const canScrollUp = scrollOffset < maxScrollOffset;
  const canScrollDown = scrollOffset > 0;

  useInput((input, key) => {
    if (!isInputActive) {
      if (key.escape) {
        onBack();
        return;
      }
      if (input.toLowerCase() === 's') {
        onStop();
        return;
      }
      if (input.toLowerCase() === 'i') {
        setIsInputActive(true);
        return;
      }
      if (input.toLowerCase() === 'r' && onRestart && (instance.status === 'done' || instance.status === 'error')) {
        onRestart();
        return;
      }
      // Scroll controls
      if (key.upArrow && canScrollUp) {
        setScrollOffset(prev => Math.min(prev + 1, maxScrollOffset));
        setAutoScroll(false);
        return;
      }
      if (key.downArrow && canScrollDown) {
        setScrollOffset(prev => Math.max(prev - 1, 0));
        if (scrollOffset <= 1) {
          setAutoScroll(true);
        }
        return;
      }
      // Page up/down using 'u' and 'd' keys
      if (input.toLowerCase() === 'u' && canScrollUp) {
        setScrollOffset(prev => Math.min(prev + SCROLL_PAGE_SIZE, maxScrollOffset));
        setAutoScroll(false);
        return;
      }
      if (input.toLowerCase() === 'd' && canScrollDown) {
        const newOffset = Math.max(scrollOffset - SCROLL_PAGE_SIZE, 0);
        setScrollOffset(newOffset);
        if (newOffset === 0) {
          setAutoScroll(true);
        }
        return;
      }
      // Jump to end
      if (input.toLowerCase() === 'g') {
        setScrollOffset(0);
        setAutoScroll(true);
        return;
      }
      // Jump to start
      if (input.toLowerCase() === 't') {
        setScrollOffset(maxScrollOffset);
        setAutoScroll(false);
        return;
      }
    } else {
      if (key.escape) {
        setIsInputActive(false);
        setInputValue('');
        return;
      }
    }
  });

  const handleSubmit = (value: string) => {
    if (value.trim()) {
      onSendInput(value);
      setInputValue('');
    }
    setIsInputActive(false);
  };

  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box borderStyle="single" borderColor="yellow" paddingX={2}>
        <Box flexGrow={1} justifyContent="space-between">
          <Box gap={2}>
            <Text color="yellow" bold>{instance.name}</Text>
            <Text color="gray">│</Text>
            <Text color={statusColor}>{statusIcon} {instance.status}</Text>
          </Box>
          <Text color="gray">{instance.workingDirectory}</Text>
        </Box>
      </Box>

      {/* Task description */}
      <Box marginY={1}>
        <Text color="gray">Task: </Text>
        <Text>{instance.task}</Text>
      </Box>

      {/* Output area */}
      <Box
        flexDirection="column"
        borderStyle="single"
        borderColor="gray"
        padding={1}
        height={15}
      >
        <Box justifyContent="space-between">
          <Text color="gray" dimColor>─ Output ─</Text>
          <Box gap={1}>
            {canScrollUp && <Text color="cyan">↑</Text>}
            {canScrollDown && <Text color="cyan">↓</Text>}
            {totalLines > 0 && (
              <Text color="gray" dimColor>
                {startLine + 1}-{endLine}/{totalLines}
              </Text>
            )}
            {!autoScroll && <Text color="yellow">[scroll paused]</Text>}
          </Box>
        </Box>
        {outputLines.length === 0 ? (
          <Text color="gray" dimColor>No output yet...</Text>
        ) : (
          outputLines.map((line, index) => (
            <Text key={index} wrap="truncate">
              {line.replace(/\n/g, ' ').slice(0, 120)}
            </Text>
          ))
        )}
      </Box>

      {/* Input area */}
      <Box marginTop={1} flexDirection="column">
        {isInputActive ? (
          <Box>
            <Text color="yellow">{'> '}</Text>
            <TextInput
              value={inputValue}
              onChange={setInputValue}
              onSubmit={handleSubmit}
            />
          </Box>
        ) : (
          <Box flexDirection="column">
            {instance.status === 'blocked' && (
              <Box marginBottom={1}>
                <Text color="yellow" bold>Process waiting for input - press [I] to respond</Text>
              </Box>
            )}
            <Text color="gray" dimColor>
              [I] Input  [S] Stop  {(instance.status === 'done' || instance.status === 'error') && '[R] Restart  '}[Esc] Back
            </Text>
            <Text color="gray" dimColor>
              [↑/↓] Scroll  [U/D] Page Up/Down  [T] Top  [G] Go to End
            </Text>
          </Box>
        )}
      </Box>

      {/* Current action */}
      <Box marginTop={1}>
        <Text color="gray">Current: </Text>
        <Text color={statusColor}>{instance.currentAction}</Text>
      </Box>
    </Box>
  );
}
