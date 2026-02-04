# 🌐 TranslatorAI: Intelligent PDF Translation & Chat

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-Local_AI-orange?style=for-the-badge)

**TranslatorAI** is a powerful, privacy-focused web application that bridges the gap between static documents and intelligent understanding. It combines unlimited PDF translation with a RAG-powered chat interface, allowing users to interact with their documents using state-of-the-art LLMs—both locally and in the cloud.

---

## 🚀 Key Features

### 📄 Unlimited PDF Translation
- **Smart Chunking**: Breaks down large PDFs into manageable segments, bypassing token limits.
- **Side-by-Side Comparison**: View the original document and the translated version simultaneously in a split-screen interface.
- **Multi-Language Support**: Instantly translate documents into Spanish, French, German, Hindi, Chinese, and more.

### 💬 RAG-Powered Chat (Retrieval-Augmented Generation)
- **Full-Context Awareness**: Uses **ChromaDB** and **SentenceTransformers** to index your entire document.
- **Precision Answers**: Retrieves the exact context needed to answer questions from 100+ page manuals.
- **Rich Markdown Support**: Chat responses feature syntax highlighting for code, JSON formatting, and rich text.
- **Persistent History**: Your conversation is saved automatically so you never lose context.

### 🤖 Multi-Model Freedom
Switch instantly between providers based on your needs:
- **🦙 Ollama (Local)**: Run open-weights models (like `llama3`, `mistral`) entirely offline for maximum privacy.
- **✨ Gemini (Cloud)**: Leverage Google's multimodal flash models for speed and large context.
- **⚡ Groq (Cloud)**: Experience near-instant inference speeds with `llama3-70b` on Groq's LPUs.

### 🎨 Modern Glassmorphism UI
- Built with **React** and **Tailwind CSS v4**.
- Features a premium dark-mode aesthetic with blurred glass panels, smooth gradients, and fluid animations.

---

## 🛠️ Tech Stack

- **Frontend**: React (Vite), Tailwind CSS v4, Axios, React Markdown
- **Backend**: FastAPI, Python 3.12
- **AI/ML**: 
    - **LangChain / RAG**: ChromaDB, SentenceTransformers (`all-MiniLM-L6-v2`)
    - **PDF Processing**: PyMuPDF (`fitz`), ReportLab
- **Integrations**: Ollama API, Google Gemini API, Groq API

---

## 📦 Installation

### Prerequisites
- Node.js & npm
- Python 3.10+
- [Ollama](https://ollama.com/) (for local models)

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/TranslatorAI.git
cd TranslatorAI
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `backend/`:
```env
GEMINI_API_KEY=your_gemini_key
GROQ_API_KEY=your_groq_key
```

Run the server:
```bash
python main.py
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173` and start breaking language barriers! 🌍
