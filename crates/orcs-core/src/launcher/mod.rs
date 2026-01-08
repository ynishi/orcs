//! Launcher domain module.
//!
//! This module contains domain models for the floating Launcher UI,
//! which provides quick access to SlashCommands and StartSessionSettings.
//!
//! # Module Structure
//!
//! - `model`: Core domain models (`LauncherSlot`, `LauncherConfig`)
//!
//! # Usage
//!
//! ```ignore
//! use orcs_core::launcher::{LauncherSlot, LauncherConfig, ResultDisplay};
//! ```

mod model;

// Re-export public API
pub use model::{
    FileAttachTarget, FileHandling, LauncherConfig, LauncherDisplayMode, LauncherSlot,
    ResultDisplay,
};
