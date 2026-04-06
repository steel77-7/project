

# StAIchology - Implementation Plan

## Overview
A dark-themed, student-focused web app combining AI-assisted studying with psychological self-tracking. The design will feature a calming purple/lavender accent color palette on a dark background, with a dashboard-first navigation approach.

---

## App Structure & Navigation

### Dashboard Home
- Central hub with card-based access to all modules
- Quick-glance widgets showing:
  - Today's mood status
  - Recent study activity
  - Journal streak indicator
  - Quick access to continue last conversation
- Two visually distinct sections: **Study Zone** (left) and **Wellbeing Zone** (right)
- Minimal navigation header with app logo and settings access

---

## Module 1: Study Bot (Primary Feature)

### Chat Interface
- Clean message bubbles distinguishing user queries from AI responses
- Message input area with send button and document selector
- Sidebar panel showing:
  - Active documents/topics in context (mocked)
  - Referenced sources for each AI response
  - Conversation history grouped by subject

### Features
- Subject/topic selector to organize conversations
- "Add Document" button (mocked - shows file picker UI)
- Visual indicators for cross-document references
- Ability to start new conversation or continue existing ones
- Export conversation option

---

## Module 2: Talking Bot (Psychological Support)

### Separate Chat Interface
- Distinct visual styling from Study Bot (softer, warmer tones)
- Prominent disclaimer banner at top:
  > "This is a supportive conversation tool, not a replacement for professional mental health care. If you're in crisis, please contact a mental health professional."
- Conversation starters/prompts for users who aren't sure what to discuss
- Mood check-in prompt at start of each session

### Features
- Reflective questioning style (mocked responses)
- No data analysis or diagnosis
- Option to save helpful conversations to journal
- Emergency resources link

---

## Module 3: Notes Section

### Rich Text Editor
- WYSIWYG toolbar with formatting options:
  - Bold, italic, underline
  - Headings (H1, H2, H3)
  - Bullet and numbered lists
  - Code blocks
  - Links
- Tag/topic linking system
- Folder or category organization

### Features
- Create, read, update, delete notes
- Link notes to study topics
- Automatic timestamp on creation/edit
- Search functionality within notes
- Grid or list view toggle

---

## Module 4: Journaling Section

### Daily Journal Interface
- Clean, distraction-free writing area
- Date picker showing current entry date
- Optional mood tag selector (emoji-based)
- Word count indicator

### Features
- Calendar view showing days with entries
- List view of past entries
- Inline editing for past entries
- Simple search through journal content
- Entry prompts for writing inspiration

---

## Module 5: Mood Tracking

### Quick Mood Input
- Emoji-based mood selection (5 options from 😢 to 😊)
- One-tap daily entry
- Optional short note attachment
- Time of day indicator (morning/afternoon/evening)

### Features
- Visual feedback on selection
- Ability to edit today's mood
- Small mood history indicator
- Streak tracking for consistent logging

---

## Module 6: Analytics & Insights

### Visualization Dashboard
- **Mood Trends Chart**: Line graph showing mood over past 7/30/90 days
- **Study Activity Chart**: Bar chart showing study sessions per day
- **Correlation Card**: Visual overlay of mood + study patterns

### Insights (Mock-Generated)
- AI-generated insight cards such as:
  > "Your mood tends to be higher on days with morning study sessions."
  > "You've maintained a 5-day journaling streak - great consistency!"
- Date range selector for custom analysis periods

---

## Module 7: History & Persistence

### Data Management
- All data persisted to localStorage
- Clear data organization for future backend migration
- Mock API service layer with clear endpoint comments

### History Features
- View past chat sessions (both bots)
- Browse note revision history
- Access archived journal entries
- Export data option (JSON format)

---

## Technical Architecture

### Mock API Layer
```
/src/services/
  ├── studyBotApi.ts    // Mock chat responses
  ├── talkingBotApi.ts  // Mock support responses
  ├── notesApi.ts       // CRUD for notes
  ├── journalApi.ts     // CRUD for journal
  ├── moodApi.ts        // Mood tracking
  └── analyticsApi.ts   // Mock insights generation
```

### Local Storage Structure
- Separate keys for each module
- Versioned schema for future migrations
- Clear comments for FastAPI integration points

### Component Structure
```
/src/components/
  ├── dashboard/
  ├── study-bot/
  ├── talking-bot/
  ├── notes/
  ├── journal/
  ├── mood/
  ├── analytics/
  └── shared/
```

---

## Design System

### Colors (Dark Theme with Purple Accent)
- Background: Deep charcoal (#0f0d14)
- Surface: Slightly lighter (#1a1625)
- Primary Accent: Soft lavender (#a78bfa)
- Secondary: Muted purple (#7c3aed)
- Text: Soft white (#e2e8f0)
- Muted: Gray (#64748b)

### Typography
- Clean, readable fonts
- Clear hierarchy with size and weight
- Comfortable line spacing for long reading

### UI Principles
- No distracting animations
- Calm, focused aesthetic
- Clear visual separation between study and wellbeing features
- Generous whitespace
- Accessible color contrast

