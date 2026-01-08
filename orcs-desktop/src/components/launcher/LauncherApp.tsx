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
  IconSettings,
  IconWand,
  IconPlus,
} from '@tabler/icons-react';
import { getCurrentWindow, LogicalPosition, LogicalSize, currentMonitor } from '@tauri-apps/api/window';
import { invoke } from '@tauri-apps/api/core';
import type { SlashCommand, ExpandedSlashCommand, ExecutionMode } from '../../types/slash_command';
import type { LauncherSlot } from '../../types/launcher';
import { useLauncherConfig } from '../../hooks/useLauncherConfig';
import { InlineSettings } from './settings/InlineSettings';
import { SlotEditModal } from './settings/SlotEditModal';

interface ExecutionResult {
  content: string;
  status: 'success' | 'error';
  timestamp: Date;
}

// Icon mapping for SlashCommands and slots
const iconMap: Record<string, React.ReactNode> = {
  '📝': <IconFileText size={20} />,
  '🔍': <IconCode size={20} />,
  '🌐': <IconLanguage size={20} />,
  '💬': <IconMessage size={20} />,
  '📋': <IconClipboard size={20} />,
  '⚙️': <IconSettings size={20} />,
  '✨': <IconWand size={20} />,
};

const COLLAPSED_HEIGHT = 100;
const EXPANDED_HEIGHT = 350;

// Resolved slot with SlashCommand info for rendering
interface ResolvedSlot {
  slot: LauncherSlot;
  command: SlashCommand | null;
  icon: React.ReactNode;
  name: string;
}

export function LauncherApp() {
  const {
    config,
    visibleSlots,
    isLoading: isConfigLoading,
    updateSlot,
    removeSlot,
    addSlot,
    reorderSlots,
  } = useLauncherConfig();
  const [isDragging, setIsDragging] = useState(false);
  const [dragOverSlot, setDragOverSlot] = useState<string | null>(null);
  const [resolvedSlots, setResolvedSlots] = useState<ResolvedSlot[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [expandDirection, setExpandDirection] = useState<'up' | 'down'>('up');
  const expandDirectionRef = useRef<'up' | 'down'>('up');
  const isFirstRender = useRef(true);

  // Settings state
  const [showSettings, setShowSettings] = useState(false);
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [editingSlot, setEditingSlot] = useState<LauncherSlot | null>(null);
  const [slashCommands, setSlashCommands] = useState<SlashCommand[]>([]);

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

  // Resolve slots with SlashCommand info when visibleSlots change
  useEffect(() => {
    const resolveSlots = async () => {
      if (visibleSlots.length === 0) {
        setResolvedSlots([]);
        return;
      }

      const resolved: ResolvedSlot[] = await Promise.all(
        visibleSlots.map(async (slot) => {
          try {
            const cmd = await invoke<SlashCommand | null>('get_slash_command', {
              name: slot.slashCommandName,
            });

            // Determine icon (slot override > command icon > default)
            const iconKey = slot.icon || cmd?.icon || '⚡';
            const icon = iconMap[iconKey] || <IconCode size={20} />;

            // Determine name (slot description > command description > command name)
            const name = slot.description || cmd?.description || slot.slashCommandName;

            return { slot, command: cmd, icon, name };
          } catch (e) {
            console.warn(`[Launcher] Failed to load command ${slot.slashCommandName}:`, e);
            return {
              slot,
              command: null,
              icon: iconMap[slot.icon || '⚡'] || <IconCode size={20} />,
              name: slot.description || slot.slashCommandName,
            };
          }
        })
      );

      setResolvedSlots(resolved);
    };

    resolveSlots();
  }, [visibleSlots]);

  // Load all slash commands (for settings modal)
  useEffect(() => {
    const loadCommands = async () => {
      try {
        const commands = await invoke<SlashCommand[]>('list_slash_commands');
        setSlashCommands(commands);
      } catch (e) {
        console.warn('[Launcher] Failed to load slash commands:', e);
      }
    };
    loadCommands();
  }, []);

  // Settings handlers
  const handleOpenSettings = useCallback(() => {
    setShowSettings(true);
    setIsExpanded(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setShowSettings(false);
  }, []);

  const handleAddSlot = useCallback(() => {
    setEditingSlot(null);
    setShowSlotModal(true);
  }, []);

  const handleEditSlot = useCallback((slot: LauncherSlot) => {
    setEditingSlot(slot);
    setShowSlotModal(true);
  }, []);

  const handleSaveSlot = useCallback(async (slot: LauncherSlot) => {
    try {
      if (editingSlot) {
        await updateSlot(slot);
      } else {
        await addSlot(slot);
      }
    } catch (e) {
      console.error('[Launcher] Failed to save slot:', e);
    }
  }, [editingSlot, updateSlot, addSlot]);

  const handleRemoveSlot = useCallback(async (slotId: string) => {
    try {
      await removeSlot(slotId);
    } catch (e) {
      console.error('[Launcher] Failed to remove slot:', e);
    }
  }, [removeSlot]);

  const handleReorderSlots = useCallback(async (fromIndex: number, toIndex: number) => {
    try {
      await reorderSlots(fromIndex, toIndex);
    } catch (e) {
      console.error('[Launcher] Failed to reorder slots:', e);
    }
  }, [reorderSlots]);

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

  const executeCommand = useCallback(async (resolvedSlot: ResolvedSlot, filePaths?: string[]) => {
    setIsExecuting(true);
    setIsExpanded(true);
    setResult(null);

    const { slot, command: cmdInfo } = resolvedSlot;

    try {
      const commandName = slot.slashCommandName;
      const args = filePaths?.join(' ') || null;

      if (!cmdInfo) {
        throw new Error(`Command '${commandName}' not found`);
      }

      let resultContent: string;

      // Check execution mode: SupportAgent takes priority
      const executionMode: ExecutionMode = cmdInfo.executionMode || 'standard';

      if (executionMode === 'support_agent') {
        // SupportAgent direct execution
        const supportAgentType = cmdInfo.supportAgentType || 'summary';

        // Expand the prompt template first
        const expanded = await invoke<ExpandedSlashCommand>('expand_command_template', {
          commandName,
          args,
        });

        // Execute via SupportAgent
        resultContent = await invoke<string>('execute_support_agent_direct', {
          agentType: supportAgentType,
          prompt: expanded.content,
          // Use slot's startSessionSettingId if available
          settingId: slot.startSessionSettingId ?? null,
        });
      } else if (cmdInfo.type === 'task') {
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

      // Auto-copy result if configured
      if (slot.autoCopyResult && resultContent) {
        try {
          await navigator.clipboard.writeText(resultContent);
        } catch (e) {
          console.warn('[Launcher] Failed to auto-copy result:', e);
        }
      }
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

  const handleDrop = useCallback(async (e: React.DragEvent, resolvedSlot: ResolvedSlot) => {
    e.preventDefault();
    setIsDragging(false);
    setDragOverSlot(null);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      console.log(`[Launcher] Dropped ${files.length} file(s) on ${resolvedSlot.name}`);
      // Get file paths (Tauri provides paths for dropped files)
      const filePaths = files.map((f) => (f as File & { path?: string }).path).filter(Boolean) as string[];
      await executeCommand(resolvedSlot, filePaths);
    }
  }, [executeCommand]);

  const handleSlotClick = useCallback((resolvedSlot: ResolvedSlot) => {
    console.log(`[Launcher] Clicked ${resolvedSlot.name}, command: /${resolvedSlot.slot.slashCommandName}`);
    executeCommand(resolvedSlot);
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
      {isExpanded && expandDirection === 'up' && !showSettings && <ResultArea />}

      {/* Inline Settings (above IconBar when expanding UP) */}
      {isExpanded && expandDirection === 'up' && showSettings && (
        <InlineSettings
          slots={config.slots}
          slashCommands={slashCommands}
          onClose={handleCloseSettings}
          onAddSlot={handleAddSlot}
          onEditSlot={handleEditSlot}
          onRemoveSlot={handleRemoveSlot}
          onReorderSlots={handleReorderSlots}
        />
      )}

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

          {isConfigLoading ? (
            <Loader size="sm" />
          ) : resolvedSlots.length === 0 ? (
            /* Empty state - show add button */
            <Tooltip label="Add a slot" position="bottom">
              <ActionIcon size="lg" variant="light" color="blue" onClick={handleAddSlot}>
                <IconPlus size={20} />
              </ActionIcon>
            </Tooltip>
          ) : (
            /* Slot buttons */
            resolvedSlots.map((resolved) => (
              <Tooltip key={resolved.slot.slotId} label={resolved.name} position="bottom">
                <ActionIcon
                  size="lg"
                  variant={dragOverSlot === resolved.slot.slotId ? 'filled' : 'subtle'}
                  color={dragOverSlot === resolved.slot.slotId ? 'blue' : (resolved.slot.color || 'gray')}
                  onClick={() => handleSlotClick(resolved)}
                  onDragOver={(e) => handleDragOver(e, resolved.slot.slotId)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, resolved)}
                  style={{
                    transition: 'all 0.2s ease',
                    transform: dragOverSlot === resolved.slot.slotId ? 'scale(1.1)' : 'scale(1)',
                  }}
                >
                  {resolved.icon}
                </ActionIcon>
              </Tooltip>
            ))
          )}

          {/* Settings button */}
          <Tooltip label="Settings" position="bottom">
            <ActionIcon
              size="lg"
              variant={showSettings ? 'filled' : 'subtle'}
              color={showSettings ? 'blue' : 'gray'}
              onClick={handleOpenSettings}
            >
              <IconSettings size={20} />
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
      </Box>

      {/* Result Area below IconBar when expanding DOWN */}
      {isExpanded && expandDirection === 'down' && !showSettings && <ResultArea />}

      {/* Inline Settings (below IconBar when expanding DOWN) */}
      {isExpanded && expandDirection === 'down' && showSettings && (
        <InlineSettings
          slots={config.slots}
          slashCommands={slashCommands}
          onClose={handleCloseSettings}
          onAddSlot={handleAddSlot}
          onEditSlot={handleEditSlot}
          onRemoveSlot={handleRemoveSlot}
          onReorderSlots={handleReorderSlots}
        />
      )}

      {/* Slot Edit Modal */}
      <SlotEditModal
        opened={showSlotModal}
        slot={editingSlot}
        slashCommands={slashCommands}
        existingSlotIds={config.slots.map((s) => s.slotId)}
        onClose={() => setShowSlotModal(false)}
        onSave={handleSaveSlot}
      />
    </Paper>
  );
}
