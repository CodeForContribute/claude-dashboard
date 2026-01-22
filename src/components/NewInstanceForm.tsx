import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';

interface NewInstanceFormProps {
  onSubmit: (name: string, task: string, workingDirectory: string) => void;
  onCancel: () => void;
}

type FormStep = 'name' | 'task' | 'directory';

export function NewInstanceForm({ onSubmit, onCancel }: NewInstanceFormProps) {
  const [step, setStep] = useState<FormStep>('name');
  const [name, setName] = useState('');
  const [task, setTask] = useState('');
  const [directory, setDirectory] = useState(process.cwd());

  useInput((input, key) => {
    if (key.escape) {
      onCancel();
    }
  });

  const handleNameSubmit = (value: string) => {
    if (value.trim()) {
      setName(value.trim());
      setStep('task');
    }
  };

  const handleTaskSubmit = (value: string) => {
    if (value.trim()) {
      setTask(value.trim());
      setStep('directory');
    }
  };

  const handleDirectorySubmit = (value: string) => {
    const dir = value.trim() || process.cwd();
    onSubmit(name, task, dir);
  };

  return (
    <Box flexDirection="column" borderStyle="round" borderColor="yellow" padding={1}>
      <Text color="yellow" bold>Create New Agent Instance</Text>
      <Box marginTop={1}>
        <Text color="gray">[Esc] to cancel</Text>
      </Box>

      <Box marginTop={1} flexDirection="column" gap={1}>
        {/* Name field */}
        <Box>
          <Text color={step === 'name' ? 'yellow' : 'green'}>
            {step === 'name' ? '>' : '✓'} Name:{' '}
          </Text>
          {step === 'name' ? (
            <TextInput
              value={name}
              onChange={setName}
              onSubmit={handleNameSubmit}
              placeholder="e.g., Backend API"
            />
          ) : (
            <Text>{name}</Text>
          )}
        </Box>

        {/* Task field */}
        {(step === 'task' || step === 'directory') && (
          <Box>
            <Text color={step === 'task' ? 'yellow' : 'green'}>
              {step === 'task' ? '>' : '✓'} Task:{' '}
            </Text>
            {step === 'task' ? (
              <TextInput
                value={task}
                onChange={setTask}
                onSubmit={handleTaskSubmit}
                placeholder="e.g., Implement user authentication"
              />
            ) : (
              <Text>{task}</Text>
            )}
          </Box>
        )}

        {/* Directory field */}
        {step === 'directory' && (
          <Box>
            <Text color="yellow">{'>'} Directory: </Text>
            <TextInput
              value={directory}
              onChange={setDirectory}
              onSubmit={handleDirectorySubmit}
              placeholder={process.cwd()}
            />
          </Box>
        )}
      </Box>
    </Box>
  );
}
