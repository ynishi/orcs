import { useState, useEffect } from 'react';
import { Stack, ScrollArea, Group, Text, Box, Checkbox, ActionIcon, Tooltip, Badge, Modal, Button, Menu } from '@mantine/core';
import { IconPlus, IconPencil, IconTrash, IconDeviceFloppy, IconDotsVertical } from '@tabler/icons-react';
import { invoke } from '@tauri-apps/api/core';
import { PersonaConfig } from '../../types/agent';
import { PersonaEditorModal } from './PersonaEditorModal';
import { handleAndPersistSystemMessage, conversationMessage } from '../../utils/systemMessage';
import { MessageType } from '../../types/message';
import { usePersonaStore } from '../../stores/personaStore';

const BACKEND_LABELS: Record<PersonaConfig['backend'], string> = {
  claude_cli: 'Claude CLI',
  claude_api: 'Claude API',
  gemini_cli: 'Gemini CLI',
  gemini_api: 'Gemini API',
  open_ai_api: 'OpenAI API',
  codex_cli: 'Codex CLI',
  kaiba_api: 'Kaiba API',
};

interface PersonasListProps {
  onToggleParticipant?: (personaId: string, isActive: boolean) => Promise<void>;
  onMessage?: (type: MessageType, author: string, text: string) => void;
  personas?: PersonaConfig[];
  activeParticipantIds?: string[];
  onRefresh?: () => Promise<void>;
  onRefreshSessions?: () => Promise<void>;
}

export function PersonasList({
  onToggleParticipant,
  onMessage,
  personas: propsPersonas,
  activeParticipantIds: propsActiveParticipantIds,
  onRefresh,
  onRefreshSessions,
}: PersonasListProps) {
  // Use personaStore for save operations
  const { addPersona, updatePersona, deletePersona, saveAdhocPersona } = usePersonaStore();

  // Use props if provided, otherwise maintain local state for backwards compatibility
  const [personaConfigs, setPersonaConfigs] = useState<PersonaConfig[]>([]);
  const [activeParticipantIds, setActiveParticipantIds] = useState<string[]>([]);

  const personas = propsPersonas ?? personaConfigs;
  const activeIds = propsActiveParticipantIds ?? activeParticipantIds;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPersona, setEditingPersona] = useState<Partial<PersonaConfig> | null>(null);
  const [deletingPersonaId, setDeletingPersonaId] = useState<string | null>(null);

  // Fetch personas from backend (only if not provided via props)
  const fetchPersonas = async () => {
    try {
      const personas = await invoke<PersonaConfig[]>('get_personas');
      const activeIds = await invoke<string[]>('get_active_participants');
      setPersonaConfigs(personas);
      setActiveParticipantIds(activeIds);
    } catch (error) {
      console.error('Failed to fetch personas:', error);
    }
  };

  useEffect(() => {
    // Only fetch if personas not provided via props
    if (!propsPersonas) {
      fetchPersonas();
    }
  }, [propsPersonas]);

  const handleToggleParticipant = async (personaId: string, isChecked: boolean) => {
    // If onToggleParticipant provided (from App.tsx via sessionSettingsStore), use it
    if (onToggleParticipant) {
      try {
        await onToggleParticipant(personaId, isChecked);
      } catch (error) {
        console.error('Failed to toggle participant:', error);
      }
      return;
    }

    // Otherwise fallback to direct backend call (backwards compatibility)
    try {
      const persona = personas.find(p => p.id === personaId);
      if (!persona) return;

      if (isChecked) {
        await invoke('add_participant', { personaId });
        onMessage && await handleAndPersistSystemMessage(
          conversationMessage(`${persona.name} が会話に参加しました`, 'success'),
          onMessage, invoke
        );
      } else {
        await invoke('remove_participant', { personaId });
        onMessage && await handleAndPersistSystemMessage(
          conversationMessage(`${persona.name} が会話から退出しました`, 'info'),
          onMessage, invoke
        );
      }

      // If onRefresh provided, call it to sync with parent
      if (onRefresh) {
        await onRefresh();
      } else {
        // Otherwise update local state for backwards compatibility
        const updatedIds = await invoke<string[]>('get_active_participants');
        setActiveParticipantIds(updatedIds);
      }
    } catch (error) {
      console.error(error);
      onMessage && await handleAndPersistSystemMessage(
        conversationMessage(`Failed to update participant: ${error}`, 'error'),
        onMessage, invoke
      );
    }
  };

  // Handler to open modal for creating or editing
  const handleOpenModal = (persona?: PersonaConfig) => {
    setEditingPersona(persona || { source: 'User' });
    setIsModalOpen(true);
  };

  // Handler to close modal
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPersona(null);
  };

  // Helper function to save and reload
  const saveAndReload = async (
    operation: () => Promise<void>,
    updatedConfigs: PersonaConfig[]
  ) => {
    try {
      await operation();
      setPersonaConfigs(updatedConfigs);

      // personaStore automatically updates its state, so onRefresh is optional now
      // Keep onRefresh call for any additional UI updates if needed
      if (onRefresh) {
        await onRefresh();
      }

      onMessage && await handleAndPersistSystemMessage(
        conversationMessage('Persona configuration saved successfully.', 'success', '✅'),
        onMessage, invoke
      );
    } catch (error) {
      console.error('Failed to save persona configs:', error);
      onMessage && await handleAndPersistSystemMessage(
        conversationMessage(`Failed to save configuration: ${error}`, 'error', '❌'),
        onMessage, invoke
      );
    }
  };

  // Handler for saving a persona (create or update)
  const handleSavePersona = async (personaToSave: PersonaConfig) => {
    const existingIndex = personas.findIndex(p => p.id === personaToSave.id);
    let updatedConfigs: PersonaConfig[];

    if (existingIndex >= 0) {
      // Update existing persona
      updatedConfigs = [...personas];
      updatedConfigs[existingIndex] = personaToSave;
      await saveAndReload(() => updatePersona(personaToSave), updatedConfigs);
    } else {
      // Add new persona
      updatedConfigs = [...personas, personaToSave];
      await saveAndReload(() => addPersona(personaToSave), updatedConfigs);
    }

    handleCloseModal();
  };

  // Handler for initiating delete confirmation
  const handleRequestDelete = (id: string) => {
    setDeletingPersonaId(id);
  };

  // Handler for confirming deletion
  const handleConfirmDelete = async () => {
    if (!deletingPersonaId) return;

    const idToDelete = deletingPersonaId;
    setDeletingPersonaId(null);

    const updatedConfigs = personas.filter(p => p.id !== idToDelete);
    await saveAndReload(() => deletePersona(idToDelete), updatedConfigs);
  };

  // Handler for cancelling deletion
  const handleCancelDelete = () => {
    setDeletingPersonaId(null);
  };

  const renderPersona = (persona: PersonaConfig) => {
    const isActive = activeIds.includes(persona.id);

    const tooltipLines = [
      persona.background && `Background: ${persona.background}`,
      persona.communication_style && `Style: ${persona.communication_style}`,
    ].filter(Boolean).join('\n');

    return (
      <Tooltip
        label={tooltipLines}
        disabled={!tooltipLines}
        withArrow
        position="right"
        multiline
        w={280}
        openDelay={400}
      >
      <Box
        key={persona.id}
        className="persona-list-item"
        style={{
          borderRadius: '4px',
          backgroundColor: isActive ? 'rgba(64, 192, 87, 0.08)' : 'transparent',
          transition: 'background-color 0.1s ease',
          cursor: 'pointer',
          borderLeft: isActive ? '2px solid var(--mantine-color-green-5)' : '2px solid transparent',
        }}
      >
        <Group gap={6} px={1} py={10} wrap="nowrap" align="flex-start">
          {/* 左: チェックボックス */}
          <Box style={{ flexShrink: 0, display: 'flex', alignItems: 'center', paddingTop: 2 }}>
            <Checkbox
              checked={isActive}
              onChange={(event) => handleToggleParticipant(persona.id, event.currentTarget.checked)}
              size="xs"
              color="green"
            />
          </Box>

          {/* 中央: ペルソナ情報 */}
          <Box style={{ flex: 1, minWidth: 0 }}>
            <Group gap={4} wrap="nowrap">
              <Text size="sm" fw={600} truncate style={{ lineHeight: 1.3 }}>
                {persona.icon}{persona.name}
              </Text>
              {persona.source === 'Adhoc' && (
                <Badge size="xs" color="orange" variant="filled" style={{ flexShrink: 0 }}>
                  Adhoc
                </Badge>
              )}
            </Group>
            <Group gap={4} mt={2}>
              <Badge size="xs" color={persona.backend === 'gemini_cli' ? 'violet' : 'gray'}>
                {BACKEND_LABELS[persona.backend] || 'Claude CLI'}
              </Badge>
              {persona.model_name && (
                <Badge size="xs" variant="outline" color="blue">
                  {persona.model_name}
                </Badge>
              )}
            </Group>
            <Text size="xs" c="dimmed" truncate mt={2} style={{ lineHeight: 1.3 }}>
              {persona.role}
            </Text>
          </Box>

          {/* 右: コンテキストメニュー（ホバー時表示） */}
          <Box
            className="persona-actions"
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
                {/* Save as permanent (Adhocのみ) */}
                {persona.source === 'Adhoc' && (
                  <>
                    <Menu.Item
                      leftSection={<IconDeviceFloppy size={14} />}
                      color="green"
                      onClick={async () => {
                        try {
                          await saveAdhocPersona(persona.id);
                          await invoke('append_system_messages', {
                            messages: [{
                              content: `💾 ${persona.name} saved as permanent persona`,
                              messageType: 'info',
                              severity: 'info',
                            }]
                          });
                          if (onRefreshSessions) await onRefreshSessions();
                        } catch (error) {
                          console.error('Failed to save adhoc persona:', error);
                          await invoke('append_system_messages', {
                            messages: [{
                              content: `❌ Failed to save persona: ${error}`,
                              messageType: 'error',
                              severity: 'error',
                            }]
                          });
                        }
                      }}
                    >
                      Save as permanent
                    </Menu.Item>
                    <Menu.Divider />
                  </>
                )}

                {/* Edit */}
                <Menu.Item
                  leftSection={<IconPencil size={14} />}
                  onClick={() => handleOpenModal(persona)}
                >
                  Edit
                </Menu.Item>

                <Menu.Divider />

                {/* Delete */}
                <Menu.Item
                  leftSection={<IconTrash size={14} />}
                  color="red"
                  onClick={() => handleRequestDelete(persona.id)}
                >
                  Delete
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Box>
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
          <Text size="sm" fw={600}>
            Personas
          </Text>
          <Tooltip label="Add persona" withArrow>
            <ActionIcon color="blue" variant="subtle" onClick={() => handleOpenModal()} size="xs">
              <IconPlus size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Stack>

      {/* ペルソナリスト */}
      <ScrollArea style={{ flex: 1 }} px="xs" type="auto">
        <Stack gap={2}>
          {personas.length > 0 && (
            <Box>
              <Text size="xs" fw={600} c="dimmed" mb={4} mt={4} px={4} style={{ letterSpacing: '0.05em' }}>
                {activeIds.length > 0 ? `${activeIds.length} PARTICIPATING` : 'ALL PERSONAS'}
              </Text>
              <Stack gap={4}>
                {personas.map(renderPersona)}
              </Stack>
            </Box>
          )}

          {/* 空の状態 */}
          {personas.length === 0 && (
            <Box p="md" style={{ textAlign: 'center' }}>
              <Text size="sm" c="dimmed">
                No personas available
              </Text>
              <Text size="xs" c="dimmed" mt="xs">
                Click + to create your first persona
              </Text>
            </Box>
          )}
        </Stack>
      </ScrollArea>

      {/* フッター */}
      <Box px="sm" pb="xs">
        <Text size="xs" c="dimmed">
          {personas.length} personas
        </Text>
      </Box>

      {/* ホバー時アクション表示用CSS */}
      <style>{`
        .persona-list-item .persona-actions {
          opacity: 0;
          transition: opacity 0.15s ease;
        }
        .persona-list-item:hover .persona-actions {
          opacity: 1;
        }
        .persona-list-item:hover {
          background-color: var(--mantine-color-gray-0);
        }
      `}</style>

      {/* モーダル */}
      <PersonaEditorModal
        opened={isModalOpen}
        onClose={handleCloseModal}
        persona={editingPersona}
        onSave={handleSavePersona}
      />

      {/* Delete confirmation modal */}
      <Modal
        opened={!!deletingPersonaId}
        onClose={handleCancelDelete}
        title="Delete Persona"
        centered
        size="sm"
      >
        <Stack gap="md">
          <Text size="sm">
            Are you sure you want to delete this persona?
          </Text>
          <Text size="xs" c="dimmed">
            This action cannot be undone.
          </Text>
          <Group justify="flex-end" gap="sm">
            <Button variant="default" onClick={handleCancelDelete}>
              Cancel
            </Button>
            <Button color="red" onClick={handleConfirmDelete}>
              Delete
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
