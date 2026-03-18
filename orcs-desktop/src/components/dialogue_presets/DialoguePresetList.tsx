import { useState, useEffect } from 'react';
import { Stack, Button, Group, Text, ScrollArea, ActionIcon, Modal, TextInput, Select, MultiSelect, Tooltip, Badge, Box, Menu } from '@mantine/core';
import { IconPlus, IconTrash, IconPencil, IconDotsVertical } from '@tabler/icons-react';
import { invoke } from '@tauri-apps/api/core';
import { notifications } from '@mantine/notifications';
import type { DialoguePreset } from '../../types/conversation';
import { EXECUTION_STRATEGIES, CONVERSATION_MODES, TALK_STYLES, DEFAULT_STYLE_ICON, DEFAULT_STYLE_LABEL } from '../../types/conversation';
import { usePersonaStore } from '../../stores/personaStore';

interface DialoguePresetListProps {
  onStrategyChange?: (strategy: string) => void;
  onConversationModeChange?: (mode: string) => void;
  onTalkStyleChange?: (style: string | null) => void;
  onPresetsChanged?: () => void;
  executionStrategy?: string;
  conversationMode?: string;
  talkStyle?: string | null;
}

const EMPTY_FORM = {
  name: '',
  icon: '',
  description: '',
  executionStrategy: 'broadcast',
  conversationMode: 'normal',
  talkStyle: 'Brainstorm',
  defaultPersonaIds: [] as string[],
};

export function DialoguePresetList({
  onStrategyChange,
  onConversationModeChange,
  onTalkStyleChange,
  onPresetsChanged,
  executionStrategy,
  conversationMode,
  talkStyle,
}: DialoguePresetListProps) {
  const [presets, setPresets] = useState<DialoguePreset[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpened, setModalOpened] = useState(false);
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [formState, setFormState] = useState({ ...EMPTY_FORM });
  const personas = usePersonaStore((s) => s.personas);

  const loadPresets = async () => {
    try {
      setLoading(true);
      const loadedPresets = await invoke<DialoguePreset[]>('get_dialogue_presets');
      setPresets(loadedPresets);
    } catch (error) {
      console.error('Failed to load dialogue presets:', error);
      notifications.show({
        title: 'Error',
        message: `Failed to load presets: ${error}`,
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPresets();
  }, []);

  const openCreateModal = () => {
    setEditingPresetId(null);
    setFormState({ ...EMPTY_FORM });
    setModalOpened(true);
  };

  const openEditModal = (preset: DialoguePreset) => {
    setEditingPresetId(preset.id);
    setFormState({
      name: preset.name,
      icon: preset.icon || '',
      description: preset.description || '',
      executionStrategy: preset.executionStrategy,
      conversationMode: preset.conversationMode,
      talkStyle: preset.talkStyle || 'Brainstorm',
      defaultPersonaIds: preset.defaultPersonaIds || [],
    });
    setModalOpened(true);
  };

  const handleSavePreset = async () => {
    if (!formState.name.trim()) {
      notifications.show({
        title: 'Validation Error',
        message: 'Please enter a preset name',
        color: 'red',
      });
      return;
    }

    try {
      const preset: DialoguePreset = {
        id: editingPresetId || crypto.randomUUID(),
        name: formState.name,
        icon: formState.icon || undefined,
        description: formState.description || undefined,
        executionStrategy: formState.executionStrategy as any,
        conversationMode: formState.conversationMode as any,
        talkStyle: formState.talkStyle as any,
        createdAt: editingPresetId
          ? (presets.find(p => p.id === editingPresetId)?.createdAt || new Date().toISOString())
          : new Date().toISOString(),
        source: 'user',
        defaultPersonaIds: formState.defaultPersonaIds,
      };

      await invoke('save_dialogue_preset', { preset });

      const action = editingPresetId ? 'updated' : 'created';
      notifications.show({
        title: 'Success',
        message: `Preset "${preset.name}" ${action}`,
        color: 'green',
      });

      setModalOpened(false);
      setEditingPresetId(null);
      setFormState({ ...EMPTY_FORM });

      await loadPresets();
      onPresetsChanged?.();
    } catch (error) {
      console.error('Failed to save preset:', error);
      notifications.show({
        title: 'Error',
        message: `Failed to save preset: ${error}`,
        color: 'red',
      });
    }
  };

  const handleDeletePreset = async (presetId: string, presetName: string) => {
    if (!confirm(`Delete preset "${presetName}"?`)) {
      return;
    }

    try {
      await invoke('delete_dialogue_preset', { presetId });

      notifications.show({
        title: 'Success',
        message: `Preset "${presetName}" deleted`,
        color: 'green',
      });

      await loadPresets();
      onPresetsChanged?.();
    } catch (error) {
      console.error('Failed to delete preset:', error);
      notifications.show({
        title: 'Error',
        message: `Failed to delete preset: ${error}`,
        color: 'red',
      });
    }
  };

  const isEditing = editingPresetId !== null;

  const userPresets = presets.filter(p => p.source === 'user');
  const systemPresets = presets.filter(p => p.source === 'system');

  const renderPreset = (preset: DialoguePreset, isSystem: boolean) => {
    const tooltipLines = [
      preset.description,
      `Strategy: ${EXECUTION_STRATEGIES.find(s => s.value === preset.executionStrategy)?.label || preset.executionStrategy}`,
      `Mode: ${CONVERSATION_MODES.find(m => m.value === preset.conversationMode)?.label || preset.conversationMode}`,
      preset.talkStyle && `Style: ${TALK_STYLES.find(s => s.value === preset.talkStyle)?.label || preset.talkStyle}`,
      preset.defaultPersonaIds && preset.defaultPersonaIds.length > 0 &&
        `Personas: ${preset.defaultPersonaIds.map(id => personas.find(p => p.id === id)?.name || id).join(', ')}`,
    ].filter(Boolean).join('\n');

    return (
      <Tooltip
        key={preset.id}
        label={tooltipLines}
        withArrow
        position="right"
        multiline
        w={280}
        openDelay={400}
      >
        <Box
          className="preset-list-item"
          style={{
            borderRadius: '4px',
            backgroundColor: 'transparent',
            transition: 'background-color 0.1s ease',
            cursor: isSystem ? 'default' : 'pointer',
            borderLeft: '2px solid transparent',
          }}
          onClick={isSystem ? undefined : () => openEditModal(preset)}
        >
          <Group gap={6} px={1} py={10} wrap="nowrap" align="flex-start">
            {/* 中央: プリセット情報 */}
            <Box style={{ flex: 1, minWidth: 0 }}>
              <Group gap={4} wrap="nowrap">
                <Text size="sm" fw={600} truncate style={{ lineHeight: 1.3 }}>
                  {preset.icon} {preset.name}
                </Text>
                {isSystem && (
                  <Badge size="xs" variant="light" color="blue" style={{ flexShrink: 0 }}>
                    System
                  </Badge>
                )}
              </Group>
              {preset.description && (
                <Text size="xs" c="dimmed" lineClamp={1} mt={2} style={{ lineHeight: 1.3 }}>
                  {preset.description}
                </Text>
              )}
            </Box>

            {/* 右: コンテキストメニュー（User presetのみ、ホバー時表示） */}
            {!isSystem && (
              <Box
                className="preset-actions"
                style={{ flexShrink: 0, display: 'flex', alignItems: 'center', paddingTop: 2 }}
                onClick={(e) => e.stopPropagation()}
              >
                <Menu position="bottom-end" withinPortal>
                  <Menu.Target>
                    <ActionIcon
                      size="xs"
                      color="gray"
                      variant="subtle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <IconDotsVertical size={14} />
                    </ActionIcon>
                  </Menu.Target>

                  <Menu.Dropdown onClick={(e) => e.stopPropagation()}>
                    <Menu.Item
                      leftSection={<IconPencil size={14} />}
                      onClick={() => openEditModal(preset)}
                    >
                      Edit
                    </Menu.Item>
                    <Menu.Divider />
                    <Menu.Item
                      leftSection={<IconTrash size={14} />}
                      color="red"
                      onClick={() => handleDeletePreset(preset.id, preset.name)}
                    >
                      Delete
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Box>
            )}
          </Group>
        </Box>
      </Tooltip>
    );
  };

  return (
    <Stack gap="xs" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* ヘッダー */}
      <Stack gap="xs" px="sm">
        <Group justify="space-between">
          <Text size="sm" fw={600}>Dialogue Presets</Text>
          <Tooltip label="Add preset" withArrow>
            <ActionIcon color="blue" variant="subtle" onClick={openCreateModal} size="xs">
              <IconPlus size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Stack>

      {/* Current Session Settings */}
      <Box px="sm">
        <Box p="xs" style={{ backgroundColor: 'var(--mantine-color-gray-0)', borderRadius: 4 }}>
          <Text size="xs" fw={600} c="dimmed" mb={4}>
            Current Session
          </Text>
          <Stack gap={4}>
            <Select
              size="xs"
              label="Talk Style"
              data={[
                { value: '', label: `${DEFAULT_STYLE_ICON} ${DEFAULT_STYLE_LABEL}` },
                ...TALK_STYLES.map(style => ({
                  value: style.value,
                  label: `${style.icon} ${style.label}`,
                })),
              ]}
              value={talkStyle || ''}
              onChange={(value) => onTalkStyleChange?.(value || null)}
              placeholder={DEFAULT_STYLE_LABEL}
              clearable
              maxDropdownHeight={280}
              styles={{ label: { fontSize: 11, color: 'var(--mantine-color-dimmed)' } }}
            />
            <Select
              size="xs"
              label="Strategy"
              data={EXECUTION_STRATEGIES.map(strategy => ({
                value: strategy.value,
                label: `${strategy.icon} ${strategy.label}`,
              }))}
              value={executionStrategy || 'broadcast'}
              onChange={(value) => onStrategyChange?.(value || 'broadcast')}
              allowDeselect={false}
              styles={{ label: { fontSize: 11, color: 'var(--mantine-color-dimmed)' } }}
            />
            <Select
              size="xs"
              label="Mode"
              data={CONVERSATION_MODES.map(mode => ({
                value: mode.value,
                label: `${mode.icon} ${mode.label}`,
              }))}
              value={conversationMode || 'normal'}
              onChange={(value) => onConversationModeChange?.(value || 'normal')}
              allowDeselect={false}
              styles={{ label: { fontSize: 11, color: 'var(--mantine-color-dimmed)' } }}
            />
          </Stack>
        </Box>
      </Box>

      {/* プリセットリスト */}
      <ScrollArea style={{ flex: 1 }} px="xs" type="auto">
        <Stack gap={2}>
          {/* User Presets */}
          {userPresets.length > 0 && (
            <Box>
              <Text size="xs" fw={600} c="dimmed" mb={4} mt={4} px={4} style={{ letterSpacing: '0.05em' }}>
                USER PRESETS
              </Text>
              <Stack gap={4}>
                {userPresets.map((preset) => renderPreset(preset, false))}
              </Stack>
            </Box>
          )}

          {/* System Presets */}
          {systemPresets.length > 0 && (
            <Box>
              <Text size="xs" fw={600} c="dimmed" mb={4} mt={8} px={4} style={{ letterSpacing: '0.05em' }}>
                SYSTEM PRESETS
              </Text>
              <Stack gap={4}>
                {systemPresets.map((preset) => renderPreset(preset, true))}
              </Stack>
            </Box>
          )}

          {presets.length === 0 && !loading && (
            <Box p="md" style={{ textAlign: 'center' }}>
              <Text size="sm" c="dimmed">
                No presets available
              </Text>
              <Text size="xs" c="dimmed" mt="xs">
                Click + to create your first preset
              </Text>
            </Box>
          )}
        </Stack>
      </ScrollArea>

      {/* フッター */}
      <Box px="sm" pb="xs">
        <Text size="xs" c="dimmed">
          {presets.length} presets
        </Text>
      </Box>

      {/* ホバー時アクション表示用CSS */}
      <style>{`
        .preset-list-item .preset-actions {
          opacity: 0;
          transition: opacity 0.15s ease;
        }
        .preset-list-item:hover .preset-actions {
          opacity: 1;
        }
        .preset-list-item:hover {
          background-color: var(--mantine-color-gray-0);
        }
      `}</style>

      <Modal
        opened={modalOpened}
        onClose={() => { setModalOpened(false); setEditingPresetId(null); }}
        title={isEditing ? 'Edit Preset' : 'Create New Preset'}
        size="md"
      >
        <Stack gap="md">
          <TextInput
            label="Preset Name"
            placeholder="e.g., Quick Brainstorm"
            value={formState.name}
            onChange={(e) => setFormState({ ...formState, name: e.target.value })}
            required
          />

          <TextInput
            label="Icon (Emoji)"
            placeholder="e.g., 💡"
            value={formState.icon}
            onChange={(e) => setFormState({ ...formState, icon: e.target.value })}
          />

          <TextInput
            label="Description"
            placeholder="e.g., Broadcast + Concise + Brainstorm"
            value={formState.description}
            onChange={(e) => setFormState({ ...formState, description: e.target.value })}
          />

          <Select
            label="Talk Style"
            data={TALK_STYLES.map(s => ({ value: s.value, label: s.label }))}
            value={formState.talkStyle}
            onChange={(value) => setFormState({ ...formState, talkStyle: value || 'Brainstorm' })}
            required
          />

          <Select
            label="Execution Strategy"
            data={EXECUTION_STRATEGIES.map(s => ({ value: s.value, label: s.label }))}
            value={formState.executionStrategy}
            onChange={(value) => setFormState({ ...formState, executionStrategy: value || 'broadcast' })}
            required
          />

          <Select
            label="Conversation Mode"
            data={CONVERSATION_MODES.map(m => ({ value: m.value, label: m.label }))}
            value={formState.conversationMode}
            onChange={(value) => setFormState({ ...formState, conversationMode: value || 'normal' })}
            required
          />

          <MultiSelect
            label="Default Personas"
            description="Auto-added when preset is applied"
            data={personas.map(p => ({ value: p.id, label: `${p.icon || ''} ${p.name} (${p.role})`.trim() }))}
            value={formState.defaultPersonaIds}
            onChange={(value) => setFormState({ ...formState, defaultPersonaIds: value })}
            placeholder="Select personas..."
            clearable
            searchable
          />

          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={() => { setModalOpened(false); setEditingPresetId(null); }}>
              Cancel
            </Button>
            <Button onClick={handleSavePreset}>
              {isEditing ? 'Save' : 'Create'}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
