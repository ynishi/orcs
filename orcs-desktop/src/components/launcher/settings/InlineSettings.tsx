/**
 * InlineSettings - Settings panel that expands within the Launcher.
 *
 * Provides quick access to slot management:
 * - View configured slots
 * - Add new slots
 * - Reorder slots via drag and drop
 * - Edit/delete individual slots
 */

import { useCallback, useState } from 'react';
import {
  Box,
  Group,
  ActionIcon,
  Text,
  Stack,
  Button,
  Paper,
  Tooltip,
  CloseButton,
} from '@mantine/core';
import { IconPlus, IconGripVertical, IconSettings, IconTrash } from '@tabler/icons-react';
import type { LauncherSlot } from '../../../types/launcher';
import type { SlashCommand } from '../../../types/slash_command';

interface InlineSettingsProps {
  slots: LauncherSlot[];
  slashCommands: SlashCommand[];
  onClose: () => void;
  onAddSlot: () => void;
  onEditSlot: (slot: LauncherSlot) => void;
  onRemoveSlot: (slotId: string) => void;
  onReorderSlots: (fromIndex: number, toIndex: number) => void;
}

// Get icon for display
function getSlotIcon(slot: LauncherSlot, commands: SlashCommand[]): string {
  if (slot.icon) return slot.icon;
  const cmd = commands.find((c) => c.name === slot.slashCommandName);
  return cmd?.icon || '⚡';
}

// Get display name
function getSlotName(slot: LauncherSlot, commands: SlashCommand[]): string {
  if (slot.description) return slot.description;
  const cmd = commands.find((c) => c.name === slot.slashCommandName);
  return cmd?.description || slot.slashCommandName;
}

export function InlineSettings({
  slots,
  slashCommands,
  onClose,
  onAddSlot,
  onEditSlot,
  onRemoveSlot,
  onReorderSlots,
}: InlineSettingsProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDragStart = useCallback((index: number) => {
    setDraggedIndex(index);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  }, []);

  const handleDragEnd = useCallback(() => {
    if (draggedIndex !== null && dragOverIndex !== null && draggedIndex !== dragOverIndex) {
      onReorderSlots(draggedIndex, dragOverIndex);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, [draggedIndex, dragOverIndex, onReorderSlots]);

  return (
    <Box
      p="sm"
      style={{
        borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
      }}
    >
      {/* Header */}
      <Group justify="space-between" mb="xs">
        <Group gap="xs">
          <IconSettings size={16} />
          <Text size="sm" fw={500}>
            Settings
          </Text>
        </Group>
        <CloseButton size="sm" onClick={onClose} />
      </Group>

      {/* Slots List */}
      <Stack gap="xs">
        <Text size="xs" c="dimmed">
          Slots (drag to reorder)
        </Text>

        {slots.length === 0 ? (
          <Paper p="md" withBorder style={{ textAlign: 'center' }}>
            <Text size="sm" c="dimmed">
              No slots configured
            </Text>
            <Text size="xs" c="dimmed" mt="xs">
              Add a slot to get started
            </Text>
          </Paper>
        ) : (
          <Stack gap={4}>
            {slots.map((slot, index) => (
              <Paper
                key={slot.slotId}
                p="xs"
                withBorder
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                style={{
                  cursor: 'grab',
                  opacity: draggedIndex === index ? 0.5 : 1,
                  borderColor: dragOverIndex === index ? 'var(--mantine-color-blue-5)' : undefined,
                  transition: 'border-color 0.1s',
                }}
              >
                <Group gap="xs" wrap="nowrap">
                  <IconGripVertical size={14} style={{ color: 'var(--mantine-color-gray-5)' }} />
                  <Text size="lg">{getSlotIcon(slot, slashCommands)}</Text>
                  <Box style={{ flex: 1, minWidth: 0 }}>
                    <Text size="sm" truncate>
                      {getSlotName(slot, slashCommands)}
                    </Text>
                    <Text size="xs" c="dimmed" truncate>
                      /{slot.slashCommandName}
                    </Text>
                  </Box>
                  <Group gap={4}>
                    <Tooltip label="Edit">
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="gray"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditSlot(slot);
                        }}
                      >
                        <IconSettings size={14} />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip label="Remove">
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="red"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveSlot(slot.slotId);
                        }}
                      >
                        <IconTrash size={14} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                </Group>
              </Paper>
            ))}
          </Stack>
        )}

        {/* Add Slot Button */}
        <Button
          variant="light"
          size="xs"
          leftSection={<IconPlus size={14} />}
          onClick={onAddSlot}
          fullWidth
        >
          Add Slot
        </Button>
      </Stack>
    </Box>
  );
}
