# AI Prof - Development TODO

> Last updated: May 2026

## Completed Tasks

- [x] **1. Indian English TTS Voice** - Default browser TTS language updated to en-IN
- [x] **2. Remove Chinese Background Text** - Chinese UI strings replaced with English
- [x] **3. Exam Notes / Cheatsheet** - One-click downloadable exam cheatsheet from lecture notes
- [x] **4. MCQ Quiz** - MCQ generation toggle and prompt injection
- [x] **5. Student In-Between Questions** - Quick-action QA session from Chat tab
- [x] **6. Attractive UI & Animations** - Ambient motion, pattern layer, feature cards
- [x] **7. Rename App to "AI Prof"** - Metadata, alt labels, branding updated
- [x] **8. Differentiate from NotebookLM** - Indian mentor, exam mode, live doubt flow
- [x] **9. Multi-page wizard** - Topic / Assessment / Mastery / Reports / Circle pages
- [x] **10. Remove OpenMAIC/OpenClaw traces** - All old repo references cleaned
- [x] **11. Dark ultra-modern UI** - Full dark theme, glassmorphism, full-width layout
- [x] **12. Tabs replaced with pages** - Each config section is its own wizard page
- [x] **13. Chinese voices removed** - All zh-CN/zh-HK voices stripped from TTS providers
- [x] **14. Generation preview redesign** - Dark theme, professor messaging, new animations
- [x] **15. Video fullscreen + download** - Hover buttons on video elements in classroom
- [x] **16. MP4 / PPTX / PDF export in header** - Download all media from classroom header

---

## Killer Features Roadmap

### F1. Voice-First Classroom
> Student speaks their doubt, AI Professor responds with voice + whiteboard drawing in real-time

- [x] **F1.1** Voice button already exists in Roundtable (mic icon)
- [x] **F1.2** ASR transcription already feeds into `onMessageSend` via `onTranscription` callback
- [x] **F1.3** Auto-start QA session when user speaks and no session is active (`stage.tsx`)
- [x] **F1.4** TTS auto-plays on AI response (already wired via `useDiscussionTTS`)
- [x] **F1.5** Whiteboard actions execute automatically (already wired via `ActionEngine`)
- [x] **F1.6** "Professor is speaking" floating pill with animated waveform bars added to presentation mode
- [x] **F1.7** Test end-to-end: speak → transcribe → AI answers → TTS plays → whiteboard draws

---

### F2. Adaptive Difficulty
> After each MCQ, the AI adjusts the next slide's complexity based on score

- [x] **F2.1** Added `lib/store/student-progress.ts` — Zustand store with SM-2-inspired score tracking
- [x] **F2.2** `useStudentProgressStore.recordScore()` called after quiz grading in `quiz-view.tsx`
- [x] **F2.3** `difficultyDirective` passed from `use-scene-generator.ts` → `scene-content` API
- [x] **F2.4** `scene-content/route.ts` appends difficulty directive to `languageDirective` for LLM
- [x] **F2.5** `DifficultyBadge` component added to scene sidebar (shows Easy/Standard/Advanced)
- [x] **F2.6** Reset difficulty button added to General Settings
- [ ] **F2.7** Test: answer MCQ wrong → next slide should be simpler

---

### F3. Parent Dashboard
> Weekly auto-generated PDF report with progress charts, weak topics, and next-week plan

- [x] **F3.1** `/app/dashboard/page.tsx` — parent-facing dashboard with stat cards, weak topics, session history
- [x] **F3.2** `ReportCard` stat cards: sessions, avg score, study time, trend
- [x] **F3.3** `lib/store/session-history.ts` — Zustand store persisting session records
- [x] **F3.4** Session auto-recorded in `ClassroomCompletePageConnected` on course completion
- [x] **F3.5** `/api/generate/parent-report` — LLM writes narrative summary from session data
- [x] **F3.6** Report downloaded as `.txt` file (PDF rendering needs jsPDF integration)
- [x] **F3.7** "Parent Dashboard" link added to classroom header export menu
- [x] **F3.8** Weekly reminder button added to dashboard — uses browser Notification API (no email provider needed)
- [ ] **F3.9** Test: complete a classroom → open dashboard → download report

---

### F4. Exam Simulator Mode
> Timed full mock test with AI grading and detailed mistake analysis

- [x] **F4.1** Exam Mode toggle added to Assessment configure page (`/configure/assessment`)
- [x] **F4.2** Duration picker: 30 / 45 / 60 / 90 minutes
- [x] **F4.3** `examMode` + `examDurationMinutes` fields added to `ConfigureForm` store
- [x] **F4.4** `/app/exam/[stageId]/page.tsx` — fullscreen exam UI:
      - Intro screen with question count, duration, total points
      - Countdown timer (turns red at < 5 min)
      - Question navigator dots (green = answered, amber = current)
      - Single/multiple choice + short answer support
      - Auto-submit when timer hits zero
- [x] **F4.5** Batch grading: choice questions graded locally, short-answer via `/api/quiz-grade`
- [x] **F4.6** Results page: score %, per-question breakdown with correct answers + AI comments
- [x] **F4.7** "Retry Weak Topics" button pre-fills `examFocus` and navigates to home
- [x] **F4.8** Score recorded in `useStudentProgressStore` for adaptive difficulty
- [x] **F4.9** "Start Exam Simulator" added to classroom header export menu
- [ ] **F4.10** Test: generate classroom → open exam → answer → submit → see report → retry weak topics

---

### F5. Collaborative Study Rooms
> Multiple students join the same classroom, see each other's quiz answers, debate in real-time

- [x] **F5.1** `lib/store/room.ts` — Zustand store for room state (participants, chat, raised hands)
- [x] **F5.2** `/app/room/[code]/page.tsx` — student join page with participant grid, chat, raise hand
- [x] **F5.3** `/app/api/room/[code]/route.ts` — WebSocket server using `ws` library + Next.js upgrade
- [x] **F5.4** `lib/room/room-server.ts` — in-memory room registry with broadcast helpers
- [x] **F5.5** Scene changes broadcast from host to all participants via WebSocket
- [x] **F5.6** Live participant avatars shown in ShareRoomButton dropdown
- [x] **F5.7** Real-time chat sidebar in room page
- [x] **F5.8** "Raise Hand" button notifies host with toast + animated indicator
- [x] **F5.9** `ShareRoomButton` component added to classroom header (generates room code, shows QR-ready link)
- [ ] **F5.10** Test: open two browser tabs → join same room → switch scene → see sync

---

### F6. PDF to Flashcards
> One-click convert any slide into spaced-repetition flashcard decks

- [x] **F6.1** "Flashcards" button added to classroom header export menu
- [x] **F6.2** `app/api/generate/flashcards/route.ts` — LLM generates Q&A pairs from scene outlines
- [x] **F6.3** `FlashcardModal` component — card flip animation, front/back, review mode
- [x] **F6.4** SM-2 spaced repetition in `lib/store/flashcards.ts` — Again/Hard/Good/Easy ratings
- [x] **F6.5** Flashcard decks persisted in localStorage via Zustand persist
- [x] **F6.6** Export as CSV download from the modal
- [x] **F6.7** `/app/flashcards/page.tsx` — global deck review page with dark theme
- [x] **F6.8** Daily review reminder button added to FlashcardModal — uses browser Notification API
- [ ] **F6.9** Test: generate classroom → click Flashcards → flip cards → export to CSV

---

## Export Enhancements

- [x] **E1. MP4 download** - Download all generated videos from export menu
- [x] **E2. PPTX download** - Already existed, kept in menu
- [x] **E3. PDF export** - Export all slides as a PDF (one slide per page)
      - [x] **E3.1** Installed `jspdf` + `html2canvas`
      - [x] **E3.2** `lib/export/use-export-pdf.ts` — renders each slide via ThumbnailSlide, captures with html2canvas, assembles PDF
      - [x] **E3.3** "Export PDF" added to header export dropdown
      - [x] **E3.4** Progress toast shown during export
      - [ ] **E3.5** Test: generate classroom → export PDF → verify all slides present

---

## Progress Log

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| F1 | Voice-First Classroom | Done | Auto-QA session on voice input wired in stage.tsx |
| F2 | Adaptive Difficulty | Done | Score tracking + difficulty directive + reset button |
| F3 | Parent Dashboard | Done | Dashboard page + session history + report API |
| F4 | Exam Simulator | Done | Fullscreen exam, timer, batch grading, mistake analysis, retry weak topics |
| F5 | Collaborative Rooms | Done | WebSocket server, room page, chat, raise hand, scene sync, share button |
| F6 | PDF to Flashcards | Done | API + modal + SRS + global page + CSV export |
| E1 | MP4 Download | Done | In header export menu |
| E2 | PPTX Download | Done | Already existed |
| E3 | PDF Export | Done | html2canvas + jsPDF pipeline, in header menu |
