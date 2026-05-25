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



##  License

This project is licensed under the [GNU Affero General Public License v3.0](LICENSE).

