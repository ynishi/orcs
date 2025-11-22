# ORCS Symbiotic Stream UI: Concept & Design Document

**Version**: 1.0
**Date**: November 2025
**Authors**: Development Team Discussion Summary

## Executive Summary

This document outlines the vision for **ORCS Symbiotic Stream UI (共生型ストリームUI)**—a revolutionary interface paradigm that transforms traditional tool-based interactions into a symbiotic relationship between human thought and AI assistance. The system evolves from a mere application to a "thinking partner" that learns, adapts, and anticipates user needs.

## 1. Core Philosophy: "Chat as Storage" & Living Memory

### 1.1 Fundamental Principles

**"Chat as Storage"**: Conversations are not ephemeral exchanges but become the primary data storage mechanism. Every interaction, report, and artifact is preserved within the conversational timeline, creating a unified information space equivalent to files and documents.

**"Living Memory"**: The system continuously learns from user interactions, building a personalized understanding of work patterns, preferences, and context to provide increasingly relevant assistance.

### 1.2 Key Concepts

- **Symbiotic Evolution**: The interface grows more attuned to user needs through continuous learning
- **Ambient Intelligence**: Information surfaces naturally when needed, without explicit requests
- **Proactive Agency**: The system anticipates and prepares for user needs before they're explicitly stated
- **Contextual Resonance**: UI elements respond to the user's current focus and mental model

## 2. User Experience Design Specifications

### 2.1 Stream Interaction: The Living Timeline

#### 2.1.1 Visual Semantics & Color Coding

**Index Seals**: Thin color-coded indicators on the left edge of messages and files:
- 🔴 **Red**: Errors, issues, attention required
- 🔵 **Blue**: Summaries, documentation, knowledge
- 🟢 **Green**: Completed artifacts, successful outcomes
- 🟡 **Yellow**: Work in progress, drafts
- 🟣 **Purple**: System notifications, Butler reports

**Unified Entity Display**: Messages and files are presented with equal visual weight, following Google Keep-style card design principles.

#### 2.1.2 Ambient Behavior System

**Zen Mode (Default State)**:
- Minimal information display to reduce cognitive load
- Clean, white-based interface with selective color usage
- File names and message previews without metadata clutter

**Peek Interaction**:
- Hover or keyboard modifier (Cmd/Ctrl) reveals detailed metadata
- "Watermark" style overlays show tags, timestamps, summaries
- Progressive disclosure based on user intent signals

**Motion & Physics**:
- Spring-based animations connecting user intent to UI response
- Elastic feedback for drag operations and state transitions
- Sub-16ms response times for immediate feedback

### 2.2 Navigation & Workspace Management

#### 2.2.1 Left Menu Architecture

**Visual Grouping Strategy**:
- Avoid deep hierarchical folders
- Use spacers, subtle headers, and typography for organization
- Opacity-based grouping without additional click layers

**Focus Control System**:
- Highlight resources relevant to current active session
- Dim unrelated items to reduce visual noise
- Dynamic relevance scoring based on current context

**Multi-Workspace Layout**:
- **Macro Navigation**: Workspace/project switching (left column)
- **Micro Navigation**: Current session resources (right column)
- Clear visual separation between global and local context

#### 2.2.2 Contextual Information Display

**Density Control**:
- Information density adapts to current user focus
- Details appear "on-demand" rather than constantly visible
- Preserves screen real estate for primary work

**Semantic Highlighting**:
- Current session files receive visual priority
- Related files shown with connection indicators
- Automatic relevance scoring based on recent activity

### 2.3 Butler Agent Integration

#### 2.3.1 Role Definition

The **Butler Agent** serves as an asynchronous task executor that:
- Handles background processing without blocking main workflow
- Generates reports and summaries on request
- Monitors system status and provides proactive insights
- Manages routine tasks to free user attention for creative work

#### 2.3.2 Presentation Design

**Foldable Report Cards**:
- Reports appear in main conversation stream
- Collapsed by default with clear header summarizing outcome
- Expandable for detailed information when needed
- Visual distinction from regular messages

**Actionable UI Elements**:
- **"Apply Changes"**: Direct integration of suggested modifications
- **"Copy Result"**: Clipboard integration for reuse
- **"Retry with Modifications"**: Re-run with user adjustments
- **"Save as Template"**: Convert patterns into reusable workflows

**Non-Intrusive Notifications**:
- Subtle toast notifications for task completion
- Sidebar indicators for background work progress
- No interruption of main conversation flow

### 2.4 TitleGen Integration Strategy

#### 2.4.1 Automatic Title Generation

**Async Processing**:
- Background generation prevents UI blocking
- Titles appear 2-3 seconds after message posting
- Smooth fade transitions for title updates

**Intelligent Triggering**:
- Minimum character threshold to avoid over-titling
- Context-aware batching for related short messages
- User preference controls for generation frequency

**Visual Integration**:
- Temporary placeholder showing message preview
- Seamless replacement with generated title
- Revision history for title evolution

## 3. Technical Architecture

### 3.1 Adaptive Intelligence Layer

#### 3.1.1 Neural Context Engine

**Local LLM Integration**:
- Lightweight, distilled models for real-time analysis
- On-device processing for privacy and speed
- Continuous context understanding without cloud dependency

**Intent Prediction System**:
- Mouse trajectory analysis for UI element pre-loading
- Typing pattern recognition for suggestion timing
- Gaze tracking integration for advanced systems

**Learning Pipeline**:
- Session-based immediate learning
- LoRA fine-tuning for personalization
- Incremental model updates based on usage patterns

#### 3.1.2 Predictive Rendering

**Pre-loading Strategy**:
- Anticipate user navigation based on current context
- Cache likely-needed resources before user requests
- Background preparation of UI elements

**Performance Optimization**:
- 16ms response time guarantee for interactions
- Lazy loading for non-critical components
- Memory management for sustained performance

### 3.2 Data & State Management

#### 3.2.1 Unified Entity Model

**Trait Implementation**:
```rust
trait Searchable {
    fn get_search_content(&self) -> String;
    fn get_search_metadata(&self) -> SearchMeta;
}

trait Taggable {
    fn get_tags(&self) -> Vec<Tag>;
    fn add_tag(&mut self, tag: Tag);
    fn get_color_category(&self) -> ColorCategory;
}
```

**Entity Structure**:
- `MessageEntity` and `FileEntity` implement shared traits
- Unified search indexing across all content types
- Metadata-driven rendering for consistent UI behavior

#### 3.2.2 Real-time State Synchronization

**Event-Driven Architecture**:
- WebSocket connections for real-time updates
- State management with Zustand/Redux for consistency
- Optimistic UI updates with rollback capability

**Metadata Management**:
- Dynamic categorization based on content analysis
- Automatic tag generation using ML classification
- User override capability for manual curation

### 3.3 Task & Background Processing

#### 3.3.1 Async Task Architecture

**Queue Management**:
- Separate queues for heavy WorkFlow tasks and light Butler tasks
- Priority-based processing with resource allocation
- Graceful degradation under high load

**IPC Implementation (Tauri)**:
```rust
#[tauri::command]
async fn execute_butler_task(task: ButlerRequest) -> Result<ButlerResponse, Error> {
    // Async execution with progress callbacks
    // Resource isolation from main session
    // Result streaming to frontend
}
```

#### 3.3.2 Result Integration

**Stream Integration**:
- Butler results appear in conversation timeline
- Structured data embedded within readable cards
- Actionable elements for immediate user interaction

**Session Context Preservation**:
- Task results linked to originating session
- Cross-session shared results when appropriate
- Scope management for data access control

### 3.4 Multi-Modal Data Processing

#### 3.4.1 Content Analysis Pipeline

**Automated Classification**:
- Rule-based classification for immediate categorization
- ML models for semantic understanding
- User behavior learning for personalized classification

**Multi-Format Support**:
- Text, code, images, documents unified in stream
- Consistent interaction patterns across content types
- Rich preview generation for quick assessment

#### 3.4.2 Search & Retrieval

**Semantic Search Engine**:
- Vector embeddings for content similarity
- Context-aware query expansion
- Temporal relevance scoring

**Cross-Reference System**:
- Automatic linking between related content
- Dependency tracking for code and documents
- Visual indicators for content relationships

## 4. Implementation Roadmap

### 4.1 Phase 1: Ambient Foundation (Months 1-2)

**Core UI Improvements**:
- [ ] Implement Index Seals color coding system
- [ ] Deploy Zen Mode with minimal information display
- [ ] Add Peek interaction for metadata reveal
- [ ] Integrate spring-based animation system

**Navigation Enhancement**:
- [ ] Refactor left menu with visual grouping
- [ ] Implement focus control for session relevance
- [ ] Add contextual highlighting system

### 4.2 Phase 2: Butler Integration (Months 3-4)

**Async Task System**:
- [ ] Design Butler Agent architecture
- [ ] Implement background task processing
- [ ] Create actionable UI card components
- [ ] Add notification system for task completion

**TitleGen Integration**:
- [ ] Background title generation pipeline
- [ ] Smart triggering based on content length
- [ ] Smooth UI updates with fade transitions

### 4.3 Phase 3: Symbiotic Evolution (Months 5-6)

**Intelligence Layer**:
- [ ] Deploy local Neural Context Engine
- [ ] Implement intent prediction system
- [ ] Add user behavior learning pipeline
- [ ] Create personalized UI adaptation

**Advanced Features**:
- [ ] Predictive element pre-loading
- [ ] Multi-modal content analysis
- [ ] Cross-session intelligence sharing

## 5. Success Metrics & Evaluation

### 5.1 User Experience Metrics

**Efficiency Measures**:
- Time to locate relevant information
- Clicks required for common tasks
- Context switching frequency
- User task completion rates

**Satisfaction Indicators**:
- Subjective usability scores
- Feature adoption rates
- User retention and engagement
- Feedback sentiment analysis

### 5.2 Technical Performance

**System Performance**:
- UI response times (<16ms for interactions)
- Background task completion rates
- Memory usage optimization
- Battery impact on mobile devices

**Intelligence Effectiveness**:
- Prediction accuracy for user intent
- Relevance scoring for suggested content
- Learning speed for user adaptation
- Error rates in automated classification

## 6. Future Considerations

### 6.1 Extensibility

**Plugin Architecture**:
- Third-party agent integration
- Custom workflow definitions
- User-defined automation rules

### 6.2 Collaboration Features

**Multi-User Support**:
- Shared workspace intelligence
- Collaborative learning from team patterns
- Privacy-preserving personalization

### 6.3 Platform Evolution

**Cross-Platform Consistency**:
- Mobile interface adaptation
- Web platform deployment
- Desktop application optimization

---

## Conclusion

The ORCS Symbiotic Stream UI represents a paradigm shift from traditional tool-based interfaces to an adaptive, intelligent partner that grows with its users. By combining ambient design principles with AI-powered assistance, this system creates a seamless bridge between human intention and digital capability.

The phased implementation approach ensures that each enhancement builds upon a solid foundation, creating increasingly sophisticated interactions while maintaining the core principle of "Chat as Storage." As the system learns and adapts, it becomes not just a more efficient tool, but a true extension of the user's cognitive processes.

This vision extends beyond current UI conventions to establish new patterns for human-AI collaboration, positioning ORCS as a leader in the next generation of intelligent interface design.