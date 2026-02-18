// ===== Document =====
export interface PDFDocument {
  id: string;
  filename: string;
  size: number;
  pages: number;
  createdAt: string;
  storagePath?: string;
  extractedText?: string | null;
  ocrDone?: boolean;
}

// ===== Annotations =====
export type AnnotationType =
  | 'highlight'
  | 'underline'
  | 'strikethrough'
  | 'textbox'
  | 'ink'
  | 'shape'
  | 'note'
  | 'signature'
  | 'redaction';

export type ShapeType = 'rectangle' | 'circle' | 'arrow' | 'line';

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AnnotationStyle {
  color: string;
  opacity: number;
  strokeWidth: number;
  fontSize?: number;
  fontFamily?: string;
  fillColor?: string;
}

export interface Annotation {
  id: string;
  type: AnnotationType;
  pageIndex: number;
  rect: Rect;
  rotation?: number;
  style: AnnotationStyle;
  content?: string;        // text content for textbox/note
  points?: Point[];        // for ink / shapes
  shapeType?: ShapeType;
  signatureData?: string;  // base64 image for signature
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

// ===== Tools =====
export type ToolType =
  | 'select'
  | 'hand'
  | 'highlight'
  | 'underline'
  | 'strikethrough'
  | 'textbox'
  | 'ink'
  | 'eraser'
  | 'shape'
  | 'note'
  | 'signature'
  | 'redaction';

// ===== Signature =====
export type SignatureType = 'drawn' | 'typed' | 'image';

export interface SignatureEntry {
  id: string;
  type: SignatureType;
  data: string;   // base64 PNG
  label?: string;
  createdAt: string;
}

// ===== AI Chat =====
export type AIChatMode = 'qa' | 'summary' | 'extract';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  mode?: AIChatMode;
  timestamp?: string;
}

// ===== App State =====
export interface AppState {
  currentTool: ToolType;
  currentShapeType: ShapeType;
  currentStyle: AnnotationStyle;
  zoom: number;
  rotation: number;
  currentPage: number;
  sidebarOpen: boolean;
  sidebarTab: 'pages' | 'annotations' | 'convert' | 'ai';
  darkMode: boolean;
}
