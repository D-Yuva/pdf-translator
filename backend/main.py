import os
import shutil
import time
import requests
from typing import List, Optional
from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import uvicorn
import fitz  # PyMuPDF
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
import google.generativeai as genai
from google.api_core.exceptions import ResourceExhausted, NotFound
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), ".env"))

app = FastAPI()

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify the frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Key setup
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    print("✅ GEMINI_API_KEY loaded successfully.")
else:
    print("❌ WARNING: GEMINI_API_KEY not found in environment variables. Gemini features will fail.")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if GROQ_API_KEY:
    print("✅ GROQ_API_KEY loaded successfully.")
else:
    print("❌ WARNING: GROQ_API_KEY not found in environment variables. Groq features will fail.")

UPLOAD_DIR = "uploads"
PROCESSED_DIR = "processed"
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(PROCESSED_DIR, exist_ok=True)

OLLAMA_API_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "gpt-oss:20b"
GEMINI_MODEL = "gemini-2.0-flash-lite"
GROQ_MODEL = "moonshotai/kimi-k2-instruct-0905"
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

def query_ollama(prompt: str):
    """
    Sends a prompt to the local Ollama instance and returns the generated text.
    """
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False
    }
    try:
        response = requests.post(OLLAMA_API_URL, json=payload)
        response.raise_for_status()
        data = response.json()
        return data.get("response", "")
    except requests.exceptions.ConnectionError:
        raise HTTPException(status_code=503, detail="Could not connect to Ollama. Is it running at http://localhost:11434 ?")
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=500, detail=f"Ollama API error: {str(e)}")

def query_gemini(prompt: str):
    """
    Sends a prompt to Google Gemini API.
    """
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="Gemini API Key not configured")
    
    try:
        model = genai.GenerativeModel(GEMINI_MODEL)
        response = model.generate_content(prompt)
        return response.text
    except ResourceExhausted:
         raise HTTPException(status_code=429, detail="Gemini API Quota Exceeded. Try switching to Ollama or wait.")
    except Exception as e:
         raise HTTPException(status_code=500, detail=f"Gemini API Error: {str(e)}")

def query_groq(prompt: str):
    """
    Sends a prompt to Groq API.
    """
    if not GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="Groq API Key not configured")
    
    # Debug: Print key prefix to verify loading (len check)
    print(f"DEBUG: Groq Key Loaded (Length: {len(GROQ_API_KEY)})", flush=True)
    
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": GROQ_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.7
    }
    
    print(f"DEBUG: Sending Groq Request... Prompt Len: {len(prompt)}", flush=True)
    
    try:
        response = requests.post(GROQ_API_URL, json=payload, headers=headers)
        if response.status_code != 200:
            print(f"GROQ ERROR BODY: {response.text}", flush=True)
        response.raise_for_status()
        data = response.json()
        return data['choices'][0]['message']['content']
    except requests.exceptions.RequestException as e:
        # Include response text in the exception detail for frontend visibility if possible
        error_detail = f"Groq API Error: {str(e)}"
        if 'response' in locals() and response.text:
             error_detail += f" | Body: {response.text}"
        raise HTTPException(status_code=500, detail=error_detail)

def generate_response(provider: str, prompt: str):
    if provider == "gemini":
        return query_gemini(prompt)
    elif provider == "groq":
        return query_groq(prompt)
    else:
        return query_ollama(prompt)

@app.get("/")
async def root():
    return {"message": "PDF Translator API is running (Ollama + Gemini)"}

@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    return {"filename": file.filename, "message": "File uploaded successfully"}

@app.get("/files/{filename}")
async def get_file(filename: str):
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
         file_path = os.path.join(PROCESSED_DIR, filename)
         if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)

def extract_text_from_pdf(pdf_path):
    doc = fitz.open(pdf_path)
    text = ""
    for page in doc:
        text += page.get_text()
    return text

import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer

# Initialize Vector Store
chroma_client = chromadb.Client(Settings(persist_directory="chroma_db", is_persistent=True))
embedding_model = SentenceTransformer('all-MiniLM-L6-v2')

def get_file_collection(filename: str):
    """
    Get or create a ChromaDB collection for a specific file.
    collection name must be alphanumeric, so we sanitize filename.
    """
    sanitized_name = "".join([c if c.isalnum() else "_" for c in filename])
    # Chroma collection names must be shortish and valid
    sanitized_name = sanitized_name[:60]
    return chroma_client.get_or_create_collection(name=sanitized_name)

def index_pdf_if_needed(filename: str, file_path: str):
    """
    Checks if PDF is indexed. If not, splits and indexes it.
    """
    collection = get_file_collection(filename)
    
    if collection.count() > 0:
        print(f"DEBUG: File {filename} already indexed ({collection.count()} chunks).")
        return collection

    print(f"DEBUG: Indexing {filename}...")
    text = extract_text_from_pdf(file_path)
    
    # Use smaller chunks for RAG (e.g., 1000 chars) for better context precision
    chunks = split_text_into_chunks(text, max_chars=1000)
    
    ids = [f"chunk_{i}" for i in range(len(chunks))]
    embeddings = embedding_model.encode(chunks).tolist()
    
    collection.add(
        documents=chunks,
        embeddings=embeddings,
        ids=ids
    )
    print(f"DEBUG: Indexed {len(chunks)} chunks for {filename}.")
    return collection

@app.post("/chat")
def chat_with_pdf(filename: str = Form(...), prompt: str = Form(...), provider: str = Form("ollama")):
    print(f"DEBUG: Chat Request - Provider: {provider}, Filename: {filename}")
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    
    try:
        # RAG Logic
        collection = index_pdf_if_needed(filename, file_path)
        
        # Generate query embedding
        query_embedding = embedding_model.encode([prompt]).tolist()
        
        # Retrieve top 5 relevant chunks
        results = collection.query(
            query_embeddings=query_embedding,
            n_results=5
        )
        
        retrieved_chunks = results['documents'][0]
        context_text = "\n\n".join(retrieved_chunks)
        
        print(f"DEBUG: Retrieved {len(retrieved_chunks)} chunks for context.")
        
        full_prompt = f"Use the following context to answer the user's question. If the answer is not in the context, say so.\n\nContext:\n{context_text}\n\nUser Question: {prompt}"
        
        response_text = generate_response(provider, full_prompt)
        return {"response": response_text}

    except Exception as e:
        print(f"ERROR in /chat: {str(e)}")
        raise e


def split_text_into_chunks(text: str, max_chars: int = 10000):
    """
    Splits text into chunks of roughly max_chars, trying to break at sentence endings.
    """
    chunks = []
    current_chunk = ""
    sentences = text.replace('\n', ' ').split('. ')
    
    for sentence in sentences:
        sentence = sentence.strip() + ". "
        if len(current_chunk) + len(sentence) > max_chars:
            if current_chunk:
                chunks.append(current_chunk)
                current_chunk = ""
            # If a single sentence is huge, we might still exceed max_chars, 
            # but we'll accept that edge case or strictly chop it. 
            # For simplicity, if new sentence > max_chars, just append it separate.
            if len(sentence) > max_chars:
                 chunks.append(sentence)
                 continue
        
        current_chunk += sentence
    
    if current_chunk:
        chunks.append(current_chunk)
    
    return chunks if chunks else [text]  # Fallback if empty

@app.post("/translate")
def translate_pdf(filename: str = Form(...), language: str = Form(...), provider: str = Form("ollama")):
    print(f"DEBUG: Translate Request - Provider: {provider}, Lang: {language}, Filename: {filename}")
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    
    text = extract_text_from_pdf(file_path)
    
    # Logic to split text into chunks
    # We use a safe limit: 12000 chars (approx 3-4k tokens) which fits most models (8k+ context).
    # Gemin/Groq can handle more, but consistently small chunks are safer and faster parallelizable (future).
    CHUNK_SIZE = 12000
    chunks = split_text_into_chunks(text, CHUNK_SIZE)
    
    print(f"DEBUG: Split text into {len(chunks)} chunks. Processing...")
    
    translate_prompt_template = "Translate the following text to {language}. Return only the translated text. Do not include any introductory or concluding remarks.\n\n{chunk}"
    
    full_translated_text = ""
    
    try:
        for i, chunk in enumerate(chunks):
            print(f"DEBUG: Translating chunk {i+1}/{len(chunks)}...")
            prompt = translate_prompt_template.format(language=language, chunk=chunk)
            response = generate_response(provider, prompt)
            full_translated_text += response + "\n\n"
            
            # Simple rate limit prevention
            if len(chunks) > 1:
                time.sleep(0.5)
                
    except Exception as e:
        print(f"ERROR in /translate: {str(e)}")
        raise e
    
    # Generate PDF
    output_filename = f"translated_{language}_{filename}"
    output_path = os.path.join(PROCESSED_DIR, output_filename)
    
    c = canvas.Canvas(output_path, pagesize=letter)
    width, height = letter
    text_object = c.beginText(40, height - 40)
    text_object.setFont("Helvetica", 12)
    
    # fast and loose text wrapping
    lines = full_translated_text.split('\n')
    for line in lines:
        if len(line) > 80:
             chunks = [line[i:i+80] for i in range(0, len(line), 80)]
             for chunk in chunks:
                 text_object.textLine(chunk)
        else:
            text_object.textLine(line)
            
        if text_object.getY() < 40:
            c.drawText(text_object)
            c.showPage()
            text_object = c.beginText(40, height - 40)
            text_object.setFont("Helvetica", 12)
            
    c.drawText(text_object)
    c.save()
    
    return {"original_filename": filename, "translated_filename": output_filename, "message": "Translation complete"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8080, reload=True)


