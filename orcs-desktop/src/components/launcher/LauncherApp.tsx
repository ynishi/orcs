import { useState, useCallback, useEffect } from 'react';
import { Group, ActionIcon, Tooltip, Paper, Text } from '@mantine/core';
import {
  IconCode,
  IconFileText,
  IconLanguage,
  IconMessage,
  IconClipboard,
  IconHistory,
} from '@tabler/icons-react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { invoke } from '@tauri-apps/api/core';

interface LauncherSlot {
  id: string;
  name: string;
  icon: React.ReactNode;
  command: string;
}

const defaultSlots: LauncherSlot[] = [
  { id: 'review', name: 'Code Review', icon: <IconCode size={20} />, command: '/review' },
  { id: 'summarize', name: 'Summarize', icon: <IconFileText size={20} />, command: '/summarize' },
  { id: 'translate', name: 'Translate', icon: <IconLanguage size={20} />, command: '/translate' },
  { id: 'chat', name: 'Chat', icon: <IconMessage size={20} />, command: '/chat' },
  { id: 'clipboard', name: 'From Clipboard', icon: <IconClipboard size={20} />, command: '/clipboard' },
];

export function LauncherApp() {
  const [isDragging, setIsDragging] = useState(false);
  const [dragOverSlot, setDragOverSlot] = useState<string | null>(null);

  // Set full-height styles and enable macOS rounded corners
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      html, body, #root {
        margin: 0;
        padding: 0;
        height: 100%;
        width: 100%;
        overflow: hidden;
        background: transparent;
      }
    `;
    document.head.appendChild(style);

    // Enable macOS native rounded corners and hide traffic lights (no-op on other platforms)
    const window = getCurrentWindow();
    invoke('enable_modern_window_style', {
      window,
      cornerRadius: 12,
    }).catch((e) => console.warn('[Launcher] Failed to enable rounded corners:', e));

    invoke('hide_traffic_lights', { window })
      .catch((e) => console.warn('[Launcher] Failed to hide traffic lights:', e));

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    setIsDragging(true);
    setDragOverSlot(slotId);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
    setDragOverSlot(null);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent, slot: LauncherSlot) => {
    e.preventDefault();
    setIsDragging(false);
    setDragOverSlot(null);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      console.log(`[Launcher] Dropped ${files.length} file(s) on ${slot.name}`);
      // TODO: Execute slash command with files
    }
  }, []);

  const handleSlotClick = useCallback((slot: LauncherSlot) => {
    console.log(`[Launcher] Clicked ${slot.name}, command: ${slot.command}`);
    // TODO: Execute slash command
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Only start dragging on left click and not on buttons
    if (e.buttons !== 1 || (e.target as HTMLElement).closest('button')) {
      return;
    }
    getCurrentWindow().startDragging();
  }, []);

  return (
    <Paper
      p="xs"
      radius={0}
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'move',
        boxSizing: 'border-box',
      }}
      onMouseDown={handleMouseDown}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={handleDragLeave}
    >
      <Group gap="xs">
        {defaultSlots.map((slot) => (
          <Tooltip key={slot.id} label={slot.name} position="bottom">
            <ActionIcon
              size="lg"
              variant={dragOverSlot === slot.id ? 'filled' : 'subtle'}
              color={dragOverSlot === slot.id ? 'blue' : 'gray'}
              onClick={() => handleSlotClick(slot)}
              onDragOver={(e) => handleDragOver(e, slot.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, slot)}
              style={{
                transition: 'all 0.2s ease',
                transform: dragOverSlot === slot.id ? 'scale(1.1)' : 'scale(1)',
              }}
            >
              {slot.icon}
            </ActionIcon>
          </Tooltip>
        ))}

        <Tooltip label="History" position="bottom">
          <ActionIcon size="lg" variant="subtle" color="gray">
            <IconHistory size={20} />
          </ActionIcon>
        </Tooltip>
      </Group>

      {isDragging && (
        <Text
          size="xs"
          c="dimmed"
          style={{
            position: 'absolute',
            bottom: 4,
            left: '50%',
            transform: 'translateX(-50%)',
          }}
        >
          Drop file on an action
        </Text>
      )}
    </Paper>
  );
}
