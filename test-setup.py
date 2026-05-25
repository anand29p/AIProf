#!/usr/bin/env python3
"""
Setup Verification Script for AI Prof
Tests all configured providers and local services.

Run: python test-setup.py
"""

import os
import sys
from pathlib import Path
from dotenv import load_dotenv
import socket
from urllib.parse import urlparse

# Load environment
load_dotenv('.env.local')

print("="*70)
print("ðŸ§ª AI Prof Setup Verification")
print("="*70)
print()

# Colors
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
RESET = '\033[0m'

def check(condition, success_msg, failure_msg):
    """Print check result"""
    if condition:
        print(f"{GREEN}âœ… {success_msg}{RESET}")
        return True
    else:
        print(f"{RED}âŒ {failure_msg}{RESET}")
        return False

def check_port(host, port, service_name):
    """Check if a service is running on port"""
    try:
        sock = socket.create_connection((host, port), timeout=2)
        sock.close()
        print(f"{GREEN}âœ… {service_name} is running on {host}:{port}{RESET}")
        return True
    except:
        print(f"{YELLOW}âš ï¸  {service_name} not running on {host}:{port} (optional){RESET}")
        return False

def check_api_key(env_var, name):
    """Check if API key is set"""
    key = os.getenv(env_var)
    if key and len(key) > 0:
        masked = key[:10] + "..." + key[-4:]
        print(f"{GREEN}âœ… {name} API key found: {masked}{RESET}")
        return True
    else:
        print(f"{RED}âŒ {name} API key not found or empty{RESET}")
        return False

# --- Test 1: Environment Variables ---

print("ðŸ“‹ Environment Variables")
print("-" * 70)

api_keys_ok = 0
api_keys_ok += check_api_key('OPENROUTER_API_KEY', 'OpenRouter')
api_keys_ok += check_api_key('GOOGLE_API_KEY', 'Google Gemini')

default_model = os.getenv('DEFAULT_MODEL')
if default_model:
    print(f"{GREEN}âœ… Default model set: {default_model}{RESET}")
else:
    print(f"{YELLOW}âš ï¸  No default model set (optional){RESET}")

print()

# --- Test 2: Local Services ---

print("ðŸ”Œ Local Services (Optional)")
print("-" * 70)

services_ok = 0
services_ok += check_port('localhost', 8000, 'VoxCPM2 TTS')
services_ok += check_port('localhost', 8001, 'OmniVoice TTS')
services_ok += check_port('localhost', 8002, 'Whisper ASR')
services_ok += check_port('localhost', 8888, 'MinERU PDF Parser')

print()

# --- Test 3: Python Packages ---

print("ðŸ“¦ Python Packages")
print("-" * 70)

packages_ok = 0

# FastAPI & Uvicorn
try:
    import fastapi
    import uvicorn
    print(f"{GREEN}âœ… FastAPI & Uvicorn installed{RESET}")
    packages_ok += 1
except ImportError as e:
    print(f"{YELLOW}âš ï¸  FastAPI/Uvicorn not installed: pip install fastapi uvicorn{RESET}")

# Whisper
try:
    import whisper
    print(f"{GREEN}âœ… OpenAI Whisper installed{RESET}")
    packages_ok += 1
except ImportError:
    print(f"{YELLOW}âš ï¸  Whisper not installed: pip install openai-whisper{RESET}")

# VoxCPM
try:
    import voxcpm
    print(f"{GREEN}âœ… VoxCPM installed{RESET}")
    packages_ok += 1
except ImportError:
    print(f"{YELLOW}âš ï¸  VoxCPM not installed: pip install voxcpm{RESET}")

# PDFPlumber
try:
    import pdfplumber
    print(f"{GREEN}âœ… PDFPlumber installed{RESET}")
    packages_ok += 1
except ImportError:
    print(f"{YELLOW}âš ï¸  PDFPlumber not installed: pip install pdfplumber{RESET}")

# PyTorch
try:
    import torch
    device = 'cuda' if torch.cuda.is_available() else ('mps' if torch.backends.mps.is_available() else 'cpu')
    if device == 'cuda':
        gpu_name = torch.cuda.get_device_name()
        print(f"{GREEN}âœ… PyTorch with CUDA (GPU): {gpu_name}{RESET}")
    else:
        print(f"{GREEN}âœ… PyTorch installed (CPU mode){RESET}")
    packages_ok += 1
except ImportError:
    print(f"{YELLOW}âš ï¸  PyTorch not installed: pip install torch{RESET}")

print()

# --- Test 4: Configuration Files ---

print("ðŸ“„ Configuration Files")
print("-" * 70)

env_exists = Path('.env.local').exists()
check(env_exists, '.env.local file found', '.env.local not found (required)')

provider_example = Path('server-providers.yml.example').exists()
check(provider_example, 'server-providers.yml.example found', 'server-providers.yml.example not found')

setup_guide = Path('SETUP_GUIDE.md').exists()
check(setup_guide, 'SETUP_GUIDE.md found', 'SETUP_GUIDE.md not found')

print()

# --- Summary ---

print("="*70)
print("ðŸ“Š Summary")
print("="*70)
print()

total_checks = 2 + 4 + packages_ok + 3

if api_keys_ok >= 1:
    print(f"{GREEN}âœ… API Keys:{RESET} At least one provider configured")
else:
    print(f"{RED}âŒ API Keys:{RESET} No providers configured (required)")

if services_ok > 0:
    print(f"{GREEN}âœ… Local Services:{RESET} {services_ok} services running")
else:
    print(f"{YELLOW}âš ï¸  Local Services:{RESET} No local services running (optional for now)")

if packages_ok > 0:
    print(f"{GREEN}âœ… Python Packages:{RESET} {packages_ok} optional packages installed")
else:
    print(f"{YELLOW}âš ï¸  Python Packages:{RESET} Install optional packages for local models")

print()
print("="*70)
print()

# --- Recommendations ---

print("ðŸŽ¯ Recommendations")
print("-" * 70)

recommendations = []

if api_keys_ok == 0:
    recommendations.append("1. Add API keys to .env.local (OpenRouter and/or Google Gemini)")

if not Path('server-providers.yml').exists():
    recommendations.append("2. [Optional] Copy server-providers.yml.example to server-providers.yml for advanced config")

if packages_ok < 3:
    recommendations.append("3. [Optional] Install local models: pip install voxcpm openai-whisper pdfplumber")

if services_ok == 0:
    recommendations.append("4. [Optional] Start local services for cost savings:")
    recommendations.append("   - VoxCPM2 TTS: vllm serve openbmb/VoxCPM2 --omni --port 8000")
    recommendations.append("   - Whisper ASR: python setup-whisper-local.py")
    recommendations.append("   - MinERU PDF: mineru_server --port 8888")

recommendations.append("5. Read SETUP_GUIDE.md for detailed instructions")

for rec in recommendations:
    print(f"   {rec}")

print()
print("="*70)
print()

# --- Ready to Run ---

if api_keys_ok >= 1 and env_exists:
    print(f"{GREEN}âœ… Ready to run AI Prof!{RESET}")
    print()
    print("Start the app with:")
    print("  npm run dev")
    print()
    print("Or with local services:")
    print("  # Terminal 1:")
    print("  vllm serve openbmb/VoxCPM2 --omni --port 8000")
    print("  ")
    print("  # Terminal 2:")
    print("  python setup-whisper-local.py")
    print("  ")
    print("  # Terminal 3:")
    print("  npm run dev")
else:
    print(f"{RED}âš ï¸  Setup incomplete{RESET}")
    print()
    print("Missing requirements:")
    if api_keys_ok == 0:
        print("  - API keys (add to .env.local)")
    if not env_exists:
        print("  - .env.local file")

print()

