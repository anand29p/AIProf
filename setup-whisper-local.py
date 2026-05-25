#!/usr/bin/env python3
"""
Local Whisper ASR Server for AI Prof
Run this script to enable local speech-to-text without API costs.

Installation:
    pip install openai-whisper fastapi uvicorn

Usage:
    python setup-whisper-local.py
    
    Then configure AI Prof:
    - Add to server-providers.yml:
      asr:
        openai-whisper:
          baseUrl: "http://localhost:8002"

API Endpoint:
    POST /v1/audio/transcriptions
    Params: file (audio file), model (optional, default: large-v3)
    Returns: JSON with "text" field
"""

import os
import sys
import argparse
from pathlib import Path

try:
    import whisper
    from fastapi import FastAPI, UploadFile, File, Form
    from fastapi.responses import JSONResponse
    import uvicorn
    import torch
    import numpy as np
except ImportError:
    print("âŒ Missing dependencies. Install with:")
    print("   pip install openai-whisper fastapi uvicorn torch")
    print("   (GPU support: pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118)")
    sys.exit(1)

# Create FastAPI app
app = FastAPI(title="Whisper ASR Server", version="1.0")

# Global model cache
_models = {}

def get_device():
    """Detect available device (CUDA > MPS > CPU)"""
    if torch.cuda.is_available():
        device = "cuda"
        print(f"ðŸŽ¯ Using CUDA (GPU): {torch.cuda.get_device_name()}")
    elif torch.backends.mps.is_available():
        device = "mps"
        print("ðŸŽ¯ Using Metal Performance Shaders (Apple Silicon)")
    else:
        device = "cpu"
        print("âš ï¸  Using CPU (slow). For GPU, install: pip install torch --index-url https://download.pytorch.org/whl/cu118")
    return device

def load_model(model_name: str, device: str = None):
    """Load Whisper model (cached)"""
    if model_name not in _models:
        if device is None:
            device = get_device()
        print(f"ðŸ“¥ Loading Whisper model: {model_name}...")
        _models[model_name] = whisper.load_model(model_name, device=device)
        print(f"âœ… Model loaded: {model_name}")
    return _models[model_name]

@app.post("/v1/audio/transcriptions")
async def transcribe(
    file: UploadFile = File(...),
    model: str = Form("large-v3"),
    language: str = Form(None),
    prompt: str = Form(None),
    response_format: str = Form("json"),
    temperature: float = Form(0),
):
    """
    Transcribe audio file to text (OpenAI-compatible endpoint)
    
    Parameters:
        file: Audio file (MP3, MP4, MPEG, MPGA, M4A, WAV, WEBM, OGG)
        model: Whisper model (tiny, base, small, medium, large, large-v3)
        language: Language code (e.g., 'en', 'zh', 'es') - auto-detect if None
        prompt: Optional prompt to guide recognition
        response_format: 'json', 'text', 'vtt', 'srt', 'verbose_json'
        temperature: Sampling temperature (0-1)
    """
    try:
        device = get_device()
        whisper_model = load_model(model, device)
        
        # Read audio file to temporary location
        contents = await file.read()
        temp_path = f"/tmp/{file.filename}"
        
        # Create temp dir if needed
        os.makedirs("/tmp", exist_ok=True)
        
        with open(temp_path, "wb") as f:
            f.write(contents)
        
        # Transcribe
        print(f"ðŸŽ¤ Transcribing: {file.filename}")
        result = whisper_model.transcribe(
            temp_path,
            language=language,
            prompt=prompt,
            temperature=temperature,
        )
        
        # Clean up
        os.remove(temp_path)
        
        # Format response
        if response_format == "text":
            return result["text"]
        elif response_format == "vtt":
            return format_timestamp_vtt(result)
        elif response_format == "srt":
            return format_timestamp_srt(result)
        elif response_format == "verbose_json":
            return JSONResponse(result)
        else:  # json
            return JSONResponse({"text": result["text"]})
    
    except Exception as e:
        print(f"âŒ Error: {e}")
        return JSONResponse(
            {"error": str(e)},
            status_code=500
        )

@app.get("/v1/models")
async def list_models():
    """List available Whisper models"""
    models = [
        "tiny",        # ~39M  - Very fast, lower accuracy
        "base",        # ~74M  - Fast, good accuracy
        "small",       # ~244M - Balanced
        "medium",      # ~769M - High accuracy
        "large",       # ~1.5B - Very high accuracy
        "large-v3",    # ~1.5B - Latest version (recommended)
    ]
    return {
        "object": "list",
        "data": [{"id": m, "object": "model"} for m in models]
    }

@app.get("/health")
async def health():
    """Health check"""
    return {"status": "ok", "service": "whisper-asr"}

def format_timestamp_vtt(result):
    """Format result as WebVTT"""
    output = "WEBVTT\n\n"
    for segment in result.get("segments", []):
        start = format_time_vtt(segment["start"])
        end = format_time_vtt(segment["end"])
        output += f"{start} --> {end}\n{segment['text']}\n\n"
    return output

def format_timestamp_srt(result):
    """Format result as SRT"""
    output = ""
    for i, segment in enumerate(result.get("segments", []), 1):
        start = format_time_srt(segment["start"])
        end = format_time_srt(segment["end"])
        output += f"{i}\n{start} --> {end}\n{segment['text']}\n\n"
    return output

def format_time_vtt(seconds):
    """Format time for VTT: HH:MM:SS.mmm"""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds % 1) * 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}.{millis:03d}"

def format_time_srt(seconds):
    """Format time for SRT: HH:MM:SS,mmm"""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds % 1) * 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"

def main():
    parser = argparse.ArgumentParser(description="Run local Whisper ASR server")
    parser.add_argument("--host", default="0.0.0.0", help="Host to bind to")
    parser.add_argument("--port", type=int, default=8002, help="Port to bind to")
    parser.add_argument("--reload", action="store_true", help="Enable hot reload")
    parser.add_argument("--preload-model", default="large-v3", help="Preload model on startup")
    
    args = parser.parse_args()
    
    print("="*60)
    print("ðŸŽ¤ Whisper ASR Server")
    print("="*60)
    print(f"ðŸ“¡ Starting on http://{args.host}:{args.port}")
    print(f"ðŸ“ Pre-loading model: {args.preload_model}")
    print()
    
    # Preload model
    try:
        load_model(args.preload_model)
    except Exception as e:
        print(f"âŒ Failed to preload model: {e}")
        return
    
    print()
    print("âœ… Server ready! Send audio files to:")
    print(f"   curl -X POST http://localhost:{args.port}/v1/audio/transcriptions \\")
    print(f"     -F 'file=@audio.mp3' \\")
    print(f"     -F 'model={args.preload_model}'")
    print()
    print("ðŸ“– Documentation:")
    print(f"   http://localhost:{args.port}/docs")
    print()
    
    # Start server
    uvicorn.run(
        app,
        host=args.host,
        port=args.port,
        reload=args.reload,
    )

if __name__ == "__main__":
    main()

