# Changelog

All notable changes to AI Prof are documented here.

## [Current] - 2026

### Features Added

- **Multi-page configure wizard** - Topic, Assessment, Mastery, Reports, Study Circle pages
- **Exam Simulator Mode** - Fullscreen timed mock test with AI grading, mistake analysis, and retry weak topics
- **Adaptive Difficulty** - Quiz scores automatically adjust next slide complexity (Easy / Standard / Advanced)
- **Parent Dashboard** - Session history, progress stats, weekly report generation, browser reminders
- **Collaborative Study Rooms** - Real-time WebSocket rooms with chat, raise hand, and scene sync
- **PDF to Flashcards** - SM-2 spaced repetition flashcard generation from lesson content
- **Voice-First Classroom** - Auto-start QA session on voice input; "Professor is speaking" indicator
- **PDF Export** - Export all slides as a single PDF via html2canvas + jsPDF
- **MP4 Download** - Download all generated videos from the classroom header
- **Video Fullscreen** - Hover to expand any video element to fullscreen with download button
- **Dark Ultra-Modern UI** - Full dark theme, glassmorphism, full-width layout across all pages
- **Generation Preview Redesign** - Dark theme, professor-themed messaging, new step animations
- **Trendy Visualizers** - 5 new animated step visualizers for the generation preview page

### Improvements

- Removed all Chinese language traces and old repo branding
- Removed Chinese voices from all TTS providers (Azure, GLM, Qwen, MiniMax, Doubao, Lemonade)
- Removed language switcher from home page (English-first)
- Cleaned all mojibake / garbled special characters from documentation
- Renamed package from `openmaic` to `ai-prof`
- Cookie name updated from `openmaic_access` to `aiprof_access`
- Database renamed from `MAIC-Database` to `AIProf-Database`
- Docker service/volume names updated to `ai-prof`

### Bug Fixes

- Fixed SSR hydration mismatch on home page (form state now hydrates after mount)
- Fixed configure pages crashing with "default export is not a React Component"
- Fixed `defaultForm` not imported in configure pages