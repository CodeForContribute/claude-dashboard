import React from 'react';
import { Box, Text } from 'ink';
import type { AgentInstance, AgentStatus } from '../types/index.js';

interface InstanceCardProps {
  instance: AgentInstance;
  isSelected: boolean;
}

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

function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 3) + '...';
}

export function InstanceCard({ instance, isSelected }: InstanceCardProps) {
  const borderColor = isSelected ? 'yellow' : 'gray';
  const statusColor = getStatusColor(instance.status);
  const statusIcon = getStatusIcon(instance.status);

  const cardWidth = 26;

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={borderColor}
      paddingX={1}
      width={cardWidth}
    >
      {/* Header with name and status */}
      <Box justifyContent="space-between">
        <Text color={isSelected ? 'yellow' : 'white'} bold>
          {truncate(instance.name, 15)}
        </Text>
        <Text color={statusColor}>{statusIcon}</Text>
      </Box>

      {/* Task description */}
      <Box marginTop={0}>
        <Text color="gray" dimColor>
          {truncate(instance.task, cardWidth - 4)}
        </Text>
      </Box>

      {/* Current action */}
      <Box marginTop={0}>
        <Text color={statusColor}>
          {truncate(instance.currentAction, cardWidth - 4)}
        </Text>
      </Box>

      {/* Status label */}
      <Box marginTop={0}>
        <Text color="gray">Status: </Text>
        <Text color={statusColor}>{instance.status}</Text>
        {instance.status === 'error' && isSelected && (
          <Text color="yellow"> [R]</Text>
        )}
      </Box>
    </Box>
  );
}
