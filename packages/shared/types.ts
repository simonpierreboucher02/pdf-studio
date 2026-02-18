// Shared types between frontend and backend

export interface DocumentMeta {
  id: string;
  filename: string;
  size: number;
  pages: number;
  createdAt: string;
  extractedText?: string | null;
  ocrDone?: boolean;
}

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
  content?: string;
  points?: Point[];
  shapeType?: ShapeType;
  signatureData?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type AIChatMode = 'qa' | 'summary' | 'extract';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  mode?: AIChatMode;
}

export interface AIResponse {
  reply: string;
  mode: string;
  model: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
}
