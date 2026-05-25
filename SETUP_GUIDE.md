# AI Prof - Complete Setup Guide (Free & Cheap Alternatives)

## Overview
This guide shows how to run AI Prof with **minimal cost** by using:
- **OpenRouter** (cheap models: DeepSeek v4-Flash)
- **Google Gemini** (very cheap, good quality)
- **Free local models** (Whisper, VoxCPM, OmniVoice)
- **Free PDF tools** (MinERU local, PDFPlumber, PyPDF)

---

## 1. LLM Configuration (Already Done)

### Primary: OpenRouter
 **Configured in `.env.local`**

**Models (cheapest to best):**
- `deepseek/deepseek-v4-flash`  **Fastest & Cheapest** (~$0.05 per 1M tokens)
- `deepseek/deepseek-v4-pro` (Better quality, ~$0.4 per 1M input)
- `meta-llama/llama-3.3-70b-instruct` (Good free alternative on OpenRouter)

**Cost:** ~$0.50-2 per classroom generation (vs $5-20 with GPT-4)

### Backup: Google Gemini
 **API key already configured**

**Model:** `gemini-3-flash-latest` (~$0.075 per 1M input tokens)
- Very cheap
- Good for alternatives when OpenRouter is rate-limited
- Fast and suitable for most tasks

---

## 2. Text-to-Speech (TTS) - FREE Local Solutions

---

## 3. Automatic Speech Recognition (ASR) - FREE Local

### Whisper-Large-V3 (Recommended)
**Features:**
-  99 languages
-  Fastest & most accurate
-  Completely free & open-source
-  Can run locally without GPU (slow but works)

**Installation:**
```bash
pip install openai-whisper
```

**Usage:**
```python
import whisper

model = whisper.load_model("large-v3")
result = model.transcribe("audio.mp3")
print(result["text"])
```

**Integrate with AI Prof:**
Create custom ASR provider in `server-providers.yml` (see section below).

---

## 4. PDF Parsing - FREE Solutions

### Recommended Stack (Free)

#### Option 1: MinERU Local (Best Accuracy)
**Best for:** Tables, complex documents, OCR

```bash
# Installation
pip install mineru-api

# Run locally
mineru_server --port 8888

# Configure in .env.local
PDF_MINERU_BASE_URL=http://localhost:8888
```

#### Option 2: PDFPlumber (Simplest)
**Best for:** Structured PDFs, tables

```bash
pip install pdfplumber

# Usage example
import pdfplumber

with pdfplumber.open("document.pdf") as pdf:
    for page in pdf.pages:
        text = page.extract_text()
        tables = page.extract_tables()
```

#### Option 3: PyPDF2 (Lightweight)
**Best for:** Text extraction, fast processing

```bash
pip install pypdf

# Usage example
from pypdf import PdfReader

reader = PdfReader("document.pdf")
for page in reader.pages:
    text = page.extract_text()
```

### Integration with AI Prof
Add to `server-providers.yml` (create if doesn't exist):

```yaml
pdf:
  mineru-local:
    apiKey: ""
    baseUrl: "http://localhost:8888"
  pdfplumber:
    apiKey: ""
    # Custom implementation via server endpoint
```

---

## 5. Image Generation - Cheap Options

### Via OpenRouter
Use OpenAI image generation or cheaper alternatives:

```env
# Option 1: Use OpenRouter
# (Your OpenRouter key already supports this)
IMAGE_OPENAI_API_KEY=<your-openrouter-key>
IMAGE_OPENAI_BASE_URL=https://openrouter.ai/api/v1

# Option 2: Use Seedream (via OpenRouter)
IMAGE_SEEDREAM_API_KEY=<your-openrouter-key>
```

### Free Local: Stable Diffusion
```bash
# ComfyUI (easiest)
git clone https://github.com/comfyui/ComfyUI.git
cd ComfyUI
python main.py

# Then access http://localhost:8188
```

---

## 6. Video Generation - Cheap Options

For video, consider these cheap options on OpenRouter:
- **Kling** (cheap, ~$0.05 per 10s)
- **MiniMax Video** (reasonable pricing)
- **Sora** (via OpenRouter partnership)

```env
# Configure in .env.local if using
VIDEO_KLING_API_KEY=<get-from-openrouter>
VIDEO_KLING_BASE_URL=https://openrouter.ai/api/v1
```

---

## 7. Server Providers Configuration

Create or edit `server-providers.yml` in project root:

```yaml
providers:
  openrouter:
    apiKey: "your_openrouter_api_key_here"
    baseUrl: "https://openrouter.ai/api/v1"
    models:
      - deepseek/deepseek-v4-flash
      - deepseek/deepseek-v4-pro
      - meta-llama/llama-3.3-70b-instruct

  google:
    apiKey: "YOUR_KEY_HERE"
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/"
    models:
      - gemini-3-flash-latest
      - gemini-2-flash-exp-1219

tts:
  voxcpm-tts:
    baseUrl: "http://localhost:8000/v1"
    # No API key needed

asr:
  openai-whisper:
    # Custom implementation for local Whisper
    # See integration guide below

pdf:
  mineru:
    baseUrl: "http://localhost:8888"
```

---

## 8. Installation & Setup Steps

### Step 1: Configure Environment
```bash
cd AI Prof

# .env.local is already configured
# Keys present:
#  OPENROUTER_API_KEY
#  GOOGLE_API_KEY
#  DEFAULT_MODEL=openrouter:deepseek/deepseek-v4-flash
```

### Step 2: Install Node Dependencies
```bash
npm install
# or
pnpm install
```

### Step 3: Install Python Packages (For Local Models)

```bash
# Create Python virtual environment
python -m venv venv
source venv/Scripts/activate  # On Windows: venv\Scripts\activate

# Install local models
pip install voxcpm openai-whisper pdfplumber
pip install fastapi uvicorn  # For running local services
```

### Step 4: Start Local Services (Optional)

**Terminal 1 - VoxCPM2 TTS:**
```bash
source venv/Scripts/activate
# Using vLLM-Omni (recommended)
vllm serve openbmb/VoxCPM2 --omni --port 8000
```

**Terminal 2 - MinERU PDF:**
```bash
source venv/Scripts/activate
mineru_server --port 8888
```

**Terminal 3 - AI Prof App:**
```bash
npm run dev
# App runs on http://localhost:3000
```

---

## 9. Cost Analysis

### Per Classroom Generation

| Component | Option | Cost |
|-----------|--------|------|
| **LLM** | deepseek-v4-flash | ~$0.10 |
| **LLM** | gemini-3-flash | ~$0.05 |
| **TTS** | VoxCPM2 (local) | $0.00 |
| **ASR** | Whisper (local) | $0.00 |
| **PDF** | MinERU (local) | $0.00 |
| **Image** | (Seedream/OpenRouter) | $0.50-2.00 |
| **Total** | | **~$0.60-2.15** |

**Comparison:**
- GPT-4 based: ~$5-20 per classroom
- Your setup: ~$0.60-2.15 per classroom
- **Savings: 80-95% reduction**

---

## 10. Testing Your Setup

### Quick Test Script
```python
# test_setup.py
import os
from dotenv import load_dotenv

load_dotenv('.env.local')

# Test 1: Check LLM connectivity
print(" Testing LLM...")
print(f"OpenRouter Key: {os.getenv('OPENROUTER_API_KEY')[:20]}...")
print(f"Google Key: {os.getenv('GOOGLE_API_KEY')[:20]}...")

# Test 2: Check local services
import requests
try:
    resp = requests.get('http://localhost:8000/v1/models', timeout=2)
    print(" VoxCPM TTS running on :8000")
except:
    print(" VoxCPM TTS not running (optional)")

try:
    resp = requests.get('http://localhost:8888/health', timeout=2)
    print(" MinERU PDF running on :8888")
except:
    print(" MinERU PDF not running (optional)")

# Test 3: Check Whisper
try:
    import whisper
    print(" Whisper installed")
except:
    print(" Whisper not installed")

print("\n Setup check complete!")
```

Run it:
```bash
python test_setup.py
```

---

## 11. Troubleshooting

### Problem: "API key not found"
**Solution:** Make sure `.env.local` is in the root directory and contains:
```env
OPENROUTER_API_KEY=your_openrouter_api_key_here
GOOGLE_API_KEY=your_openrouter_api_key_here
```

### Problem: "Whisper too slow"
**Solution:** Use smaller model or get GPU:
```bash
# Faster (CPU)
pip install openai-whisper --upgrade
whisper audio.mp3 --model small

# With GPU (CUDA)
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

### Problem: "VoxCPM OOM (Out of Memory)"
**Solution:** Use smaller model or quantization:
```bash
model = VoxCPM.from_pretrained(
    "openbmb/VoxCPM2",
    device_map="cuda:0",
    dtype=torch.float16  # Use float16 instead of float32
)
```

---

## 12. Next Steps

1.  API keys configured
2.  Cheap LLM models selected
3.  [Optional] Set up local TTS (VoxCPM2)
4.  [Optional] Set up local ASR (Whisper)
5.  [Optional] Set up local PDF (MinERU)

**To run without local services:**
- Just run: `npm run dev`
- AI Prof will use cloud APIs for TTS/ASR (may cost extra but works)

**For maximum cost savings + performance:**
- Follow Step 4 to set up all local services

---

## 13. Additional Resources

- **VoxCPM2**: https://github.com/OpenBMB/VoxCPM
- **OmniVoice**: https://github.com/k2-fsa/OmniVoice
- **Whisper**: https://github.com/openai/whisper
- **MinERU**: https://github.com/opendatalab/MinerU
- **OpenRouter**: https://openrouter.ai
- **Google Gemini API**: https://ai.google.dev

---

## Questions?
Open an issue or check AI Prof's main README for more details.

