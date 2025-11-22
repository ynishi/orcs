//! Unified Entity Traits
//!
//! Provides Searchable and Taggable traits for unified entity handling.

use serde::{Deserialize, Serialize};

/// Color categories for visual indicators (Index Seals)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ColorCategory {
    /// 🔴 Errors, issues requiring attention
    #[serde(rename = "red")]
    Error,
    /// 🔵 Summaries, documentation, knowledge
    #[serde(rename = "blue")]
    Summary,
    /// 🟢 Completed artifacts, successful outcomes
    #[serde(rename = "green")]
    Completed,
    /// 🟡 Work in progress, drafts
    #[serde(rename = "yellow")]
    WIP,
    /// 🟣 System notifications, Butler reports
    #[serde(rename = "purple")]
    System,
}

/// Search metadata for entity indexing
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchMetadata {
    pub title: String,
    pub description: Option<String>,
    pub keywords: Vec<String>,
    pub category: String,
}

/// Searchable trait - entities that can be searched
pub trait Searchable {
    fn get_search_content(&self) -> String;
    fn get_search_metadata(&self) -> SearchMetadata;
}

/// Taggable trait - entities that can be tagged and categorized
pub trait Taggable {
    fn get_tags(&self) -> Vec<String>;
    fn add_tag(&mut self, tag: String);
    fn remove_tag(&mut self, tag: &str);
    fn get_color_category(&self) -> ColorCategory;
    fn set_color_category(&mut self, category: ColorCategory);
}

/// Auto-categorize content based on keywords
pub fn auto_categorize(content: &str) -> ColorCategory {
    let lower_content = content.to_lowercase();

    // Error indicators
    if lower_content.contains("error")
        || lower_content.contains("failed")
        || lower_content.contains("exception")
    {
        return ColorCategory::Error;
    }

    // Completion indicators
    if lower_content.contains("completed")
        || lower_content.contains("success")
        || lower_content.contains("done")
    {
        return ColorCategory::Completed;
    }

    // WIP indicators
    if lower_content.contains("draft")
        || lower_content.contains("wip")
        || lower_content.contains("in progress")
    {
        return ColorCategory::WIP;
    }

    // Summary indicators
    if lower_content.contains("summary")
        || lower_content.contains("documentation")
        || lower_content.contains("note")
    {
        return ColorCategory::Summary;
    }

    // Default to summary
    ColorCategory::Summary
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_auto_categorize_error() {
        assert_eq!(
            auto_categorize("Error: Failed to connect"),
            ColorCategory::Error
        );
    }

    #[test]
    fn test_auto_categorize_completed() {
        assert_eq!(
            auto_categorize("Task completed successfully"),
            ColorCategory::Completed
        );
    }

    #[test]
    fn test_auto_categorize_wip() {
        assert_eq!(auto_categorize("Work in progress"), ColorCategory::WIP);
    }

    #[test]
    fn test_auto_categorize_default() {
        assert_eq!(
            auto_categorize("Some random content"),
            ColorCategory::Summary
        );
    }
}
