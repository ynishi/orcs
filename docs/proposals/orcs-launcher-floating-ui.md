# Orcs Launcher: Task-Direct Floating UI

## Overview

現状のAI/Agentツールは3つのパラダイムに分類できる：

| パラダイム | 例 | 特徴 |
|-----------|-----|------|
| **Embedded型** | Cursor, Copilot | エディタ統合、コード文脈特化 |
| **Chat Interface型** | ChatGPT, Claude.ai | 対話ベース、汎用的 |
| **Launcher型** | Raycast AI, Alfred | コマンド/検索起点、拡張性重視 |

本提案は、Launcher型に **ファイル直投げ → 即処理 → 結果PON** というシンプルなワークフローを加え、ORCSのSlashCommandエコシステムと直結させる。

```
[ファイルD&D] → [SlashCommand自動実行] → [結果PON] → [コピー/Reveal/本体連携]
```

### ORCSならではの価値

| 既存Launcher (Raycast等) | Orcs Launcher |
|--------------------------|---------------|
| 検索・コマンド入力起点 | **ファイルD&D起点** |
| 汎用AIアシスタント | **SlashCommand特化** |
| 個別に拡張設定が必要 | **Workspace連携で即使える** |

## Problem Statement

### 各パラダイムの課題

| タイプ | 例 | 課題 |
|--------|-----|------|
| **Embedded型** | Cursor, Copilot, Windsurf | エディタ依存、コンテキストは「今開いてるファイル」に限定 |
| **Chat Interface型** | ChatGPT, Claude.ai | タスク実行までの手順が多い、認知負荷が高い |
| **Launcher型** | Raycast AI, Alfred | 汎用的すぎる、独自設定が必要、ワークスペース連携なし |

### Orcs Launcherが解決すること

- **ファイル起点のTask直結** - D&Dするだけで処理が走る
- **Zero Configuration** - ORCSのSlashCommandがそのまま使える
- **常駐型軽量インターフェース** - 作業を中断せずAIを呼び出せる

## Proposed Solution: Orcs Launcher

### コンセプト

Launcherの「常駐・軽量」 + ORCSの「SlashCommand実行力」を組み合わせた、シンプルで直感的なUI。

**設計思想**:
- **シンプル** - D&Dするだけで動く、設定不要
- **直感的** - アイコンを見ればアクションがわかる
- **Orcs Native** - 既存SlashCommand/Workspaceをそのまま活用

### 主要機能

1. **フローティングIconBar** - 常に画面上に表示される超軽量UI
2. **ファイルDrag & Drop** - SlashCommandの引数として即座に処理
3. **結果ポップオーバー** - 軽量な結果表示、コピー/Reveal対応
4. **本体Session連携** - 詳細確認は本体Orcsで

### UI形式

```
┌─────────────────────────────────────────┐
│  ⚙️  │  📝  │  🔍  │  💬  │  📋  │  ▼  │  ← IconBar (常駐)
└─────────────────────────────────────────┘
        ↓ ファイルD&D or クリック
┌─────────────────────────────────────────┐
│  Result Popover                         │
│  ─────────────────────────────────────  │
│  [Review結果などがここに表示]            │
│                                         │
│  [Copy] [Reveal in Orcs] [Close]        │
└─────────────────────────────────────────┘
```

### 呼び出し方式

| 方式 | 説明 | 状態 |
|------|------|------|
| **メニューバー常駐** | メニューバーアイコンをクリックでLauncherウィンドウをActive化 | **採用** |
| **グローバルショートカット** | `Cmd + Shift + O` などで即座にActive化 | **採用** |
| **フローティングウィンドウ** | 常時表示モード | 将来検討 |

#### macOS UI制約と設計判断

macOSでD&Dを受け付けるには、ウィンドウがActive（最前面＋フォーカス）である必要がある。

```
フロー:
1. Menu Barアイコンクリック or グローバルショートカット
2. LauncherウィンドウをActive化（最前面 + フォーカス）
3. ウィンドウにファイルをD&D
4. SlashCommand実行 → 結果表示
```

**検討したが見送った方式:**
- **NSPanel floatingPanel** - フォーカス奪わずD&D可能だが、Tauriでの対応が不明確
- **Popover直接D&D** - 不安定、基本的に動作しない

#### ウィンドウ状態管理

**ウィンドウ一覧:**

| ウィンドウ | ラベル | 用途 |
|-----------|--------|------|
| **Main** | `main` | ORCS Desktop本体（チャット、セッション管理等） |
| **Launcher** | `launcher` | 軽量フローティングUI（QuickAction実行） |

**起動トリガーと期待される動作:**

| トリガー | 期待される動作 |
|----------|----------------|
| **Dockアイコンクリック** | Mainウィンドウをフロント表示 |
| **グローバルショートカット (Cmd+Shift+O)** | Launcherウィンドウをトグル（表示/非表示） |
| **TrayIconメニュー "Open Launcher"** | Launcherウィンドウを表示 |
| **TrayIconメニュー "Quit"** | アプリ終了 |
| **Launcherで "Reveal in Orcs"** | Mainウィンドウを表示して該当セッションを開く |

**状態遷移:**

```
┌─────────────────────────────────────────────────────────────┐
│                      アプリ起動                              │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│  Main: 表示 (フォーカス)                                     │
│  Launcher: 非表示                                           │
│  TrayIcon: 表示                                             │
└─────────────────────────────────────────────────────────────┘
        ↓                              ↓
   Dockクリック                   Cmd+Shift+O / Trayメニュー
        ↓                              ↓
┌─────────────────┐          ┌─────────────────────────────┐
│  Main: フロント  │          │  Main: そのまま              │
│  Launcher: -    │          │  Launcher: 表示 (トグル)     │
└─────────────────┘          └─────────────────────────────┘
```

**注意:** TrayIconの直接クリックでLauncherトグルは行わない（macOSではTrayクリックは基本的にメニュー表示のため）

#### 結果表示とウィンドウサイズ

Launcherウィンドウは軽量（400x80）なため、Tooltip以外のUI要素（Menu、Preview、Result）はウィンドウ内に収まらない。

**採用方式: 動的拡大**

```
通常時 (400x80):
┌─────────────────────────────────────────┐
│  📝  │  🔍  │  💬  │  📋  │  ▼  │
└─────────────────────────────────────────┘

結果表示時 (400x300, 上方向に拡大):
┌─────────────────────────────────────────┐
│  Result Preview                         │
│  ─────────────────────────────────────  │
│  [結果がここに表示]                      │
│  [Copy] [Open in Orcs]                  │
├─────────────────────────────────────────┤
│  📝  │  🔍  │  💬  │  📋  │  ▲  │  ← トグルで閉じる
└─────────────────────────────────────────┘
```

**設計ポイント:**
- IconBarの位置は固定（下部）
- 結果エリアは上方向に拡大
- トグルボタンで結果エリアの開閉
- ウィンドウ位置は結果表示時も維持（下端基準で上に伸びる）

## Architecture

### コンポーネント構成

```
orcs-launcher/
├── src-tauri/
│   ├── src/
│   │   ├── main.rs              # エントリーポイント
│   │   ├── tray.rs              # System Tray管理
│   │   ├── global_shortcut.rs   # グローバルショートカット
│   │   ├── window.rs            # ウィンドウ管理（Always on Top等）
│   │   └── commands/
│   │       ├── mod.rs
│   │       ├── quick_actions.rs # QuickAction実行
│   │       └── result.rs        # 結果管理
│   └── Cargo.toml
├── src/
│   ├── App.tsx
│   ├── components/
│   │   ├── IconBar.tsx          # メインIconBar
│   │   ├── IconButton.tsx       # 各アイコンボタン
│   │   ├── DropZone.tsx         # D&D受け付け
│   │   ├── ResultPopover.tsx    # 結果表示
│   │   ├── HistoryDropdown.tsx  # 履歴表示
│   │   └── ConfigPanel.tsx      # 設定パネル
│   ├── hooks/
│   │   ├── useQuickActions.ts   # QuickAction状態管理
│   │   ├── useHistory.ts        # 履歴管理
│   │   └── useOrcsBackend.ts    # Orcsバックエンド連携
│   └── types/
│       └── index.ts
└── package.json
```

### Orcsバックエンドとの連携

既存のOrcsバックエンドをそのまま活用：

```
┌──────────────────┐     IPC     ┌──────────────────┐
│  Orcs Launcher   │ ←────────→ │   orcs-core      │
│  (Tauri Window)  │             │   (Rust Backend) │
└──────────────────┘             └──────────────────┘
         ↓                                ↓
   軽量UI表示                    SlashCommand実行
   結果ポップオーバー             Session管理
   履歴表示                      LLM呼び出し
```

#### 連携方式の選択肢

| 方式 | メリット | デメリット |
|------|----------|------------|
| **A. 同一バイナリ（別ウィンドウ）** | シンプル、リソース共有 | 本体起動必須 |
| **B. 別バイナリ（IPC通信）** | 独立起動可能 | 通信オーバーヘッド |
| **C. 共有ライブラリ** | コード再利用最大化 | ビルド複雑化 |

**採用**: **方式A（同一バイナリ・別ウィンドウ）**

#### 起動・動作方針

- **同一プロセス・別ウィンドウ**: orcs-desktop内にLauncherウィンドウを追加
- **Menu Bar常駐**: System Trayアイコンから呼び出し
- **ウィンドウActive化**: クリック/ショートカットでLauncherウィンドウを最前面＋フォーカス
- **結果の永続化**: Sessionに保存（既存のReq/Res保存の仕組みを活用）
- **Launcher位置の保存**: ユーザーが配置した位置を記憶

## Detailed Design

### 1. StartSessionSetting（コア設計）

SlashCommand実行時のSession起動設定をまとめて定義する。これがORCSバックエンドの能力を引き出す鍵。

```typescript
// types/start_session_setting.ts
export interface StartSessionSetting {
  /** 設定ID */
  id: string;
  /** 表示名 */
  name: string;
  /** アイコン */
  icon: string;

  // === Session設定 ===
  /** 使用するSessionPreset */
  sessionPreset?: string;
  /** 起動するAgent */
  agent?: string;
  /** 対象Workspace（未指定でcurrent） */
  workspaceId?: string;

  // === 入力設定 ===
  /** D&Dファイルの扱い */
  fileHandling: {
    /** 添付先 */
    attachTo: 'message' | 'workspace' | 'both';
    /** 自動解析（コード/ドキュメント判定等） */
    autoAnalyze: boolean;
  };
  /** クリップボード自動添付 */
  autoAttachClipboard: boolean;

  // === 実行設定 ===
  /** 実行するSlashCommand */
  slashCommand: string;
  /** デフォルト引数 */
  defaultArgs?: string;
  /** 実行モード */
  executionMode: 'immediate' | 'confirm' | 'edit_prompt';

  // === 出力設定 ===
  /** 結果の表示方法 */
  resultDisplay: 'popover' | 'notification' | 'open_session';
  /** 自動コピー */
  autoCopyResult: boolean;
}
```

#### 設定例

```typescript
const codeReviewSetting: StartSessionSetting = {
  id: 'code-review',
  name: 'Code Review',
  icon: '🔍',
  sessionPreset: 'code-review-session',
  agent: 'code-reviewer',
  fileHandling: {
    attachTo: 'message',
    autoAnalyze: true,
  },
  autoAttachClipboard: false,
  slashCommand: '/review',
  executionMode: 'immediate',
  resultDisplay: 'popover',
  autoCopyResult: false,
};

const translateDocSetting: StartSessionSetting = {
  id: 'translate-doc',
  name: 'Translate to EN',
  icon: '🌐',
  sessionPreset: 'translation-session',
  agent: 'translator',
  workspaceId: 'docs-workspace',
  fileHandling: {
    attachTo: 'workspace',
    autoAnalyze: false,
  },
  autoAttachClipboard: true,
  slashCommand: '/translate',
  defaultArgs: '--target=en',
  executionMode: 'immediate',
  resultDisplay: 'popover',
  autoCopyResult: true,
};
```

#### 既存Session設定との統合

StartSessionSettingは、現在ChatPanel/StatusBarに散在する設定を「起動時プリセット」として束ねる。

```typescript
export interface StartSessionSetting {
  // ... 前述のフィールド ...

  // === Session Behavior（StatusBar設定の統合）===
  sessionBehavior?: {
    /** Context Mode: rich/clean */
    contextMode?: 'rich' | 'clean';
    /** Talk Style: Brainstorm/Casual/Debate等 */
    talkStyle?: TalkStyleType;
    /** Execution Strategy: broadcast/sequential/mentioned */
    executionStrategy?: ExecutionStrategyType;
    /** Conversation Mode: detailed/normal/concise/brief/discussion */
    conversationMode?: ConversationModeType;
    /** Dialogue Preset ID */
    dialoguePresetId?: string;
  };

  // === Agent Config ===
  agentConfig?: {
    /** AI Backend */
    backend?: PersonaBackend;
    /** Model名 */
    modelName?: string;
    /** Session Scope: full/recent */
    sessionScope?: 'full' | 'recent';
    /** Gemini固有オプション */
    geminiOptions?: {
      thinking_level?: 'LOW' | 'MEDIUM' | 'HIGH';
      google_search?: boolean;
    };
  };

  // === AutoChat Config ===
  autoChatConfig?: {
    /** 最大自動対話ラウンド数 */
    max_iterations?: number;
    /** 停止条件 */
    stop_condition?: 'iteration_count' | 'user_interrupt';
    /** Web検索有効化 */
    web_search_enabled?: boolean;
  };

  // === Persona Control ===
  /** 参加させるPersona ID一覧 */
  activePersonaIds?: string[];
  /** 初期MUTE状態 */
  initialMuted?: boolean;
}
```

**既存UIとの対応表**:

| 既存UI | 場所 | StartSessionSetting |
|--------|------|----------------------|
| MUTE トグル | ChatPanel | `initialMuted` |
| AutoChat設定 | Modal | `autoChatConfig` |
| AgentConfigSelector | FloatingToolbar | `agentConfig` |
| Context Mode | StatusBar Menu | `sessionBehavior.contextMode` |
| Talk Style | StatusBar Menu | `sessionBehavior.talkStyle` |
| Execution Strategy | StatusBar Menu | `sessionBehavior.executionStrategy` |
| Conversation Mode | StatusBar Menu | `sessionBehavior.conversationMode` |
| Dialogue Preset | StatusBar Menu | `sessionBehavior.dialoguePresetId` |
| Persona選択 | StatusBar Menu | `activePersonaIds` |

#### 汎用Launcherとの違い

| 汎用Launcher | Orcs Launcher + StartSessionSetting |
|--------------|--------------------------------------|
| Snippet実行 | **Session起動 + Agent指定** |
| テキスト置換 | **Workspace連携 + ファイル添付** |
| 単発コマンド | **SessionPresetによる文脈継続** |
| 手動設定必須 | **ORCSの既存設定をそのまま活用** |
| 設定項目なし | **20+の設定を1プリセットに統合** |

### 2. SupportAgent Direct Execution（SlashCommand拡張）

現状のSlashCommandはMultiAgent Session前提だが、単純なタスクには重すぎる。
SupportAgentを直接呼び出すSlashCommandカテゴリを追加する。

#### 背景：現状の課題

```
現状: SlashCommand → Session起動 → Persona選択 → Agent実行 → 結果
提案: SlashCommand → SupportAgent直接実行 → 結果
```

MultiAgent不要なタスク（サマリ、翻訳、フォーマット変換等）に最適。

#### SupportAgentConfig（既存の設定を活用）

```typescript
// types/support_agent_config.ts
export interface SupportAgentConfig {
  /** AI Backend */
  backend: 'gemini_api' | 'claude_api' | 'open_ai_api';
  /** Model名 */
  modelName?: string;
  /** Gemini Thinking Level */
  geminiThinkingLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  /** Google Search有効化 */
  geminiGoogleSearch?: boolean;

  // === 出力設定 ===
  /** Workspaceにも保存するか（Sessionは常に作成） */
  saveToWorkspace?: boolean;
  /** Workspace出力時のファイル名テンプレート */
  outputFilename?: string;  // e.g., "{{ command }}_{{ timestamp }}.md"
  /** 出力先Workspace ID（未指定でcurrent） */
  outputWorkspaceId?: string;
}
```

**出力の仕組み**:

- **Session**: 常に作成（既存のReq/Res保存の仕組みを活用）
- **Preview**: Popoverで即座に結果確認（必須機能）
- **発話単位アクション**: ClipboardCopy / Workspace保存をPopoverから実行可能

#### SlashCommand拡張：executionMode

```typescript
// types/slash_command.ts（拡張）
export interface SlashCommand {
  name: string;
  description: string;
  template: string;

  // === 新規追加 ===
  /** 実行モード */
  executionMode: 'session' | 'support_agent';

  /** SupportAgent設定（executionMode: 'support_agent'時のみ） */
  supportAgentConfig?: SupportAgentConfig;

  /** 既存SupportAgent機能を使う場合 */
  supportAgentType?: 'summary' | 'action_plan' | 'expertise' | 'concept_issue' | 'custom';
}
```

#### 使用例

```typescript
// /summarize コマンド - Session不要、直接SupportAgentで実行
const summarizeCommand: SlashCommand = {
  name: 'summarize',
  description: 'Summarize the current session',
  template: '{{ session_content }}',
  executionMode: 'support_agent',
  supportAgentType: 'summary',
  supportAgentConfig: {
    backend: 'gemini_api',
    modelName: 'gemini-2.0-flash',
    geminiThinkingLevel: 'LOW',
  },
};

// /translate コマンド - カスタムSupportAgent実行
const translateCommand: SlashCommand = {
  name: 'translate',
  description: 'Translate text to specified language',
  template: 'Translate the following to {{ target_lang }}:\n\n{{ content }}',
  executionMode: 'support_agent',
  supportAgentType: 'custom',
  supportAgentConfig: {
    backend: 'claude_api',
    modelName: 'claude-sonnet-4-20250514',
  },
};

// /review コマンド - 従来通りMultiAgent Session
const reviewCommand: SlashCommand = {
  name: 'review',
  description: 'Code review with multiple agents',
  template: 'Review this code:\n\n{{ file_content }}',
  executionMode: 'session',  // 従来のSession起動
};
```

#### Launcherとの統合

```typescript
// StartSessionSettingの拡張
export interface StartSessionSetting {
  // ... 既存フィールド ...

  // === SupportAgent Direct Mode ===
  /** 実行モード（session or support_agent） */
  executionMode: 'session' | 'support_agent';

  /** SupportAgent設定（executionMode: 'support_agent'時） */
  supportAgentConfig?: SupportAgentConfig;
}
```

これにより、Launcherから：
- **Session Mode**: 従来通りMultiAgent Session起動
- **SupportAgent Mode**: 軽量・高速なSupportAgent直接実行

を選択できる。

### 3. LauncherSlot / LauncherConfig

LauncherSlotは**SlashCommand + StartSessionSetting**の参照 + Launcher固有設定。

```typescript
interface LauncherSlot {
  slotId: string;

  /** SlashCommand参照 */
  slashCommandName: string;

  /** 起動設定（Optionalで上書き） */
  startSessionSettingId?: string;

  /** UI設定（未指定→SlashCommandから引き継ぎ） */
  icon?: string;
  description?: string;
  color?: string;

  // === Launcher固有設定 ===
  /** ファイルD&D時の扱い */
  fileHandling?: {
    attachTo: 'message' | 'workspace' | 'both';
    autoAnalyze: boolean;
  };
  /** 結果の表示方法 */
  resultDisplay?: 'popover' | 'notification' | 'open_session';
  /** 結果を自動コピー */
  autoCopyResult?: boolean;
}

interface LauncherConfig {
  slots: LauncherSlot[];
  maxVisibleSlots: number;
  displayMode: 'floating' | 'menu_bar' | 'both';
  globalShortcut?: string;
  autoHideSeconds: number;
}
```

#### 保存場所

| データ | パス |
|--------|------|
| SlashCommand | 既存のまま（Workspace単位） |
| StartSessionSetting | 既存のまま（Workspace単位） |
| LauncherConfig | `~/Library/Preferences/com.orcs-app/launcher_config.json`（グローバル） |

### 4. Drop Zone & File Handling

```typescript
interface DropResult {
  files: FileInfo[];
  targetSlot: LauncherSlot;
}

interface FileInfo {
  path: string;
  name: string;
  mimeType: string;
  size: number;
}

// ファイルドロップ時の処理フロー
async function handleFileDrop(result: DropResult): Promise<void> {
  const { files, targetSlot } = result;

  // 1. SlashCommandの引数としてファイルを設定
  const args = files.map(f => f.path).join(' ');

  // 2. コマンド実行
  const execution = await executeSlashCommand(targetSlot.commandName, args);

  // 3. 結果をポップオーバーで表示
  showResultPopover(execution.result);

  // 4. 履歴に追加
  addToHistory(execution);
}
```

### 5. Result Popover

```typescript
interface ExecutionResult {
  id: string;
  timestamp: Date;
  slotId: string;
  commandName: string;
  input: {
    files?: FileInfo[];
    text?: string;
  };
  output: {
    text: string;
    tokens?: number;
    duration?: number;
  };
  status: 'success' | 'error' | 'cancelled';
}
```

### 6. History Management

akatsukiのuseAIUndoを参考に：

```typescript
interface HistoryEntry {
  id: string;
  timestamp: Date;
  action: 'execute' | 'undo' | 'redo';
  execution: ExecutionResult;
}

function useHistory(maxEntries: number = 50) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [cursor, setCursor] = useState<number>(-1);

  return {
    history,
    canUndo: cursor > 0,
    canRedo: cursor < history.length - 1,
    undo: () => { /* ... */ },
    redo: () => { /* ... */ },
    addEntry: (entry: HistoryEntry) => { /* ... */ },
  };
}
```

### 7. Tauri Configuration

```rust
// tauri.conf.json 相当の設定
{
  "windows": [
    {
      "label": "launcher",
      "title": "Orcs Launcher",
      "width": 400,
      "height": 60,
      "resizable": false,
      "decorations": false,
      "transparent": true,
      "alwaysOnTop": true,
      "visible": false,  // 初期非表示
      "skipTaskbar": true
    }
  ],
  "systemTray": {
    "iconPath": "icons/tray.png",
    "iconAsTemplate": true
  },
  "plugins": {
    "global-shortcut": {}
  }
}
```

**位置保存**: Launcherウィンドウの位置をローカルストレージに保存し、次回起動時に復元する。

### 8. Global Shortcut Implementation

```rust
// src-tauri/src/global_shortcut.rs
use tauri_plugin_global_shortcut::{GlobalShortcut, Shortcut};

pub fn setup_shortcuts(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let shortcut = Shortcut::new(Some(Modifiers::SUPER | Modifiers::SHIFT), Code::KeyO);

    app.global_shortcut().register(shortcut, |app, _| {
        if let Some(window) = app.get_webview_window("launcher") {
            if window.is_visible().unwrap_or(false) {
                let _ = window.hide();
            } else {
                let _ = window.show();
                let _ = window.set_focus();
            }
        }
    })?;

    Ok(())
}
```

## Implementation Phases

### Phase 1: Foundation
- [ ] Launcher用のTauriウィンドウ設定
- [ ] System Tray実装
- [ ] グローバルショートカット実装
- [ ] 基本IconBar UI

### Phase 2: Core Features
- [ ] QuickAction実行（既存連携）
- [ ] ファイルDrag & Drop
- [ ] 結果ポップオーバー
- [ ] 基本的なエラーハンドリング

### Phase 3: Enhanced UX
- [ ] 履歴表示・管理
- [ ] 設定パネル
- [ ] 本体Session連携（Reveal機能）
- [ ] 自動非表示

### Phase 4: Polish
- [ ] アニメーション
- [ ] テーマ対応
- [ ] パフォーマンス最適化
- [ ] ドキュメント整備

## Reference: akatsuki ai-agent-ui

> GitHub: https://github.com/ynishi/akatsuki/tree/main/packages/ai-agent-ui

### 参考にする設計要素

| 要素 | akatsuki | Orcs Launcher への適用 |
|------|----------|------------------------|
| **ヘッドレスアーキテクチャ** | ロジック/UI分離 | hooks/でロジック分離 |
| **AIAction** | generate/refine/chat | SlashCommand type連携 |
| **AIIconSet** | 💫🖌️←🗒️🏷️💬 | SlashCommandアイコン |
| **useAIUndo** | 履歴管理 | useHistory |
| **TokenUsage** | トークン追跡 | 結果に含める |
| **AIRegister context** | scope/type/maxLength | LauncherSlot設定 |

### akatsukiの型定義（参考）

```typescript
// akatsukiより抜粋・参考
type AIAction = 'generate' | 'refine' | 'chat';
type AIButtonId = 'generate' | 'refine' | 'undo' | 'direction' | 'model' | 'command' | 'history' | 'token' | 'close';
type AIIconSetPosition = 'top' | 'bottom' | 'left' | 'right';
type AIModelType = 'fast' | 'think' | 'vision';

interface AIHistoryEntry {
  id: string;
  timestamp: Date;
  action: AIAction;
  value: string;
  context: AIAgentContext;
}
```

## Success Metrics

- Launcherからの実行完了までの時間 < 2秒
- ファイルD&D → 結果表示までの体感レイテンシ
- 本体Orcsを開かずに完結するタスクの割合

---

## 9. Launcher Settings（設定画面詳細設計）

### 9.1 導線（アクセス方法）

設定画面へのアクセス導線は3つ：

```
導線1: IconBar → 設定アイコン
┌─────────────────────────────────────────┐
│  ⚙️  │  📝  │  🔍  │  💬  │  📋  │  ⚡  │  ← ⚡ = 設定ボタン
└─────────────────────────────────────────┘
                                    ↓ クリック
                           ┌──────────────┐
                           │ Settings画面 │
                           └──────────────┘

導線2: TrayIconメニュー → "Preferences..."
┌─────────────────────┐
│ ✓ Show Launcher     │
│ ─────────────────── │
│   Preferences...    │  ← クリック → Settings画面
│ ─────────────────── │
│   Quit ORCS         │
└─────────────────────┘

導線3: スロット長押し → スロット編集
┌─────────────────────────────────────────┐
│       │  📝  │       │       │       │
│       │ 長押 │       │       │       │
│       │ 500ms│       │       │       │
└───────┴──────┴───────────────────────────┘
              ↓
        ┌─────────────────┐
        │ Edit Slot Modal │
        └─────────────────┘
```

### 9.2 画面モード

設定画面は**2つのモード**を持つ：

| モード | 表示形式 | 用途 |
|--------|----------|------|
| **Inline Settings** | Launcher内で展開 | 軽量な設定変更（スロット並び替え等） |
| **Full Settings** | 別ウィンドウ | 詳細設定（スロット詳細編集、グローバル設定） |

```
Inline Settings (Launcher内展開):
┌─────────────────────────────────────────┐
│  Settings                        [×]   │
├─────────────────────────────────────────┤
│  Slots (drag to reorder)               │
│  ┌─────┬─────┬─────┬─────┬─────┬─────┐ │
│  │ 📝  │ 🔍  │ 🌐  │ 💬  │ 📋  │ [+] │ │
│  └─────┴─────┴─────┴─────┴─────┴─────┘ │
│                                         │
│  [Open Full Settings]                   │
├─────────────────────────────────────────┤
│  ⚙️  │  📝  │  🔍  │  💬  │  📋  │  ⚡  │
└─────────────────────────────────────────┘

Full Settings (別ウィンドウ, 600x500):
┌─────────────────────────────────────────────────────────────┐
│  Launcher Settings                                    [×]  │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────────────────────────────┐  │
│  │ [General]   │  │  General Settings                   │  │
│  │  Slots      │  │  ───────────────────────────────────│  │
│  │  Shortcuts  │  │  Display Mode: [Floating ▾]         │  │
│  │  About      │  │  Auto-hide: [Disabled ▾]            │  │
│  └─────────────┘  │  Max Visible Slots: [5 ▾]           │  │
│                   │                                     │  │
│                   │  ☐ Start at login                   │  │
│                   │  ☑ Show in menu bar                 │  │
│                   └─────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 9.3 設定画面構成

#### タブ構成

| タブ | 内容 |
|------|------|
| **General** | 表示モード、自動非表示、起動設定 |
| **Slots** | スロット一覧、追加/編集/削除/並び替え |
| **Shortcuts** | グローバルショートカット設定 |
| **About** | バージョン情報、ライセンス |

#### General タブ

```typescript
interface GeneralSettings {
  // Display
  displayMode: 'floating' | 'menu_bar' | 'both';
  autoHideSeconds: number;  // 0 = disabled
  maxVisibleSlots: number;  // 1-10

  // Behavior
  startAtLogin: boolean;
  showInMenuBar: boolean;
  showDockIcon: boolean;

  // Position (read-only, auto-saved)
  lastPosition?: { x: number; y: number };
}
```

**UI:**

```
┌─────────────────────────────────────────┐
│  Display                                │
│  ───────────────────────────────────────│
│  Display Mode:     [Floating     ▾]     │
│                    ├─ Floating          │
│                    ├─ Menu Bar          │
│                    └─ Both              │
│                                         │
│  Auto-hide:        [Disabled     ▾]     │
│                    ├─ Disabled          │
│                    ├─ 3 seconds         │
│                    ├─ 5 seconds         │
│                    └─ 10 seconds        │
│                                         │
│  Visible Slots:    [5          ▾]       │
│                                         │
│  ───────────────────────────────────────│
│  Behavior                               │
│  ───────────────────────────────────────│
│  ☐ Start ORCS at login                  │
│  ☑ Show icon in menu bar                │
│  ☐ Show icon in Dock                    │
└─────────────────────────────────────────┘
```

#### Slots タブ

```
┌─────────────────────────────────────────────────────────────┐
│  Slots                                          [+ Add]    │
│  ───────────────────────────────────────────────────────────│
│                                                             │
│  ┌─ Slot 1 ─────────────────────────────────────────────┐  │
│  │ ≡  📝  Code Review                              [⋯]  │  │
│  │     /review • Session Mode                           │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─ Slot 2 ─────────────────────────────────────────────┐  │
│  │ ≡  🔍  Summarize                                [⋯]  │  │
│  │     /summarize • SupportAgent Mode                   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─ Slot 3 ─────────────────────────────────────────────┐  │
│  │ ≡  🌐  Translate                                [⋯]  │  │
│  │     /translate • SupportAgent Mode                   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ≡ = Drag handle                                           │
│  [⋯] = Context menu (Edit / Delete / Duplicate)           │
└─────────────────────────────────────────────────────────────┘
```

#### Slot編集モーダル

```
┌─────────────────────────────────────────────────────────────┐
│  Edit Slot                                           [×]   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─ Basic ──────────────────────────────────────────────┐  │
│  │  SlashCommand:    [/review           ▾]              │  │
│  │                   ├─ /review                         │  │
│  │                   ├─ /summarize                      │  │
│  │                   ├─ /translate                      │  │
│  │                   └─ + Create new command...         │  │
│  │                                                      │  │
│  │  Icon:            [📝] [Change...]                   │  │
│  │  Label:           [Code Review        ]              │  │
│  │  Color:           [● Default ▾]                      │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─ Execution ──────────────────────────────────────────┐  │
│  │  Start Setting:   [(Default)          ▾]             │  │
│  │                   ├─ (Default)                       │  │
│  │                   ├─ Quick Summary                   │  │
│  │                   ├─ Deep Analysis                   │  │
│  │                   └─ + Create new setting...         │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─ File Handling ──────────────────────────────────────┐  │
│  │  When files dropped:                                 │  │
│  │  ○ Attach to message                                 │  │
│  │  ○ Add to workspace                                  │  │
│  │  ○ Both                                              │  │
│  │                                                      │  │
│  │  ☑ Auto-analyze file type                           │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─ Result ─────────────────────────────────────────────┐  │
│  │  Display result in:                                  │  │
│  │  ○ Popover (in Launcher)                             │  │
│  │  ○ System notification                               │  │
│  │  ○ Open in ORCS main window                          │  │
│  │                                                      │  │
│  │  ☑ Auto-copy result to clipboard                    │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│                              [Cancel]  [Save]              │
└─────────────────────────────────────────────────────────────┘
```

#### Shortcuts タブ

```
┌─────────────────────────────────────────────────────────────┐
│  Keyboard Shortcuts                                         │
│  ───────────────────────────────────────────────────────────│
│                                                             │
│  Toggle Launcher:     [⌘ ⇧ O      ] [Record]               │
│                                                             │
│  ───────────────────────────────────────────────────────────│
│  Slot Shortcuts (1-9):                                      │
│  ───────────────────────────────────────────────────────────│
│                                                             │
│  Slot 1 (/review):    [⌘ ⇧ 1      ] [Record]               │
│  Slot 2 (/summarize): [⌘ ⇧ 2      ] [Record]               │
│  Slot 3 (/translate): [⌘ ⇧ 3      ] [Record]               │
│  ...                                                        │
│                                                             │
│  ───────────────────────────────────────────────────────────│
│  [Restore Defaults]                                         │
└─────────────────────────────────────────────────────────────┘
```

### 9.4 コンポーネント構成

```
src/components/launcher/
├── LauncherApp.tsx              # メインLauncher UI
├── settings/
│   ├── LauncherSettings.tsx     # Full Settings画面（別ウィンドウ）
│   ├── InlineSettings.tsx       # Inline Settings（Launcher内展開）
│   ├── GeneralTab.tsx           # General設定タブ
│   ├── SlotsTab.tsx             # Slots設定タブ
│   ├── SlotCard.tsx             # スロットカード（並び替え対応）
│   ├── SlotEditModal.tsx        # スロット編集モーダル
│   ├── ShortcutsTab.tsx         # Shortcuts設定タブ
│   ├── ShortcutRecorder.tsx     # ショートカット記録UI
│   └── AboutTab.tsx             # About タブ
├── IconBar.tsx                  # IconBar（設定ボタン追加）
└── ResultPopover.tsx            # 結果表示
```

### 9.5 状態管理

```typescript
// hooks/useLauncherConfig.ts
export function useLauncherConfig() {
  const [config, setConfig] = useState<LauncherConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    invoke<LauncherConfig>('get_launcher_config').then(setConfig);
  }, []);

  const updateConfig = async (updates: Partial<LauncherConfig>) => {
    const newConfig = { ...config!, ...updates };
    await invoke('save_launcher_config', { config: newConfig });
    setConfig(newConfig);
  };

  const updateSlot = async (slot: LauncherSlot) => {
    await invoke('update_launcher_slot', { slot });
    // Refresh config
  };

  return { config, isLoading, updateConfig, updateSlot };
}
```

### 9.6 設定画面ウィンドウ設定

```json
// tauri.conf.json
{
  "windows": [
    {
      "label": "launcher-settings",
      "title": "Launcher Settings",
      "url": "/launcher-settings",
      "width": 600,
      "height": 500,
      "resizable": true,
      "minWidth": 500,
      "minHeight": 400,
      "visible": false,
      "center": true
    }
  ]
}
```

### 9.7 導線フロー図

```
                    ┌─────────────────────┐
                    │    LauncherApp      │
                    └─────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
   ┌─────────┐         ┌───────────┐         ┌───────────┐
   │Settings │         │  Slot     │         │ TrayIcon  │
   │ Button  │         │ 長押し    │         │  Menu     │
   └────┬────┘         └─────┬─────┘         └─────┬─────┘
        │                    │                     │
        ▼                    ▼                     │
   ┌──────────────┐    ┌───────────────┐          │
   │InlineSettings│    │SlotEditModal  │          │
   │ (展開)       │    │               │          │
   └──────┬───────┘    └───────────────┘          │
          │                                        │
          │ [Open Full Settings]                   │
          │                                        │
          ▼                                        ▼
   ┌──────────────────────────────────────────────────┐
   │              LauncherSettings                    │
   │         (別ウィンドウ, 600x500)                  │
   │                                                  │
   │  ┌──────────┬─────────────────────────────────┐ │
   │  │ General  │                                 │ │
   │  │ Slots    │    設定内容エリア               │ │
   │  │ Shortcuts│                                 │ │
   │  │ About    │                                 │ │
   │  └──────────┴─────────────────────────────────┘ │
   └──────────────────────────────────────────────────┘
```

### 9.8 実装フェーズへの追加

Phase 3に以下のタスクを追加：

```
### Phase 3: Enhanced UX (更新)
- [ ] 履歴表示・管理
- [ ] 設定パネル
  - [ ] IconBarに設定ボタン追加
  - [ ] InlineSettings実装
  - [ ] LauncherSettings（Full）実装
  - [ ] SlotEditModal実装
  - [ ] ShortcutRecorder実装
- [ ] TrayIconメニューに"Preferences..."追加
- [ ] スロット長押し編集対応
- [ ] 本体Session連携（Reveal機能）
- [ ] 自動非表示
```

---

## Appendix

### A. 類似プロダクト比較

| プロダクト | カテゴリ | 特徴 |
|-----------|----------|------|
| Raycast | Launcher | 豊富な拡張機能、AI統合 |
| Alfred | Launcher | ワークフロー、スニペット |
| Spotlight | OS Built-in | 検索特化 |
| Cursor | Embedded AI | エディタ統合 |
| ChatGPT Desktop | Chat UI | 会話ベース |
| **Orcs Launcher** | Task-Direct AI | ファイル→処理→結果 |

### B. Tauri Plugins Required

- `tauri-plugin-global-shortcut` - グローバルショートカット
- `tauri-plugin-shell` - シェルコマンド実行（既存）
- ファイルドロップはTauri標準機能

---

*Created: 2026-01-08*
*Status: Draft*
*Author: AI-assisted design*
