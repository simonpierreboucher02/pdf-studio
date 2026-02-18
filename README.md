<div align="center">

# PDF Studio

### The Modern, AI-Powered PDF Workspace

[![Built with React](https://img.shields.io/badge/Frontend-React_18-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Claude AI](https://img.shields.io/badge/AI_Agent-Claude_Sonnet_4.5-D97757?style=for-the-badge&logo=anthropic&logoColor=white)](https://anthropic.com)

[![Vite](https://img.shields.io/badge/Bundler-Vite_5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)](https://python.org)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white)](https://docker.com)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

[![Lines of Code](https://img.shields.io/badge/Lines_of_Code-7,370+-blue?style=flat-square)]()
[![Source Files](https://img.shields.io/badge/Source_Files-19-blue?style=flat-square)]()
[![API Endpoints](https://img.shields.io/badge/API_Endpoints-13-blue?style=flat-square)]()
[![Components](https://img.shields.io/badge/React_Components-8-blue?style=flat-square)]()

<br/>

<img src="https://img.shields.io/badge/PDF_Viewer-green?style=for-the-badge" alt=""/> <img src="https://img.shields.io/badge/Annotations-green?style=for-the-badge" alt=""/> <img src="https://img.shields.io/badge/Signatures-green?style=for-the-badge" alt=""/> <img src="https://img.shields.io/badge/OCR-green?style=for-the-badge" alt=""/> <img src="https://img.shields.io/badge/AI_Chat-green?style=for-the-badge" alt=""/> <img src="https://img.shields.io/badge/Export-green?style=for-the-badge" alt=""/>

---

**Read. Annotate. Sign. Convert. Ask AI.**

A full-featured, privacy-first PDF studio built with React, FastAPI, and Claude AI.
No cloud lock-in. No subscription. Your documents, your data.

[Getting Started](#-getting-started) | [Features](#-features) | [Architecture](#-architecture) | [Screenshots](#-screenshots) | [API Reference](#-api-reference)

</div>

---

## Features

<table>
<tr>
<td width="50%">

### PDF Viewer
- High-performance rendering via **PDF.js**
- Smooth zoom (25% to 500%), rotation, page thumbnails
- Full-text search across all pages
- Keyboard navigation & shortcuts
- Handles 200+ page documents

</td>
<td width="50%">

### Annotations
- **Highlight** / Underline / Strikethrough
- **Free text** boxes (font, size, color)
- **Ink drawing** with variable stroke + eraser
- **Shapes**: Rectangle, Circle, Arrow, Line
- **Sticky notes** with popup editor
- Normalized coordinates (zoom-stable)
- Full **undo/redo** stack

</td>
</tr>
<tr>
<td width="50%">

### Signatures
- **Draw** your signature on a pad
- **Type** your name (cursive rendering)
- **Import** a signature image (PNG/JPG)
- Signature **vault** (reusable, stored locally)
- Place, resize, and position on any page
- Anti-forgery safeguards built-in

</td>
<td width="50%">

### Conversion & OCR
- **PDF to TXT** (text extraction)
- **PDF to DOCX** (best-effort layout)
- **PDF to Images** (per-page PNG, zipped)
- **Automatic OCR** detection for scanned PDFs
- Powered by pdfplumber + Tesseract

</td>
</tr>
<tr>
<td colspan="2">

### AI Assistant (Claude Sonnet 4.5)
- **Q&A Mode** : Ask questions about your document with **page citations** (e.g., "p.12")
- **Summary Mode** : Generate multi-level summaries with key points
- **Extraction Mode** : Pull out tables, entities (names, dates, amounts), and structured outlines
- Conversation history preserved across exchanges
- Never hallucinates content absent from the document

</td>
</tr>
</table>

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18 + TypeScript + Vite 5 | UI framework & build tooling |
| **PDF Rendering** | PDF.js (`pdfjs-dist`) | High-fidelity PDF viewer |
| **PDF Export** | pdf-lib | Annotation flattening into PDF |
| **Drawing** | Canvas API + SVG | Ink, shapes, annotations overlay |
| **Signature** | signature_pad | Touch-friendly signature capture |
| **Icons** | Lucide React | Consistent icon system |
| **Backend** | Python FastAPI | REST API + file processing |
| **Text Extraction** | pdfplumber + pypdf | PDF parsing & text layer |
| **Conversion** | pdf2docx + Pillow | DOCX/Image export |
| **OCR** | Tesseract (via ocrmypdf) | Scanned document recognition |
| **AI** | Anthropic Claude Sonnet 4.5 | Document intelligence agent |
| **Deployment** | Docker Compose | One-command production deploy |

---

## Architecture

```
pdf-studio/
├── apps/
│   ├── web/                    # React + TypeScript + Vite
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── AIChat.tsx          # AI conversation panel
│   │   │   │   ├── ConvertPanel.tsx    # Conversion tools
│   │   │   │   ├── LandingScreen.tsx   # Drag & drop import
│   │   │   │   ├── PDFViewer.tsx       # Core viewer + annotations
│   │   │   │   ├── PropertiesBar.tsx   # Style controls
│   │   │   │   ├── SignatureModal.tsx  # Signature creation
│   │   │   │   ├── Sidebar.tsx         # Navigation panels
│   │   │   │   └── Toolbar.tsx         # Main toolbar
│   │   │   ├── hooks/
│   │   │   │   ├── useAnnotations.ts   # Annotation state + undo/redo
│   │   │   │   └── usePDF.ts           # PDF.js integration
│   │   │   ├── utils/
│   │   │   │   └── api.ts             # Backend API client
│   │   │   ├── types/
│   │   │   │   └── index.ts           # TypeScript interfaces
│   │   │   ├── styles/
│   │   │   │   └── global.css         # Design system + themes
│   │   │   └── App.tsx                # Main application
│   │   └── Dockerfile
│   │
│   └── api/                    # Python FastAPI
│       ├── main.py             # All endpoints (432 lines)
│       ├── requirements.txt
│       └── Dockerfile
│
├── packages/
│   └── shared/
│       └── types.ts            # Shared TypeScript types
│
├── docker-compose.yml
├── .env                        # Configuration
└── README.md
```

---

## API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | `GET` | Health check |
| `/api/upload` | `POST` | Upload PDF file |
| `/api/doc/:id` | `GET` | Get document metadata |
| `/api/doc/:id/file` | `GET` | Download original PDF |
| `/api/doc/:id/extract-text` | `POST` | Extract text (all pages) |
| `/api/doc/:id/convert/txt` | `POST` | Convert to plain text |
| `/api/doc/:id/convert/docx` | `POST` | Convert to DOCX |
| `/api/doc/:id/convert/images` | `POST` | Convert to PNG (zipped) |
| `/api/doc/:id/export/pdf` | `POST` | Export flattened PDF |
| `/api/doc/:id/ai/chat` | `POST` | AI chat (Q&A / Summary / Extract) |
| `/api/doc/:id/ai/stream` | `POST` | AI chat with SSE streaming |
| `/api/doc/:id/annotations` | `POST` | Save annotations |
| `/api/doc/:id/annotations` | `GET` | Load annotations |

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.11+
- **Tesseract OCR** (optional, for scanned PDFs)

### Quick Start (Development)

```bash
# Clone the repository
git clone https://github.com/simonpierreboucher02/pdf-studio.git
cd pdf-studio

# Start the backend
cd apps/api
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
# API running at http://localhost:8000

# Start the frontend (new terminal)
cd apps/web
npm install
npm run dev
# App running at http://localhost:5173
```

### Docker (Production)

```bash
docker-compose up --build
# App available at http://localhost:3000
```

### Environment Variables

Create a `.env` file at the project root:

```env
STORAGE_DIR=./data/tmp        # Temporary file storage
MAX_UPLOAD_MB=250              # Max upload size
TTL_HOURS=24                   # Auto-cleanup after N hours
CLAUDE_API_KEY=sk-ant-...      # Your Anthropic API key
CLAUDE_MODEL=claude-sonnet-4-5-20241022
```

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `V` | Select tool |
| `H` | Hand / pan |
| `L` | Highlight |
| `T` | Text box |
| `P` | Pen / ink |
| `N` | Sticky note |
| `E` | Eraser |
| `Ctrl+Z` | Undo |
| `Ctrl+Shift+Z` | Redo |
| `Ctrl+S` | Save annotations |

---

## Security & Privacy

- **Local-first** : PDF rendering and annotation happen entirely in the browser
- **Ephemeral storage** : Server files are auto-deleted after configurable TTL
- **No tracking** : Zero analytics, zero telemetry
- **API key isolation** : Claude API key never exposed to the frontend
- **Signature integrity** : Only your own signature can be added; no forgery tools

---

## Known Limitations

- PDF to DOCX conversion is **best-effort** (higher fidelity on native PDFs vs. scans)
- OCR requires Tesseract installed on the server
- Signatures are stored in browser localStorage (per-device)
- Maximum file size is configurable (default: 250 MB)

---

## Roadmap (V1)

- [ ] Split / Merge / Reorder / Delete pages
- [ ] PDF compression
- [ ] Redaction (irreversible blackout)
- [ ] Form field detection + creation
- [ ] Cryptographic signatures (PKCS#7)
- [ ] Version history + audit log
- [ ] Collaborative editing

---

<div align="center">

## Authors

**Simon-Pierre Boucher** — *Lead Developer*
[spbou4@protonmail.com](mailto:spbou4@protonmail.com) | [www.spboucher.ai](https://www.spboucher.ai)

**Claude Opus 4.6** — *AI Co-Developer*
[Anthropic](https://anthropic.com)

---

Built with passion and AI.

[![Made with Claude](https://img.shields.io/badge/Made_with-Claude_Code-D97757?style=for-the-badge&logo=anthropic&logoColor=white)](https://claude.ai/claude-code)

</div>
