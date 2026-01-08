#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod app;
mod commands;
mod plugins;
mod slash_commands;

use chrono::Local;
use orcs_core::session::{AppMode, PLACEHOLDER_WORKSPACE_ID};
use orcs_execution::tracing_layer::OrchestratorEvent;
use orcs_infrastructure::paths::{OrcsPaths, ServiceType};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::menu::{MenuBuilder, MenuItemBuilder};
use tauri::tray::TrayIconBuilder;
use tauri::{Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut};
use tracing_subscriber::{filter::LevelFilter, prelude::*};

const LAUNCHER_WINDOW_LABEL: &str = "launcher";

fn toggle_launcher_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window(LAUNCHER_WINDOW_LABEL) {
        // Window exists - toggle visibility
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
        }
    } else {
        // Create launcher window
        match WebviewWindowBuilder::new(
            app,
            LAUNCHER_WINDOW_LABEL,
            WebviewUrl::App("/launcher".into()),
        )
        .title("ORCS Launcher")
        .inner_size(400.0, 100.0)  // Slightly larger to account for title bar
        .resizable(true)
        .decorations(true)  // Keep true to allow setSize (Traffic Lights hidden via plugin)
        .always_on_top(true)
        .skip_taskbar(true)
        .center()
        .build()
        {
            Ok(window) => {
                let _ = window.set_focus();
                tracing::info!("[Launcher] Created launcher window");
            }
            Err(e) => {
                tracing::error!("[Launcher] Failed to create launcher window: {}", e);
            }
        }
    }
}

fn main() {
    let path_type = OrcsPaths::new(None)
        .get_path(ServiceType::Logs)
        .expect("Failed to get logs directory");
    let log_dir = path_type.into_path_buf();

    std::fs::create_dir_all(&log_dir).expect("Failed to create logs directory");

    let today = Local::now().format("%Y-%m-%d").to_string();
    let log_file_name = format!("orcs-desktop-{}.log", today);
    let log_file_path = log_dir.join(&log_file_name);

    let log_file = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&log_file_path)
        .expect("Failed to open log file");

    let (non_blocking, _guard) = tracing_appender::non_blocking(log_file);
    let (event_tx, mut event_rx) = tokio::sync::mpsc::unbounded_channel::<OrchestratorEvent>();

    let subscriber = tracing_subscriber::registry()
        .with(
            tracing_subscriber::fmt::layer()
                .with_writer(non_blocking)
                .with_ansi(false)
                .with_target(true)
                .with_thread_ids(true)
                .with_line_number(true)
                .with_filter(LevelFilter::TRACE),
        )
        .with(
            orcs_execution::tracing_layer::OrchestratorEventLayer::new(event_tx.clone())
                .with_filter(
                    tracing_subscriber::filter::EnvFilter::new("off")
                        .add_directive("llm_toolkit=debug".parse().unwrap())
                        .add_directive("orcs_execution=debug".parse().unwrap()),
                ),
        );

    tracing::subscriber::set_global_default(subscriber).expect("Failed to set subscriber");

    tracing::info!("ORCS Desktop starting...");

    tauri::async_runtime::block_on(async move {
        let bootstrap = app::bootstrap(event_tx.clone()).await;
        let session_usecase_for_setup = bootstrap.app_state.session_usecase.clone();
        let app_state_service_for_setup = bootstrap.app_state.app_state_service.clone();

        // Flag to track if state has been saved during shutdown
        let state_saved = Arc::new(AtomicBool::new(false));
        let state_saved_for_event = state_saved.clone();

        tauri::Builder::default()
            .plugin(tauri_plugin_opener::init())
            .plugin(tauri_plugin_dialog::init())
            .plugin(tauri_plugin_fs::init())
            .plugin(tauri_plugin_clipboard_manager::init())
            .manage(bootstrap.app_state)
            .invoke_handler(commands::handlers())
            .setup(move |app| {
                // Initialize updater plugin in setup phase (desktop only)
                #[cfg(desktop)]
                app.handle()
                    .plugin(tauri_plugin_updater::Builder::new().build())?;

                // Setup System Tray with Menu
                let app_handle_for_menu = app.handle().clone();

                // Create menu items
                let open_launcher = MenuItemBuilder::with_id("open_launcher", "Open Launcher")
                    .build(app)?;
                let quit = MenuItemBuilder::with_id("quit", "Quit").build(app)?;

                // Create menu
                let menu = MenuBuilder::new(app)
                    .item(&open_launcher)
                    .separator()
                    .item(&quit)
                    .build()?;

                // Build tray with menu only (no click-to-toggle, macOS uses menu)
                let _tray = TrayIconBuilder::new()
                    .icon(app.default_window_icon().unwrap().clone())
                    .tooltip("ORCS Desktop")
                    .menu(&menu)
                    .on_menu_event(move |app, event| match event.id().as_ref() {
                        "open_launcher" => {
                            toggle_launcher_window(&app_handle_for_menu);
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    })
                    .build(app)?;

                // Setup Global Shortcut (Cmd+Shift+O)
                let app_handle_for_shortcut = app.handle().clone();
                let shortcut = Shortcut::new(Some(Modifiers::SUPER | Modifiers::SHIFT), Code::KeyO);
                app.handle().plugin(
                    tauri_plugin_global_shortcut::Builder::new()
                        .with_handler(move |_app, _shortcut, event| {
                            if event.state() == tauri_plugin_global_shortcut::ShortcutState::Pressed
                            {
                                toggle_launcher_window(&app_handle_for_shortcut);
                            }
                        })
                        .build(),
                )?;
                app.global_shortcut().register(shortcut)?;

                let handle_for_events = app.handle().clone();
                tauri::async_runtime::spawn(async move {
                    println!("[EventListener] Starting orchestrator event listener");
                    while let Some(event) = event_rx.recv().await {
                        println!(
                            "[EventListener] Received event - target: {}, level: {}, message: {}",
                            event.target, event.level, event.message
                        );
                        if let Err(e) = handle_for_events.emit("task-event", &event) {
                            eprintln!("[EventListener] Failed to emit task event: {}", e);
                        }
                    }
                    println!("[EventListener] Orchestrator event listener stopped");
                });

                let handle = app.handle().clone();
                let session_usecase_for_setup = session_usecase_for_setup.clone();
                let app_state_service_clone = app_state_service_for_setup.clone();
                tauri::async_runtime::spawn(async move {
                    tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;

                    // Emit app-state:snapshot for initial sync
                    use orcs_core::state::repository::StateRepository;
                    match app_state_service_clone.get_state().await {
                        Ok(app_state) => {
                            tracing::info!("[Startup] Emitting app-state:snapshot");
                            if let Err(e) = handle.emit("app-state:snapshot", &app_state) {
                                tracing::error!(
                                    "[Startup] Failed to emit app-state:snapshot: {}",
                                    e
                                );
                            }
                        }
                        Err(e) => {
                            tracing::error!("[Startup] Failed to get app state: {}", e);
                        }
                    }

                    if let Some(session_mgr) = session_usecase_for_setup.active_session().await {
                        let app_mode_locked = AppMode::Idle;
                        // Get workspace_id from session
                        let workspace_id = PLACEHOLDER_WORKSPACE_ID.to_string();
                        let session = session_mgr.to_session(app_mode_locked, workspace_id).await;
                        if session.workspace_id != PLACEHOLDER_WORKSPACE_ID {
                            let workspace_id = &session.workspace_id;
                            tracing::info!(
                                "[Startup] Emitting workspace-switched event for: {}",
                                workspace_id
                            );
                            let _ = handle.emit("workspace-switched", workspace_id);
                        }
                    }
                });

                Ok(())
            })
            .on_window_event(move |window, event| {
                if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                    // Check if state has already been saved
                    if state_saved_for_event.load(Ordering::Relaxed) {
                        // State already saved, allow close
                        tracing::info!("[Shutdown] State already saved, allowing close");
                        return;
                    }

                    tracing::info!("[Shutdown] Window close requested, saving app state...");
                    let app_state_service = window.state::<app::AppState>();
                    let service = app_state_service.app_state_service.clone();

                    // Prevent immediate close to save state first
                    api.prevent_close();

                    let window_handle = window.clone();
                    let state_saved_clone = state_saved_for_event.clone();

                    // Save state in background thread
                    std::thread::spawn(move || {
                        tauri::async_runtime::block_on(async move {
                            use orcs_core::state::repository::StateRepository;
                            match service.get_state().await {
                                Ok(state) => {
                                    if let Err(e) = service.save_state(state).await {
                                        tracing::error!(
                                            "[Shutdown] Failed to save app state: {}",
                                            e
                                        );
                                    } else {
                                        tracing::info!("[Shutdown] App state saved successfully");
                                    }
                                }
                                Err(e) => {
                                    tracing::error!("[Shutdown] Failed to get app state: {}", e);
                                }
                            }

                            // Mark state as saved
                            state_saved_clone.store(true, Ordering::Relaxed);

                            // Destroy the window since close() doesn't work after prevent_close()
                            if let Err(e) = window_handle.destroy() {
                                tracing::error!("[Shutdown] Failed to destroy window: {}", e);
                            }
                        });
                    });
                }
            })
            .build(tauri::generate_context!())
            .expect("error while building tauri application")
            .run(|app_handle, event| {
                // Handle Dock icon click on macOS
                if let tauri::RunEvent::Reopen { .. } = event {
                    // Show and focus the main window when Dock icon is clicked
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.show();
                        let _ = window.set_focus();
                        tracing::info!("[Dock] Main window activated via Dock click");
                    }
                }
            });
    });
}
