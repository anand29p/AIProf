<p align="center">
  <img src="assets/logo-ai-prof.svg" alt="AI Prof" width="220"/>
</p>

<p align="center">
  Get an immersive, multi-agent learning experience in just one click
</p>

<p align="center">
  <a href="#lemonade-local-ai"><img src="https://img.shields.io/badge/Lemonade-Local_AI-FFD43B?style=flat-square" alt="Lemonade Local AI"/></a>
  <br/>
  <br/>
  <img src="https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js" alt="Next.js"/>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React"/>
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/LangGraph-1.1-purple?style=flat-square" alt="LangGraph"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS"/>
</p>

<p align="center">
</p>

---

---

##  Quick Start

### Prerequisites

- **Node.js** >= 20
- **pnpm** >= 10

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd ai-prof
pnpm install
```

### 2. Configure

```bash
cp .env.example .env.local
```

Fill in at least one LLM provider key:

```env
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...
GROK_API_KEY=xai-...
OPENROUTER_API_KEY=sk-or-...
TENCENT_API_KEY=sk-...
XIAOMI_API_KEY=...
```

You can also configure providers via `server-providers.yml`:

```yaml
providers:
  openai:
    apiKey: sk-...
  anthropic:
    apiKey: sk-ant-...
```

Supported providers: **OpenAI**, **Anthropic**, **Google Gemini**, **DeepSeek**, **Qwen**, **Kimi**, **MiniMax**, **Grok (xAI)**, **OpenRouter**, **Doubao**, **Tencent Hunyuan/TokenHub**, **Xiaomi MiMo**, **GLM (Zhipu)**, **Ollama** (local), **Lemonade** (local LLM / image / TTS / ASR), and any OpenAI-compatible API.

<a id="lemonade-local-ai"></a>

### Optional: Lemonade (Local AI Provider)

AI Prof supports Lemonade as a local, OpenAI-compatible provider for LLMs, image generation, TTS, and ASR. No API key is required.

Run Lemonade locally, then point AI Prof to it:

```env
LEMONADE_BASE_URL=http://localhost:13305/v1
TTS_LEMONADE_BASE_URL=http://localhost:13305/v1
ASR_LEMONADE_BASE_URL=http://localhost:13305/v1
IMAGE_LEMONADE_BASE_URL=http://localhost:13305/v1
```

OpenAI quick example:

```env
OPENAI_API_KEY=sk-...
DEFAULT_MODEL=openai:gpt-5.5
```

MiniMax quick examples:

```env
MINIMAX_API_KEY=...
MINIMAX_BASE_URL=https://api.minimaxi.com/anthropic/v1
DEFAULT_MODEL=minimax:MiniMax-M2.7-highspeed

TTS_MINIMAX_API_KEY=...
TTS_MINIMAX_BASE_URL=https://api.minimaxi.com

IMAGE_MINIMAX_API_KEY=...
IMAGE_MINIMAX_BASE_URL=https://api.minimaxi.com

IMAGE_OPENAI_API_KEY=...
IMAGE_OPENAI_BASE_URL=https://api.openai.com/v1

VIDEO_MINIMAX_API_KEY=...
VIDEO_MINIMAX_BASE_URL=https://api.minimaxi.com
```

GLM (Zhipu) quick examples:

```env
# China (default)
GLM_API_KEY=...
GLM_BASE_URL=https://open.bigmodel.cn/api/paas/v4

# International (z.ai)
GLM_API_KEY=...
GLM_BASE_URL=https://api.z.ai/api/paas/v4

DEFAULT_MODEL=glm:glm-5.1
```

> **Recommended model:** **Gemini 3 Flash**  best balance of quality and speed. For highest quality (at slower speed), try **Gemini 3.1 Pro**.
>
> If you want AI Prof server APIs to use Gemini by default, also set `DEFAULT_MODEL=google:gemini-3-flash-preview`.
>
> If you want to use MiniMax as the default server model, set `DEFAULT_MODEL=minimax:MiniMax-M2.7-highspeed`.

### 3. Run

```bash
pnpm dev
```

Open **http://localhost:3000** and start learning!

### 4. Build for Production

```bash
pnpm build && pnpm start
```

### Optional: ACCESS_CODE (Shared Deployments)

To protect your deployment with a site-level password, set `ACCESS_CODE` in `.env.local`:

```env
ACCESS_CODE=your-secret-code
```

When set, visitors see a password prompt before accessing the app. All API routes are also protected. If not set, the app works as before.

### Vercel Deployment

1. Push your repo to GitHub
2. Import into [Vercel](https://vercel.com/new)
3. Set environment variables (at minimum one LLM API key)
4. Deploy

### Docker Deployment

```bash
cp .env.example .env.local
# Edit .env.local with your API keys, then:
docker compose up --build
```

### Optional: MinerU (Advanced Document Parsing)

[MinerU](https://github.com/opendatalab/MinerU) provides enhanced parsing for complex tables, formulas, and OCR. You can use the [MinerU official API](https://mineru.net/) or [self-host your own instance](https://opendatalab.github.io/MinerU/quick_start/docker_deployment/).

Set `PDF_MINERU_BASE_URL` (and `PDF_MINERU_API_KEY` if needed) in `.env.local`.

### Optional: VoxCPM2 (Self-Hosted TTS with Voice Cloning)

[VoxCPM2](https://github.com/OpenBMB/VoxCPM) is an open-source TTS model from OpenBMB with voice cloning. AI Prof ships an adapter; run VoxCPM on your own hardware and AI Prof will talk to it.

**1. Run a VoxCPM backend.** Three deployment styles, all behind the same AI Prof adapter. You toggle which one in Settings.

| Backend | Endpoint | When to use |
| --- | --- | --- |
| **vLLM-Omni** | `/v1/audio/speech` | OpenAI-compatible speech endpoint, ideal for GPU servers |
| **Python API** | `/tts/upload` | Official VoxCPM Python runtime via FastAPI |
| **Nano-vLLM** | `/generate` | Lightweight Nano-vLLM FastAPI deployment |

See the [VoxCPM repo](https://github.com/OpenBMB/VoxCPM) for backend setup.

**2. Point AI Prof at it.** Open Settings  **Text-to-Speech**  **VoxCPM2**, pick the backend, and paste your Base URL. The Request URL preview confirms AI Prof will hit the right endpoint.

<img src="assets/voxcpm/voxcpm-connection.png" width="85%" alt="VoxCPM2 connection settings: backend selector, Base URL, model" />

Or pre-configure it via env var (no API key required):

```env
TTS_VOXCPM_BASE_URL=http://localhost:8000/v1
```

**3. Manage voices.** Three voice modes, all under **Settings  Text-to-Speech  VoxCPM2  VoxCPM Voices**.

<img src="assets/voxcpm/voxcpm-voice-manager.png" width="85%" alt="VoxCPM2 VoxCPM Voices section with Auto, Prompt and Clone modes" />

- **Auto Voice** (default): AI Prof generates a voice prompt from each agent's persona at synthesis time. No setup required.
- **Prompt voice**: describe the voice in natural language, e.g. *"warm female teacher voice, calm and encouraging, mid-pitch"*.
- **Clone voice**: upload a short reference audio clip or record one in the browser. The clip is stored in IndexedDB and sent to your VoxCPM backend on each synthesis.

---

##  Features

### Deep Interactive Mode (New!)

**Passive listening?   Hands-on exploration! **

As Einstein said: *"Play is the highest form of research."*

While **Standard Mode** focuses on quickly generating classroom content, **Deep Interactive Mode** goes further  creating interactive, explorable, hands-on learning experiences. Students don't just watch knowledge; they adjust experiments, observe simulations, and actively explore how things work.

#### Five Types of Interactive UI

<table>
<tr>
<td width="50%" valign="top">

** 3D Visualization**

Three-dimensional visual representations that make abstract structures more intuitive.

<img src="assets/interactive_mode/3D_interactive.gif" width="100%"/>

</td>
<td width="50%" valign="top">

** Simulation**

Process simulations and experimental environments for observing dynamic changes and outcomes.

<img src="assets/interactive_mode/simulation_interactive.gif" width="100%"/>

</td>
</tr>
<tr>
<td width="50%" valign="top">

** Game**

Knowledge-based mini-games that reinforce understanding and memory through interactive challenges.

<img src="assets/interactive_mode/game_interactive.gif" width="100%"/>

</td>
<td width="50%" valign="top">

** Mind Map**

Structured knowledge organization to help learners build an overall conceptual framework.

<img src="assets/interactive_mode/mindmap_interactive.gif" width="100%"/>

</td>
</tr>
<tr>
<td width="50%" valign="top">

** Online Programming**

In-browser coding and instant execution for learning by writing, testing, and iterating.

<img src="assets/interactive_mode/code_interactive.gif" width="100%"/>

</td>
<td width="50%" valign="top">

</td>
</tr>
</table>

#### AI Teacher Guidance

The AI teacher can actively operate the UI to guide students  highlighting key areas, setting conditions, providing hints, and directing attention at the right moments.

<img src="assets/interactive_mode/teacher_action_interative.gif" width="100%"/>

#### Available on Any Device

All generated interactive UI is fully responsive  desktop, tablet, or mobile.

<table>
<tr>
<td width="50%" align="center">

**Desktop**

<img src="assets/interactive_mode/desktop_interactive.png" width="90%"/>

</td>
<td width="50%" align="center" rowspan="2">

**Mobile**

<img src="assets/interactive_mode/phone_interactive.png" width="45%"/>

</td>
</tr>
<tr>
<td width="50%" align="center">

**iPad**

<img src="assets/interactive_mode/ipad_interactive.png" width="90%"/>

</td>
</tr>
</table>

### Lesson Generation

Describe what you want to learn or attach reference materials. AI Prof's two-stage pipeline handles the rest:

| Stage | What Happens |
|-------|-------------|
| **Outline** | AI analyzes your input and generates a structured lesson outline |
| **Scenes** | Each outline item becomes a rich scene  slides, quizzes, interactive modules, or PBL activities |

<!-- PLACEHOLDER: generation pipeline GIF -->
<!-- <img src="assets/generation-pipeline.gif" width="100%"/> -->

### Classroom Components

<table>
<tr>
<td width="50%" valign="top">

** Slides**

AI teachers deliver lectures with voice narration, spotlight effects, and laser pointer animations  just like a real classroom.

<img src="assets/slides.gif" width="100%"/>

</td>
<td width="50%" valign="top">

** Quiz**

Interactive quizzes (single / multiple choice, short answer) with real-time AI grading and feedback.

<img src="assets/quiz.gif" width="100%"/>

</td>
</tr>
<tr>
<td width="50%" valign="top">

** Interactive Simulation**

HTML-based interactive experiments for visual, hands-on learning  physics simulators, flowcharts, and more.

<img src="assets/interactive.gif" width="100%"/>

</td>
<td width="50%" valign="top">

** Project-Based Learning (PBL)**

Choose a role and collaborate with AI agents on structured projects with milestones and deliverables.

<img src="assets/pbl.gif" width="100%"/>

</td>
</tr>
</table>

### Multi-Agent Interaction

<table>
<tr>
<td valign="top">

- **Classroom Discussion**  Agents proactively initiate discussions; you can jump in anytime or get called on
- **Roundtable Debate**  Multiple agents with different personas discuss a topic, with whiteboard illustrations
- **Q&A Mode**  Ask questions freely; the AI teacher responds with slides, diagrams, or whiteboard drawings
- **Whiteboard**  AI agents draw on a shared whiteboard in real time  solving equations step by step, sketching flowcharts, or illustrating concepts visually.

</td>
<td width="360" valign="top">

<img src="assets/discussion.gif" width="340"/>

</td>
</tr>
</table>

<table>

</table>

Every step asks for your confirmation first. No black-box automation.

<table><tr><td>

```bash
```

Or copy manually:

```bash
```

</td></tr></table>

### Export

| Format | Description |
|--------|-------------|
| **PowerPoint (.pptx)** | Fully editable slides with images, charts, and LaTeX formulas |
| **Interactive HTML** | Self-contained web pages with interactive simulations |
| **Classroom ZIP** | Full classroom export (course structure + media) for backup or sharing |

### And More

- **Text-to-Speech**  Multiple voice providers with customizable voices
- **Speech Recognition**  Talk to your AI teacher using your microphone
- **Web Search**  Agents search the web for up-to-date information during class
- **i18n** — Interface supports English, Japanese, and Russian
- **Dark Mode**  Easy on the eyes for late-night study sessions

---

##  Use Cases

<table>
<tr>
<td width="50%" valign="top">

> *"Teach me Python from scratch in 30 min"*

<img src="assets/python.gif" width="100%"/>

</td>
<td width="50%" valign="top">

> *"How to play the board game Avalon"*

<img src="assets/avalon.gif" width="100%"/>

</td>
</tr>
<tr>

</tr>
</table>

---

##  Contributing

We welcome contributions from the community! Whether it's bug reports, feature ideas, or pull requests  every bit helps.

### Project Structure

```
ai-prof/
 app/                        # Next.js App Router
    api/                    #   Server API routes (~18 endpoints)
       generate/           #     Scene generation pipeline (outlines, content, images, TTS )
       generate-classroom/ #     Async classroom job submission + polling
       chat/               #     Multi-agent discussion (SSE streaming)
       pbl/                #     Project-Based Learning endpoints
       ...                 #     quiz-grade, parse-pdf, web-search, transcription, etc.
    classroom/[id]/         #   Classroom playback page
    page.tsx                #   Home page (generation input)

 lib/                        # Core business logic
    generation/             #   Two-stage lesson generation pipeline
    orchestration/          #   LangGraph multi-agent orchestration (director graph)
    playback/               #   Playback state machine (idle  playing  live)
    action/                 #   Action execution engine (speech, whiteboard, effects)
    ai/                     #   LLM provider abstraction
    api/                    #   Stage API facade (slide/canvas/scene manipulation)
    store/                  #   Zustand state stores
    types/                  #   Centralized TypeScript type definitions
    audio/                  #   TTS & ASR providers
    media/                  #   Image & video generation providers
    export/                 #   PPTX & HTML export
    hooks/                  #   React custom hooks (55+)
    i18n/                   #   Internationalization (zh-CN, en-US)
    ...                     #   prosemirror, storage, pdf, web-search, utils

 components/                 # React UI components
    slide-renderer/         #   Canvas-based slide editor & renderer
       Editor/Canvas/      #     Interactive editing canvas
       components/element/ #     Element renderers (text, image, shape, table, chart )
    scene-renderers/        #   Quiz, Interactive, PBL scene renderers
    generation/             #   Lesson generation toolbar & progress
    chat/                   #   Chat area & session management
    settings/               #   Settings panel (providers, TTS, ASR, media )
    whiteboard/             #   SVG-based whiteboard drawing
    agent/                  #   Agent avatar, config, info bar
    ui/                     #   Base UI primitives (shadcn/ui + Radix)
    ...                     #   audio, roundtable, stage, ai-elements

 packages/                   # Workspace packages
    pptxgenjs/              #   Customized PowerPoint generation
    mathml2omml/            #   MathML  Office Math conversion

        references/         #   On-demand SOP sections

 configs/                    # Shared constants (shapes, fonts, hotkeys, themes )
 public/                     # Static assets (logos, avatars)
```

### Key Architecture

- **Generation Pipeline** (`lib/generation/`)  Two-stage: outline generation  scene content generation
- **Multi-Agent Orchestration** (`lib/orchestration/`)  LangGraph state machine managing agent turns and discussions
- **Playback Engine** (`lib/playback/`)  State machine driving classroom playback and live interaction
- **Action Engine** (`lib/action/`)  Executes 28+ action types (speech, whiteboard draw/text/shape/chart, spotlight, laser )

### How to Contribute

1. Create your feature branch (`git checkout -b feature/amazing-feature`)
2. Commit your changes (`git commit -m 'Add amazing feature'`)
3. Push to the branch (`git push origin feature/amazing-feature`)
4. Open a Pull Request

---

---

---

##  License

This project is licensed under the [GNU Affero General Public License v3.0](LICENSE).

