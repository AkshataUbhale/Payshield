# Payshield Setup Guide for a New System

## Prerequisites

| Tool | Version | Install Link |
|------|---------|--------------|
| Node.js | >= 18 | https://nodejs.org |
| Python | >= 3.10 | https://python.org |
| Rust & Cargo | latest | https://rustup.rs |
| Solana CLI | >= 1.16 | https://docs.solana.com/cli/install |
| Ollama | latest | https://ollama.com |
| Git | latest | https://git-scm.com |

## Step 1 - Clone the Repository

git clone https://github.com/AkshataUbhale/Payshield.git
cd Payshield

## Step 2 - Backend

cd backend && npm install && cd ..

## Step 3 - Frontend

cd frontend && npm install && cd ..

## Step 4 - AI Assistant

cd "Ai Assistant " && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt && cd ..

## Step 5 - ML Payment Split

cd ml-payment-split && python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && cd ..

## Step 6 - Pull Ollama LLM

ollama pull llama2:7b-chat

## Step 7 - Run Everything

npm run dev:all
