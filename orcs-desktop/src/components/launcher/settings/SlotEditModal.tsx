/**
 * SlotEditModal - Modal for creating/editing a Launcher slot.
 *
 * Allows configuration of:
 * - SlashCommand selection
 * - Custom icon/label
 * - File handling behavior
 * - Result display preferences
 */

import { useState, useEffect } from 'react';
import {
  Modal,
  Stack,
  Select,
  TextInput,
  Group,
  Button,
  Text,
  Radio,
  Checkbox,
  Divider,
  Box,
} from '@mantine/core';
import type { LauncherSlot, FileAttachTarget, ResultDisplay } from '../../../types/launcher';
import { createLauncherSlot } from '../../../types/launcher';
import type { SlashCommand } from '../../../types/slash_command';

interface SlotEditModalProps {
  opened: boolean;
  slot: LauncherSlot | null; // null = creating new slot
  slashCommands: SlashCommand[];
  existingSlotIds: string[];
  onClose: () => void;
  onSave: (slot: LauncherSlot) => void;
}

export function SlotEditModal({
  opened,
  slot,
  slashCommands,
  existingSlotIds,
  onClose,
  onSave,
}: SlotEditModalProps) {
  const isNew = slot === null;

  // Form state
  const [selectedCommand, setSelectedCommand] = useState<string>('');
  const [customIcon, setCustomIcon] = useState<string>('');
  const [customLabel, setCustomLabel] = useState<string>('');
  const [fileAttachTo, setFileAttachTo] = useState<FileAttachTarget>('message');
  const [autoAnalyze, setAutoAnalyze] = useState(true);
  const [resultDisplay, setResultDisplay] = useState<ResultDisplay>('popover');
  const [autoCopyResult, setAutoCopyResult] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (opened) {
      if (slot) {
        // Editing existing slot
        setSelectedCommand(slot.slashCommandName);
        setCustomIcon(slot.icon || '');
        setCustomLabel(slot.description || '');
        setFileAttachTo(slot.fileHandling?.attachTo || 'message');
        setAutoAnalyze(slot.fileHandling?.autoAnalyze ?? true);
        setResultDisplay(slot.resultDisplay);
        setAutoCopyResult(slot.autoCopyResult);
      } else {
        // Creating new slot
        setSelectedCommand('');
        setCustomIcon('');
        setCustomLabel('');
        setFileAttachTo('message');
        setAutoAnalyze(true);
        setResultDisplay('popover');
        setAutoCopyResult(false);
      }
    }
  }, [opened, slot]);

  const handleSave = () => {
    if (!selectedCommand) return;

    // Generate new slot ID if creating
    const slotId = slot?.slotId || generateSlotId(existingSlotIds);

    const newSlot: LauncherSlot = {
      ...createLauncherSlot(slotId, selectedCommand),
      icon: customIcon || undefined,
      description: customLabel || undefined,
      fileHandling: {
        attachTo: fileAttachTo,
        autoAnalyze,
      },
      resultDisplay,
      autoCopyResult,
    };

    onSave(newSlot);
    onClose();
  };

  // Get command options for select
  const commandOptions = slashCommands.map((cmd) => ({
    value: cmd.name,
    label: `${cmd.icon} /${cmd.name} - ${cmd.description}`,
  }));

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={isNew ? 'Add Slot' : 'Edit Slot'}
      size="md"
    >
      <Stack gap="md">
        {/* Basic Settings */}
        <Box>
          <Text size="sm" fw={500} mb="xs">
            Basic
          </Text>
          <Stack gap="sm">
            <Select
              label="SlashCommand"
              placeholder="Select a command..."
              data={commandOptions}
              value={selectedCommand}
              onChange={(value) => setSelectedCommand(value || '')}
              searchable
              required
              nothingFoundMessage={
                slashCommands.length === 0
                  ? 'No commands available. Create a SlashCommand first.'
                  : 'No matching commands'
              }
            />
            <Group grow>
              <TextInput
                label="Custom Icon"
                placeholder="e.g., 🔍"
                value={customIcon}
                onChange={(e) => setCustomIcon(e.currentTarget.value)}
                description="Override the command's default icon"
              />
              <TextInput
                label="Custom Label"
                placeholder="e.g., Quick Review"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.currentTarget.value)}
                description="Override the command's description"
              />
            </Group>
          </Stack>
        </Box>

        <Divider />

        {/* File Handling */}
        <Box>
          <Text size="sm" fw={500} mb="xs">
            File Handling
          </Text>
          <Stack gap="sm">
            <Text size="xs" c="dimmed">
              When files are dropped:
            </Text>
            <Radio.Group value={fileAttachTo} onChange={(v) => setFileAttachTo(v as FileAttachTarget)}>
              <Stack gap="xs">
                <Radio value="message" label="Attach to message" />
                <Radio value="workspace" label="Add to workspace" />
                <Radio value="both" label="Both" />
              </Stack>
            </Radio.Group>
            <Checkbox
              label="Auto-analyze file type"
              checked={autoAnalyze}
              onChange={(e) => setAutoAnalyze(e.currentTarget.checked)}
            />
          </Stack>
        </Box>

        <Divider />

        {/* Result Display */}
        <Box>
          <Text size="sm" fw={500} mb="xs">
            Result Display
          </Text>
          <Stack gap="sm">
            <Text size="xs" c="dimmed">
              Display result in:
            </Text>
            <Radio.Group value={resultDisplay} onChange={(v) => setResultDisplay(v as ResultDisplay)}>
              <Stack gap="xs">
                <Radio value="popover" label="Popover (in Launcher)" />
                <Radio value="notification" label="System notification" />
                <Radio value="open_session" label="Open in ORCS main window" />
              </Stack>
            </Radio.Group>
            <Checkbox
              label="Auto-copy result to clipboard"
              checked={autoCopyResult}
              onChange={(e) => setAutoCopyResult(e.currentTarget.checked)}
            />
          </Stack>
        </Box>

        <Divider />

        {/* Actions */}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!selectedCommand}>
            {isNew ? 'Add' : 'Save'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

/**
 * Generate a unique slot ID.
 */
function generateSlotId(existingIds: string[]): string {
  // Try numeric IDs first
  for (let i = 1; i <= 99; i++) {
    const id = String(i);
    if (!existingIds.includes(id)) {
      return id;
    }
  }
  // Fallback to UUID-style
  return `slot-${Date.now()}`;
}
