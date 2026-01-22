import { useInput, useApp } from 'ink';

interface KeyboardHandlers {
  onTab?: () => void;
  onShiftTab?: () => void;
  onEnter?: () => void;
  onEscape?: () => void;
  onN?: () => void;
  onQ?: () => void;
  onD?: () => void;
  onS?: () => void;
  onR?: () => void;
  onUp?: () => void;
  onDown?: () => void;
  onLeft?: () => void;
  onRight?: () => void;
}

export function useKeyboard(handlers: KeyboardHandlers, isEnabled = true) {
  const { exit } = useApp();

  useInput((input, key) => {
    if (!isEnabled) return;

    // Tab navigation
    if (key.tab && !key.shift) {
      handlers.onTab?.();
      return;
    }

    if (key.tab && key.shift) {
      handlers.onShiftTab?.();
      return;
    }

    // Enter for focus
    if (key.return) {
      handlers.onEnter?.();
      return;
    }

    // Escape to unfocus
    if (key.escape) {
      handlers.onEscape?.();
      return;
    }

    // Arrow keys
    if (key.upArrow) {
      handlers.onUp?.();
      return;
    }

    if (key.downArrow) {
      handlers.onDown?.();
      return;
    }

    if (key.leftArrow) {
      handlers.onLeft?.();
      return;
    }

    if (key.rightArrow) {
      handlers.onRight?.();
      return;
    }

    // Letter shortcuts
    const lowerInput = input.toLowerCase();

    if (lowerInput === 'n') {
      handlers.onN?.();
      return;
    }

    if (lowerInput === 'q') {
      if (handlers.onQ) {
        handlers.onQ();
      } else {
        exit();
      }
      return;
    }

    if (lowerInput === 'd') {
      handlers.onD?.();
      return;
    }

    if (lowerInput === 's') {
      handlers.onS?.();
      return;
    }

    if (lowerInput === 'r') {
      handlers.onR?.();
      return;
    }
  }, { isActive: isEnabled });
}
