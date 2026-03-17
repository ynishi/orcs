import { Stack, ScrollArea, Group, Text, Box, ActionIcon, TextInput, Menu, UnstyledButton, Tooltip } from '@mantine/core';
import { IconMessage, IconMessages, IconExternalLink, IconTrash, IconPencil, IconMessageCircle, IconDotsVertical, IconMessagePlus, IconCopy, IconArchive, IconStar, IconArrowUp, IconArrowDown, IconFile, IconFileText, IconBrandJavascript, IconBrandTypescript, IconSettings, IconClipboard, IconFolderShare, IconChecklist, IconPaperclip, IconFolder } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { invoke } from '@tauri-apps/api/core';
import { revealItemInDir } from '@tauri-apps/plugin-opener';
import { useState, useMemo } from 'react';
import { UploadedFile } from '../../types/workspace';

interface FileListProps {
  files: UploadedFile[];
  onAttachToChat?: (file: UploadedFile) => void;
  onOpenFile?: (file: UploadedFile) => void;
  onRenameFile?: (file: UploadedFile, newName: string) => void;
  onDeleteFile?: (file: UploadedFile) => void;
  onGoToSession?: (file: UploadedFile) => void;
  onNewSessionWithFile?: (file: UploadedFile) => void;
  onToggleArchive?: (file: UploadedFile) => void;
  onToggleFavorite?: (file: UploadedFile) => void;
  onToggleDefaultAttachment?: (file: UploadedFile) => void;
  onMoveSortOrder?: (fileId: string, direction: 'up' | 'down') => void;
  onCopyToWorkspace?: (file: UploadedFile) => void;
  showArchived?: boolean;
}

export function FileList({ files, onAttachToChat, onOpenFile, onRenameFile, onDeleteFile, onGoToSession, onNewSessionWithFile, onToggleArchive, onToggleFavorite, onToggleDefaultAttachment, onMoveSortOrder, onCopyToWorkspace, showArchived = false }: FileListProps) {
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [editingFileName, setEditingFileName] = useState<string>('');
  const [filePreviewCache, setFilePreviewCache] = useState<Record<string, string>>({});

  const handleStartEdit = (file: UploadedFile, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingFileId(file.id);
    setEditingFileName(file.name);
  };

  const handleSaveEdit = (file: UploadedFile) => {
    if (editingFileName.trim() && editingFileName !== file.name) {
      onRenameFile?.(file, editingFileName.trim());
    }
    setEditingFileId(null);
  };

  const handleCancelEdit = () => {
    setEditingFileId(null);
    setEditingFileName('');
  };

  const handleCopyToClipboard = async (file: UploadedFile) => {
    try {
      console.log('[FileList] Copying file to clipboard:', file.path);

      // Create a promise for the clipboard content
      const contentPromise = (async () => {
        // Read file content from workspace
        const fileData = await invoke<number[]>('read_workspace_file', {
          filePath: file.path,
        });

        console.log('[FileList] File data received, length:', fileData.length);

        // Convert to string (assuming text file)
        const uint8Array = new Uint8Array(fileData);
        const decoder = new TextDecoder('utf-8');
        const content = decoder.decode(uint8Array);

        console.log('[FileList] Decoded content length:', content.length);
        return content;
      })();

      // Write to clipboard using promise-based approach to maintain user interaction context
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': contentPromise.then(text => new Blob([text], { type: 'text/plain' }))
        })
      ]);

      console.log('[FileList] Successfully copied to clipboard');

      notifications.show({
        title: 'Copied!',
        message: `File content copied to clipboard`,
        color: 'green',
      });
    } catch (err) {
      console.error('[FileList] Failed to copy to clipboard:', err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      notifications.show({
        title: 'Error',
        message: `Failed to copy file content: ${errorMessage}`,
        color: 'red',
      });
    }
  };

  const handleFileHover = async (file: UploadedFile) => {
    // Only preview text files
    if (!file.mimeType.startsWith('text/')) {
      return;
    }

    // Skip if already cached
    if (filePreviewCache[file.id]) {
      return;
    }

    try {
      // Read file content from workspace
      const fileData = await invoke<number[]>('read_workspace_file', {
        filePath: file.path,
      });

      // Convert to string
      const uint8Array = new Uint8Array(fileData);
      const decoder = new TextDecoder('utf-8');
      const content = decoder.decode(uint8Array);

      // Extract preview content
      let previewContent = content;

      // For session exports, skip metadata section (everything before ---)
      if (file.name.startsWith('session_') && file.name.endsWith('.md')) {
        const separatorIndex = content.indexOf('\n---\n');
        if (separatorIndex !== -1) {
          // Skip past separator and get the actual conversation content
          previewContent = content.slice(separatorIndex + 5).trim();
          // Remove the ## Author header line if present
          if (previewContent.startsWith('## ')) {
            const firstNewline = previewContent.indexOf('\n');
            if (firstNewline !== -1) {
              previewContent = previewContent.slice(firstNewline + 1).trim();
            }
          }
        }
      }

      // Cache the preview (first 80 characters for better context)
      const preview = previewContent.slice(0, 80).trim() + (previewContent.length > 80 ? '...' : '');
      setFilePreviewCache(prev => ({
        ...prev,
        [file.id]: preview || file.name,
      }));
    } catch (err) {
      console.error('[FileList] Failed to load file preview:', err);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (file: UploadedFile) => {
    // 出所に基づくアイコン判定（優先）
    // Session保存: session_*.md
    if (file.name.startsWith('session_') && file.name.endsWith('.md')) {
      return <IconMessages size={14} color="var(--mantine-color-blue-6)" />;
    }
    // Task保存: task_*.md
    if (file.name.startsWith('task_') && file.name.endsWith('.md')) {
      return <IconChecklist size={14} color="var(--mantine-color-violet-6)" />;
    }
    // Chat/Message保存: sessionIdがある場合（上記以外）
    if (file.sessionId) {
      return <IconMessage size={14} color="var(--mantine-color-teal-6)" />;
    }

    // 拡張子に基づくアイコン判定（フォールバック）
    const ext = file.name.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'rs': return <IconFile size={14} color="orange" />;
      case 'ts':
      case 'tsx': return <IconBrandTypescript size={14} color="blue" />;
      case 'js':
      case 'jsx': return <IconBrandJavascript size={14} color="yellow" />;
      case 'md': return <IconFileText size={14} color="gray" />;
      case 'json': return <IconSettings size={14} color="gray" />;
      case 'toml': return <IconClipboard size={14} color="gray" />;
      default: return <IconFile size={14} color="gray" />;
    }
  };

  // ソート済みファイル（メモ化）
  const sortedFiles = useMemo(() => {
    return [...files].sort((a, b) => {
      // 1. Archivedは常に最後
      if (a.isArchived !== b.isArchived) {
        return a.isArchived ? 1 : -1;
      }

      // 2. Favoriteは常に上
      if (a.isFavorite !== b.isFavorite) {
        return a.isFavorite ? -1 : 1;
      }

      // 3. Favorite内では、sort_orderがあればそれを優先
      if (a.isFavorite && b.isFavorite) {
        if (a.sortOrder != null && b.sortOrder != null) {
          return a.sortOrder - b.sortOrder;
        }
        if (a.sortOrder != null) return -1;
        if (b.sortOrder != null) return 1;
      }

      // 4. DefaultAttachmentはFavoriteの次
      if (a.isDefaultAttachment !== b.isDefaultAttachment) {
        return a.isDefaultAttachment ? -1 : 1;
      }

      // 5. それ以外はuploadedAtで降順
      return b.uploadedAt - a.uploadedAt;
    });
  }, [files]);

  // 表示するファイル（メモ化）
  const visibleFiles = useMemo(() => {
    return showArchived
      ? sortedFiles
      : sortedFiles.filter(f => !f.isArchived);
  }, [sortedFiles, showArchived]);

  // カテゴリ別ファイル（メモ化）- SessionListパターン
  const { favoriteFiles, defaultAttachmentFiles, recentFiles, archivedFiles } = useMemo(() => {
    return {
      favoriteFiles: visibleFiles.filter(f => f.isFavorite && !f.isArchived),
      defaultAttachmentFiles: visibleFiles.filter(f => f.isDefaultAttachment && !f.isFavorite && !f.isArchived),
      recentFiles: visibleFiles.filter(f => !f.isFavorite && !f.isDefaultAttachment && !f.isArchived),
      archivedFiles: visibleFiles.filter(f => f.isArchived),
    };
  }, [visibleFiles]);

  // Favoriteファイルの数を数える（UP/DOWNボタンの表示判定用）
  const favoriteFilesCount = favoriteFiles.length;

  // ファイルレンダリング関数（ListItem型）
  const renderFile = (file: UploadedFile) => {
    const isSelected = file.id === selectedFileId;

    return (
      <Box
        key={file.id}
        className="file-list-item"
        style={{
          borderRadius: '4px',
          backgroundColor: isSelected ? 'var(--mantine-color-blue-0)' : 'transparent',
          transition: 'background-color 0.1s ease',
          cursor: 'pointer',
          opacity: file.isArchived ? 0.6 : 1,
          borderLeft: isSelected ? '2px solid var(--mantine-color-blue-5)' : '2px solid transparent',
        }}
      >
      {editingFileId === file.id ? (
        // 編集モード
        <Box px="xs" py={4}>
          <Group gap={6} wrap="nowrap">
            <Box style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>{getFileIcon(file)}</Box>
            <Box style={{ flex: 1, minWidth: 0 }}>
              <TextInput
                size="xs"
                value={editingFileName}
                onChange={(e) => setEditingFileName(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSaveEdit(file);
                  } else if (e.key === 'Escape') {
                    handleCancelEdit();
                  }
                }}
                onBlur={() => handleSaveEdit(file)}
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            </Box>
          </Group>
        </Box>
      ) : (
        <Tooltip
          label={filePreviewCache[file.id] || 'Hover to preview...'}
          disabled={!file.mimeType.startsWith('text/')}
          withArrow
          position="right"
          multiline
          w={220}
          openDelay={400}
        >
          <UnstyledButton
            onClick={() => setSelectedFileId(file.id)}
            onDoubleClick={(e) => handleStartEdit(file, e)}
            onMouseEnter={() => {
              void handleFileHover(file);
            }}
            style={{ width: '100%', textAlign: 'left' }}
          >
            <Group gap={6} px="xs" py={6} wrap="nowrap" align="flex-start">
              {/* 左: Favoriteトグル + ファイルタイプアイコン */}
              <ActionIcon
                size={18}
                variant="transparent"
                color={file.isFavorite ? 'yellow' : 'gray'}
                className={file.isFavorite ? '' : 'file-favorite-toggle'}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite?.(file);
                }}
                style={{ flexShrink: 0 }}
              >
                <IconStar
                  size={12}
                  fill={file.isFavorite ? 'var(--mantine-color-yellow-5)' : 'none'}
                  color={file.isFavorite ? 'var(--mantine-color-yellow-5)' : 'var(--mantine-color-gray-4)'}
                />
              </ActionIcon>
              <Box style={{ flexShrink: 0, display: 'flex', alignItems: 'center', paddingTop: 2 }}>
                {getFileIcon(file)}
              </Box>

              {/* 中央: ファイル名 + メタデータ（1行） */}
              <Box style={{ flex: 1, minWidth: 0 }}>
                <Text size="sm" fw={isSelected ? 600 : 400} truncate style={{ lineHeight: 1.3 }}>
                  {file.name}
                </Text>
                <Text size="xs" c="dimmed" truncate mt={1} style={{ whiteSpace: 'nowrap' }}>
                  {[
                    formatFileSize(file.size),
                    formatRelativeTime(file.uploadedAt),
                    file.isArchived ? 'Archived' : '',
                  ].filter(Boolean).join(' · ')}
                </Text>
              </Box>

              {/* 右: コンテキストメニュー（ホバー時表示） */}
              <Box
                className="file-actions"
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
                    {/* Go to conversation（sessionIdがある場合のみ） */}
                    {file.sessionId && (
                      <>
                        <Menu.Item
                          leftSection={<IconMessageCircle size={14} />}
                          color="violet"
                          onClick={() => onGoToSession?.(file)}
                        >
                          Go to conversation
                        </Menu.Item>
                        <Menu.Divider />
                      </>
                    )}

                    {/* Favorite toggle */}
                    {onToggleFavorite && (
                      <Menu.Item
                        leftSection={<IconStar size={14} />}
                        onClick={() => onToggleFavorite(file)}
                      >
                        {file.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      </Menu.Item>
                    )}

                    {/* Default Attachment toggle */}
                    {onToggleDefaultAttachment && (
                      <Menu.Item
                        leftSection={<IconPaperclip size={14} />}
                        onClick={() => onToggleDefaultAttachment(file)}
                      >
                        {file.isDefaultAttachment ? 'Remove from auto-attach' : 'Auto-attach to new sessions'}
                      </Menu.Item>
                    )}

                    <Menu.Divider />

                    {/* New chat with this file */}
                    <Menu.Item
                      leftSection={<IconMessagePlus size={14} />}
                      color="blue"
                      onClick={() => onNewSessionWithFile?.(file)}
                    >
                      New chat with this file
                    </Menu.Item>

                    {/* Attach to chat */}
                    <Menu.Item
                      leftSection={<IconMessage size={14} />}
                      onClick={() => onAttachToChat?.(file)}
                    >
                      Attach to chat
                    </Menu.Item>

                    {/* Copy to clipboard */}
                    <Menu.Item
                      leftSection={<IconCopy size={14} />}
                      onClick={() => {
                        void handleCopyToClipboard(file);
                      }}
                    >
                      Copy to clipboard
                    </Menu.Item>

                    {/* Open file */}
                    <Menu.Item
                      leftSection={<IconExternalLink size={14} />}
                      onClick={() => onOpenFile?.(file)}
                    >
                      Open file
                    </Menu.Item>

                    {/* Reveal in Finder */}
                    <Menu.Item
                      leftSection={<IconFolder size={14} />}
                      onClick={() => {
                        void revealItemInDir(file.path);
                      }}
                    >
                      Reveal in Finder
                    </Menu.Item>

                    {/* Rename */}
                    <Menu.Item
                      leftSection={<IconPencil size={14} />}
                      onClick={() => {
                        setEditingFileId(file.id);
                        setEditingFileName(file.name);
                      }}
                    >
                      Rename
                    </Menu.Item>

                    {/* Copy to another workspace */}
                    {onCopyToWorkspace && (
                      <Menu.Item
                        leftSection={<IconFolderShare size={14} />}
                        onClick={() => onCopyToWorkspace(file)}
                      >
                        Copy to workspace...
                      </Menu.Item>
                    )}

                    {/* Move Up/Down (favoriteファイルが2つ以上ある場合のみ) */}
                    {file.isFavorite && onMoveSortOrder && favoriteFilesCount >= 2 && (
                      <>
                        <Menu.Item
                          leftSection={<IconArrowUp size={14} />}
                          onClick={() => onMoveSortOrder(file.id, 'up')}
                        >
                          Move Up
                        </Menu.Item>
                        <Menu.Item
                          leftSection={<IconArrowDown size={14} />}
                          onClick={() => onMoveSortOrder(file.id, 'down')}
                        >
                          Move Down
                        </Menu.Item>
                      </>
                    )}

                    <Menu.Divider />

                    {/* Archive/Unarchive */}
                    <Menu.Item
                      leftSection={<IconArchive size={14} />}
                      onClick={() => onToggleArchive?.(file)}
                    >
                      {file.isArchived ? 'Unarchive' : 'Archive'}
                    </Menu.Item>

                    {/* Delete */}
                    <Menu.Item
                      leftSection={<IconTrash size={14} />}
                      color="red"
                      onClick={() => onDeleteFile?.(file)}
                    >
                      Delete
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Box>
            </Group>
          </UnstyledButton>
        </Tooltip>
      )}
    </Box>
    );
  };

  return (
    <Stack gap="xs" h="100%">
      {/* ファイルリスト */}
      <ScrollArea style={{ flex: 1 }} px="xs" type="auto">
        <Stack gap={2}>
          {/* Favoritesセクション */}
          {favoriteFiles.length > 0 && (
            <Box>
              <Text size="xs" fw={600} c="dimmed" mb={4} mt={4} px="xs" style={{ letterSpacing: '0.05em' }}>
                FAVORITES
              </Text>
              <Stack gap={1}>
                {favoriteFiles.map(renderFile)}
              </Stack>
            </Box>
          )}

          {/* Default Attachmentsセクション */}
          {defaultAttachmentFiles.length > 0 && (
            <Box>
              <Text size="xs" fw={600} c="dimmed" mb={4} mt={8} px="xs" style={{ letterSpacing: '0.05em' }}>
                AUTO-ATTACH
              </Text>
              <Stack gap={1}>
                {defaultAttachmentFiles.map(renderFile)}
              </Stack>
            </Box>
          )}

          {/* Recentセクション */}
          {recentFiles.length > 0 && (
            <Box>
              <Text size="xs" fw={600} c="dimmed" mb={4} mt={8} px="xs" style={{ letterSpacing: '0.05em' }}>
                RECENT
              </Text>
              <Stack gap={1}>
                {recentFiles.map(renderFile)}
              </Stack>
            </Box>
          )}

          {/* Archivedセクション */}
          {showArchived && archivedFiles.length > 0 && (
            <Box>
              <Text size="xs" fw={600} c="dimmed" mb={4} mt={8} px="xs" style={{ letterSpacing: '0.05em' }}>
                ARCHIVED
              </Text>
              <Stack gap={1}>
                {archivedFiles.map(renderFile)}
              </Stack>
            </Box>
          )}

          {/* 空の状態 */}
          {files.length === 0 && (
            <Box p="md" style={{ textAlign: 'center' }}>
              <Text size="sm" c="dimmed">
                No files yet
              </Text>
            </Box>
          )}
        </Stack>
      </ScrollArea>

      {/* フッター */}
      <Box px="sm" pb="xs">
        <Text size="xs" c="dimmed">
          {files.length} items
        </Text>
      </Box>

      {/* ホバー時アクション表示用CSS */}
      <style>{`
        .file-list-item .file-actions {
          opacity: 0;
          transition: opacity 0.15s ease;
        }
        .file-list-item:hover .file-actions {
          opacity: 1;
        }
        .file-list-item .file-favorite-toggle {
          opacity: 0;
          transition: opacity 0.15s ease;
        }
        .file-list-item:hover .file-favorite-toggle {
          opacity: 0.6;
        }
        .file-list-item .file-favorite-toggle:hover {
          opacity: 1;
        }
        .file-list-item:hover {
          background-color: var(--mantine-color-gray-0);
        }
      `}</style>
    </Stack>
  );
}

// 相対時間フォーマット（SessionListのformatDateと同じロジック）
function formatRelativeTime(timestamp: number): string {
  const now = Date.now() / 1000; // Convert to seconds
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60);
  const hours = Math.floor(diff / 3600);
  const days = Math.floor(diff / 86400);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp * 1000).toLocaleDateString();
}
