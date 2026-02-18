import { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;

export function usePDF() {
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPDF = useCallback(async (source: string | ArrayBuffer) => {
    setLoading(true);
    setError(null);
    try {
      const loadingTask = pdfjsLib.getDocument(
        typeof source === 'string' ? { url: source } : { data: source }
      );
      const doc = await loadingTask.promise;
      setPdfDoc(doc);
      setPageCount(doc.numPages);
      return doc;
    } catch (e: any) {
      setError(e.message || 'Failed to load PDF');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const renderPage = useCallback(async (
    doc: pdfjsLib.PDFDocumentProxy,
    pageNum: number,
    canvas: HTMLCanvasElement,
    scale: number = 1.5,
    rotation: number = 0
  ) => {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale, rotation });
    const ctx = canvas.getContext('2d')!;

    canvas.width = viewport.width;
    canvas.height = viewport.height;
    canvas.style.width = viewport.width + 'px';
    canvas.style.height = viewport.height + 'px';

    await page.render({ canvasContext: ctx, viewport }).promise;
    return { width: viewport.width, height: viewport.height };
  }, []);

  const renderThumbnail = useCallback(async (
    doc: pdfjsLib.PDFDocumentProxy,
    pageNum: number,
    canvas: HTMLCanvasElement,
    width: number = 150
  ) => {
    const page = await doc.getPage(pageNum);
    const unscaledViewport = page.getViewport({ scale: 1 });
    const scale = width / unscaledViewport.width;
    const viewport = page.getViewport({ scale });
    const ctx = canvas.getContext('2d')!;

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({ canvasContext: ctx, viewport }).promise;
  }, []);

  const searchText = useCallback(async (
    doc: pdfjsLib.PDFDocumentProxy,
    query: string
  ): Promise<{ page: number; matches: number }[]> => {
    if (!query.trim()) return [];
    const results: { page: number; matches: number }[] = [];
    const q = query.toLowerCase();

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map((item: any) => item.str).join(' ').toLowerCase();
      const matches = text.split(q).length - 1;
      if (matches > 0) results.push({ page: i, matches });
    }
    return results;
  }, []);

  return { pdfDoc, pageCount, loading, error, loadPDF, renderPage, renderThumbnail, searchText };
}
