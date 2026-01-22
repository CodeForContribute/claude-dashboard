import React from 'react';
import { Box, Text } from 'ink';
import { InstanceCard } from './InstanceCard.js';
import type { AgentInstance } from '../types/index.js';

interface DashboardProps {
  instances: AgentInstance[];
  selectedIndex: number;
  onCreateNew: () => void;
}

const COLUMNS = 3;

export function Dashboard({ instances, selectedIndex, onCreateNew }: DashboardProps) {
  if (instances.length === 0) {
    return (
      <Box flexDirection="column" alignItems="center" paddingY={2}>
        <Text color="gray">No agent instances yet.</Text>
        <Box marginTop={1}>
          <Text color="yellow">[N]</Text>
          <Text color="gray"> to create a new instance</Text>
        </Box>
      </Box>
    );
  }

  // Organize instances into rows
  const rows: AgentInstance[][] = [];
  for (let i = 0; i < instances.length; i += COLUMNS) {
    rows.push(instances.slice(i, i + COLUMNS));
  }

  return (
    <Box flexDirection="column" gap={1}>
      {rows.map((row, rowIndex) => (
        <Box key={rowIndex} gap={1}>
          {row.map((instance, colIndex) => {
            const globalIndex = rowIndex * COLUMNS + colIndex;
            return (
              <InstanceCard
                key={instance.id}
                instance={instance}
                isSelected={globalIndex === selectedIndex}
              />
            );
          })}
          {/* Show "New Instance" button in the last row if there's room */}
          {rowIndex === rows.length - 1 && row.length < COLUMNS && (
            <Box
              flexDirection="column"
              borderStyle="round"
              borderColor="gray"
              paddingX={1}
              width={26}
              justifyContent="center"
              alignItems="center"
            >
              <Text color="gray">+ New Instance</Text>
              <Text color="gray" dimColor>[N]</Text>
            </Box>
          )}
        </Box>
      ))}
    </Box>
  );
}
