import { useState, useCallback, useEffect, useRef } from 'react';
import { Group, ActionIcon, Tooltip, Paper, Text, Box, ScrollArea, Stack, CopyButton, Loader } from '@mantine/core';
import {
  IconCode,
  IconFileText,
  IconLanguage,
  IconMessage,
  IconClipboard,
  IconChevronUp,
  IconChevronDown,
  IconCopy,
  IconCheck,
  IconExternalLink,
} from '@tabler/icons-react';
import { getCurrentWindow, LogicalPosition, LogicalSize, currentMonitor } from '@tauri-apps/api/window';
import { invoke } from '@tauri-apps/api/core';
import type { SlashCommand, ExpandedSlashCommand } from '../../types/slash_command';

interface LauncherSlot {
  id: string;
  name: string;
  icon: React.ReactNode;
  command: string;
}

interface ExecutionResult {
  content: string;
  status: 'success' | 'error';
  timestamp: Date;
}

// Default slots (fallback if no custom SlashCommands)
const defaultSlots: LauncherSlot[] = [
  { id: 'review', name: 'Code Review', icon: <IconCode size={20} />, command: '/review' },
  { id: 'summarize', name: 'Summarize', icon: <IconFileText size={20} />, command: '/summarize' },
  { id: 'translate', name: 'Translate', icon: <IconLanguage size={20} />, command: '/translate' },
  { id: 'chat', name: 'Chat', icon: <IconMessage size={20} />, command: '/chat' },
  { id: 'clipboard', name: 'From Clipboard', icon: <IconClipboard size={20} />, command: '/clipboard' },
];

// Icon mapping for SlashCommands
const iconMap: Record<string, React.ReactNode> = {
  '📝': <IconFileText size={20} />,
  '🔍': <IconCode size={20} />,
  '🌐': <IconLanguage size={20} />,
  '💬': <IconMessage size={20} />,
  '📋': <IconClipboard size={20} />,
};

const COLLAPSED_HEIGHT = 100;
const EXPANDED_HEIGHT = 350;

export function LauncherApp() {
  const [isDragging, setIsDragging] = useState(false);
  const [dragOverSlot, setDragOverSlot] = useState<string | null>(null);
  const [slots, setSlots] = useState<LauncherSlot[]>(defaultSlots);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [expandDirection, setExpandDirection] = useState<'up' | 'down'>('up');
  const expandDirectionRef = useRef<'up' | 'down'>('up');
  const isFirstRender = useRef(true);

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

  // Load SlashCommands on mount
  useEffect(() => {
    const loadSlashCommands = async () => {
      try {
        const commands = await invoke<SlashCommand[]>('list_slash_commands');
        if (commands.length > 0) {
          const loadedSlots: LauncherSlot[] = commands.slice(0, 5).map((cmd) => ({
            id: cmd.name,
            name: cmd.description || cmd.name,
            icon: iconMap[cmd.icon] || <IconCode size={20} />,
            command: `/${cmd.name}`,
          }));
          setSlots(loadedSlots);
        }
      } catch (e) {
        console.warn('[Launcher] Failed to load slash commands, using defaults:', e);
      }
    };
    loadSlashCommands();
  }, []);

  // Resize window when expanded state changes (skip first render)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const resizeWindow = async () => {
      const window = getCurrentWindow();
      const scaleFactor = await window.scaleFactor();
      const currentPos = await window.innerPosition();
      const currentSize = await window.innerSize();

      // Convert to logical units
      const logicalY = currentPos.y / scaleFactor;
      const logicalX = currentPos.x / scaleFactor;

      // Determine direction only when EXPANDING (not collapsing)
      // When collapsing, use the existing expandDirection from ref
      let direction = expandDirectionRef.current;
      if (isExpanded) {
        // We're expanding - determine direction based on screen position
        const monitor = await currentMonitor();
        const screenHeight = monitor ? monitor.size.height / scaleFactor : 1080;
        const windowCenterY = logicalY + COLLAPSED_HEIGHT / 2;
        direction = windowCenterY < screenHeight / 2 ? 'down' : 'up';
        // Update both ref and state
        expandDirectionRef.current = direction;
        setExpandDirection(direction);
      }

      const newHeight = isExpanded ? EXPANDED_HEIGHT : COLLAPSED_HEIGHT;

      if (direction === 'up') {
        // Expand/collapse upward: move window to keep IconBar (bottom edge) fixed
        const heightDiff = newHeight - (currentSize.height / scaleFactor);
        await window.setPosition(new LogicalPosition(logicalX, logicalY - heightDiff));
      }
      // Expand/collapse downward: keep IconBar (top edge) fixed, no position change needed

      await window.setSize(new LogicalSize(400, newHeight));
    };
    resizeWindow().catch(console.error);
  }, [isExpanded]);

  const handleDragOver = useCallback((e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    setIsDragging(true);
    setDragOverSlot(slotId);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
    setDragOverSlot(null);
  }, []);

  const executeCommand = useCallback(async (command: string, filePaths?: string[]) => {
    setIsExecuting(true);
    setIsExpanded(true);
    setResult(null);

    try {
      const commandName = command.replace(/^\//, '');
      const args = filePaths?.join(' ') || null;

      // Get command info to determine type
      const cmdInfo = await invoke<SlashCommand | null>('get_slash_command', { name: commandName });

      if (!cmdInfo) {
        throw new Error(`Command '${commandName}' not found`);
      }

      let resultContent: string;

      if (cmdInfo.type === 'task') {
        // Task type: execute directly
        resultContent = await invoke<string>('execute_task_command', {
          commandName,
          args,
        });
      } else if (cmdInfo.type === 'shell') {
        // Shell type: execute shell command
        const expanded = await invoke<ExpandedSlashCommand>('expand_command_template', {
          commandName,
          args,
        });
        resultContent = await invoke<string>('execute_shell_command', {
          command: expanded.content,
          working_dir: expanded.workingDir ?? null,
        });
      } else {
        // Prompt type: expand template and show
        const expanded = await invoke<ExpandedSlashCommand>('expand_command_template', {
          commandName,
          args,
        });
        resultContent = `[Prompt Preview]\n\n${expanded.content}`;
      }

      setResult({
        content: resultContent,
        status: 'success',
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('[Launcher] Command execution failed:', error);
      setResult({
        content: `Error: ${error}`,
        status: 'error',
        timestamp: new Date(),
      });
    } finally {
      setIsExecuting(false);
    }
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent, slot: LauncherSlot) => {
    e.preventDefault();
    setIsDragging(false);
    setDragOverSlot(null);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      console.log(`[Launcher] Dropped ${files.length} file(s) on ${slot.name}`);
      // Get file paths (Tauri provides paths for dropped files)
      const filePaths = files.map((f) => (f as File & { path?: string }).path).filter(Boolean) as string[];
      await executeCommand(slot.command, filePaths);
    }
  }, [executeCommand]);

  const handleSlotClick = useCallback((slot: LauncherSlot) => {
    console.log(`[Launcher] Clicked ${slot.name}, command: ${slot.command}`);
    executeCommand(slot.command);
  }, [executeCommand]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Only start dragging on left click and not on buttons
    if (e.buttons !== 1 || (e.target as HTMLElement).closest('button')) {
      return;
    }
    getCurrentWindow().startDragging();
  }, []);

  const toggleExpanded = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  // Result area component (reused for both directions)
  const ResultArea = () => (
    <Box
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        borderBottom: expandDirection === 'up' ? '1px solid rgba(0, 0, 0, 0.1)' : 'none',
        borderTop: expandDirection === 'down' ? '1px solid rgba(0, 0, 0, 0.1)' : 'none',
        minHeight: 0,
      }}
    >
      <ScrollArea style={{ flex: 1 }} p="sm">
        {isExecuting ? (
          <Stack align="center" justify="center" h="100%">
            <Loader size="sm" />
            <Text size="sm" c="dimmed">Executing...</Text>
          </Stack>
        ) : result ? (
          <Box>
            <Text
              size="sm"
              style={{
                whiteSpace: 'pre-wrap',
                fontFamily: 'monospace',
                color: result.status === 'error' ? 'red' : 'inherit',
              }}
            >
              {result.content}
            </Text>
          </Box>
        ) : (
          <Text size="sm" c="dimmed" ta="center">
            Click an action or drop a file to execute
          </Text>
        )}
      </ScrollArea>

      {/* Action buttons for result */}
      {result && !isExecuting && (
        <Group gap="xs" p="xs" style={{ borderTop: '1px solid rgba(0, 0, 0, 0.05)' }}>
          <CopyButton value={result.content}>
            {({ copied, copy }) => (
              <ActionIcon size="sm" variant="subtle" color={copied ? 'teal' : 'gray'} onClick={copy}>
                {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
              </ActionIcon>
            )}
          </CopyButton>
          <Tooltip label="Open in ORCS">
            <ActionIcon size="sm" variant="subtle" color="gray">
              <IconExternalLink size={14} />
            </ActionIcon>
          </Tooltip>
        </Group>
      )}
    </Box>
  );

  return (
    <Paper
      radius={0}
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Result Area above IconBar when expanding UP */}
      {isExpanded && expandDirection === 'up' && <ResultArea />}

      {/* Icon Bar (always visible) */}
      <Box
        p="xs"
        style={{
          cursor: 'move',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: COLLAPSED_HEIGHT,
          flexShrink: 0,
        }}
        onMouseDown={handleMouseDown}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={handleDragLeave}
      >
        <Group gap="xs">
          {/* Toggle button - icon points toward result area direction */}
          <Tooltip label={isExpanded ? 'Collapse' : 'Expand'} position="bottom">
            <ActionIcon size="lg" variant="subtle" color="gray" onClick={toggleExpanded}>
              {expandDirection === 'up' ? <IconChevronUp size={20} /> : <IconChevronDown size={20} />}
            </ActionIcon>
          </Tooltip>

          {slots.map((slot) => (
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
      </Box>

      {/* Result Area below IconBar when expanding DOWN */}
      {isExpanded && expandDirection === 'down' && <ResultArea />}
    </Paper>
  );
}
