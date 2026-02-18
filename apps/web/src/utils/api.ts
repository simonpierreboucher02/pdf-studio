const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function uploadPDF(file: File) {
  const form = new FormData();
  form.append('file', file);
  return request<{
    id: string;
    filename: string;
    size: number;
    pages: number;
    createdAt: string;
  }>('/upload', { method: 'POST', body: form });
}

export function getPDFFileURL(docId: string) {
  return `${API_BASE}/doc/${docId}/file`;
}

export async function extractText(docId: string) {
  return request<{
    docId: string;
    pages: { page: number; text: string }[];
    totalChars: number;
    isScanned: boolean;
  }>(`/doc/${docId}/extract-text`, { method: 'POST' });
}

export async function convertToTxt(docId: string) {
  const res = await fetch(`${API_BASE}/doc/${docId}/convert/txt`, { method: 'POST' });
  if (!res.ok) throw new Error('Conversion failed');
  const blob = await res.blob();
  return blob;
}

export async function convertToDocx(docId: string) {
  const res = await fetch(`${API_BASE}/doc/${docId}/convert/docx`, { method: 'POST' });
  if (!res.ok) throw new Error('DOCX conversion failed');
  return res.blob();
}

export async function convertToImages(docId: string) {
  const res = await fetch(`${API_BASE}/doc/${docId}/convert/images`, { method: 'POST' });
  if (!res.ok) throw new Error('Image conversion failed');
  return res.blob();
}

export async function aiChat(
  docId: string,
  message: string,
  mode: string,
  history: { role: string; content: string }[]
) {
  return request<{
    reply: string;
    mode: string;
    model: string;
    usage: { input_tokens: number; output_tokens: number };
  }>(`/doc/${docId}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, mode, history }),
  });
}

export async function aiChatStream(
  docId: string,
  message: string,
  mode: string,
  history: { role: string; content: string }[]
): Promise<ReadableStream<string>> {
  const res = await fetch(`${API_BASE}/doc/${docId}/ai/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, mode, history }),
  });
  if (!res.ok) throw new Error('AI stream failed');

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();

  return new ReadableStream({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) { controller.close(); return; }
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.text) controller.enqueue(data.text);
            if (data.done) controller.close();
            if (data.error) { controller.error(data.error); }
          } catch {}
        }
      }
    }
  });
}

export async function saveAnnotations(docId: string, annotations: any[]) {
  return request<{ saved: number }>(`/doc/${docId}/annotations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ annotations }),
  });
}

export async function loadAnnotations(docId: string) {
  return request<{ annotations: any[] }>(`/doc/${docId}/annotations`);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
