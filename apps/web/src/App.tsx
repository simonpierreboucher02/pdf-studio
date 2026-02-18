import React, { useState, useCallback, useEffect } from 'react';
import { PDFDocument as PDFLibDocument } from 'pdf-lib';
import LandingScreen from './components/LandingScreen';
import Toolbar from './components/Toolbar';
import PDFViewer from './components/PDFViewer';
import Sidebar from './components/Sidebar';
import PropertiesBar from './components/PropertiesBar';
import SignatureModal from './components/SignatureModal';
import { usePDF } from './hooks/usePDF';
import { useAnnotations } from './hooks/useAnnotations';
import {
  AppState, ToolType, ShapeType, AnnotationStyle,
  SignatureEntry, Annotation
} from './types';
import { uploadPDF, getPDFFileURL, saveAnnotations, loadAnnotations, downloadBlob } from './utils/api';

const DEFAULT_STYLE: AnnotationStyle = {
  color: '#FFEB3B',
  opacity: 0.4,
  strokeWidth: 3,
  fontSize: 14,
  fontFamily: 'sans-serif',
};

export default function App() {
  const { pdfDoc, pageCount, loading: pdfLoading, error: pdfError, loadPDF, searchText } = usePDF();
  const {
    annotations, setAnnotations,
    addAnnotation, updateAnnotation, deleteAnnotation,
    getPageAnnotations, undo, redo, canUndo, canRedo,
  } = useAnnotations();

  const [docId, setDocId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [state, setState] = useState<AppState>({
    currentTool: 'select',
    currentShapeType: 'rectangle',
    currentStyle: DEFAULT_STYLE,
    zoom: 1.2,
    rotation: 0,
    currentPage: 1,
    sidebarOpen: true,
    sidebarTab: 'pages',
    darkMode: false,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(0);
  const [showSignature, setShowSignature] = useState(false);
  const [savedSignatures, setSavedSignatures] = useState<SignatureEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('pdf-studio-signatures') || '[]');
    } catch { return []; }
  });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Dark mode
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.darkMode ? 'dark' : 'light');
  }, [state.darkMode]);

  // Save signatures to localStorage
  useEffect(() => {
    localStorage.setItem('pdf-studio-signatures', JSON.stringify(savedSignatures));
  }, [savedSignatures]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      if (mod && e.key === 'z' && e.shiftKey) { e.preventDefault(); redo(); }
      if (mod && e.key === 'y') { e.preventDefault(); redo(); }
      if (mod && e.key === 's') { e.preventDefault(); handleSave(); }
      if (e.key === 'v') set('select');
      if (e.key === 'h') set('hand');
      if (e.key === 'l') set('highlight');
      if (e.key === 't') set('textbox');
      if (e.key === 'p') set('ink');
      if (e.key === 'n') set('note');
      if (e.key === 'e') set('eraser');
    };
    function set(tool: ToolType) { setState(s => ({ ...s, currentTool: tool })); }
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [undo, redo]);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // File upload
  const handleFilesSelected = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setUploading(true);
    try {
      // Upload to backend
      const doc = await uploadPDF(file);
      setDocId(doc.id);

      // Load into viewer
      const url = getPDFFileURL(doc.id);
      await loadPDF(url);

      // Load saved annotations
      try {
        const saved = await loadAnnotations(doc.id);
        if (saved.annotations?.length) {
          setAnnotations(saved.annotations);
        }
      } catch {}

      showToast(`${doc.filename} chargé (${doc.pages} pages)`);
    } catch (e: any) {
      showToast(e.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  // Save annotations
  const handleSave = async () => {
    if (!docId) return;
    try {
      await saveAnnotations(docId, annotations);
      showToast('Annotations sauvegardées');
    } catch (e: any) {
      showToast(e.message, 'error');
    }
  };

  // Export flattened PDF
  const handleExport = async () => {
    if (!pdfDoc || !docId) return;
    try {
      // Fetch original PDF bytes
      const url = getPDFFileURL(docId);
      const response = await fetch(url);
      const pdfBytes = await response.arrayBuffer();

      // Load with pdf-lib
      const libDoc = await PDFLibDocument.load(pdfBytes);
      const pages = libDoc.getPages();

      // Draw annotations onto pages
      for (const ann of annotations) {
        if (ann.pageIndex >= pages.length) continue;
        const page = pages[ann.pageIndex];
        const { width, height } = page.getSize();

        const x = ann.rect.x * width;
        const y = height - (ann.rect.y * height) - (ann.rect.height * height);
        const w = ann.rect.width * width;
        const h = ann.rect.height * height;

        const hexToRgb = (hex: string) => {
          const r = parseInt(hex.slice(1, 3), 16) / 255;
          const g = parseInt(hex.slice(3, 5), 16) / 255;
          const b = parseInt(hex.slice(5, 7), 16) / 255;
          return { r, g, b };
        };

        const { rgb } = await import('pdf-lib');
        const color = hexToRgb(ann.style.color);

        switch (ann.type) {
          case 'highlight':
            page.drawRectangle({
              x, y, width: w, height: h,
              color: rgb(color.r, color.g, color.b),
              opacity: ann.style.opacity,
            });
            break;
          case 'textbox':
            if (ann.content) {
              const { StandardFonts } = await import('pdf-lib');
              const font = await libDoc.embedFont(StandardFonts.Helvetica);
              page.drawText(ann.content, {
                x, y: y + h - (ann.style.fontSize || 14),
                size: ann.style.fontSize || 14,
                font,
                color: rgb(color.r, color.g, color.b),
              });
            }
            break;
          case 'shape':
            if (ann.shapeType === 'rectangle') {
              page.drawRectangle({
                x, y, width: w, height: h,
                borderColor: rgb(color.r, color.g, color.b),
                borderWidth: ann.style.strokeWidth,
                color: ann.style.fillColor ? (() => {
                  const fc = hexToRgb(ann.style.fillColor!);
                  return rgb(fc.r, fc.g, fc.b);
                })() : undefined,
                opacity: ann.style.opacity,
              });
            } else if (ann.shapeType === 'circle') {
              page.drawEllipse({
                x: x + w / 2, y: y + h / 2,
                xScale: w / 2, yScale: h / 2,
                borderColor: rgb(color.r, color.g, color.b),
                borderWidth: ann.style.strokeWidth,
                opacity: ann.style.opacity,
              });
            }
            break;
          case 'ink':
            if (ann.points && ann.points.length >= 2) {
              const svgPath = ann.points.map((p, i) => {
                const px = p.x * width;
                const py = height - p.y * height;
                return `${i === 0 ? 'M' : 'L'} ${px},${py}`;
              }).join(' ');
              page.drawSvgPath(svgPath, {
                borderColor: rgb(color.r, color.g, color.b),
                borderWidth: ann.style.strokeWidth,
                opacity: ann.style.opacity,
              });
            }
            break;
          case 'signature':
            if (ann.signatureData) {
              try {
                const imgData = ann.signatureData.split(',')[1];
                const imgBytes = Uint8Array.from(atob(imgData), c => c.charCodeAt(0));
                const embeddedImg = ann.signatureData.includes('image/png')
                  ? await libDoc.embedPng(imgBytes)
                  : await libDoc.embedJpg(imgBytes);
                page.drawImage(embeddedImg, { x, y, width: w, height: h });
              } catch (e) {
                console.error('Failed to embed signature', e);
              }
            }
            break;
        }
      }

      const exportedBytes = await libDoc.save();
      const blob = new Blob([exportedBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      downloadBlob(blob, 'document_annoté.pdf');
      showToast('PDF exporté avec succès');
    } catch (e: any) {
      console.error('Export error', e);
      showToast(`Export échoué: ${e.message}`, 'error');
    }
  };

  // Search
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!pdfDoc || !query.trim()) { setSearchResults(0); return; }
    const results = await searchText(pdfDoc, query);
    const total = results.reduce((sum, r) => sum + r.matches, 0);
    setSearchResults(total);
    if (results.length > 0) {
      setState(s => ({ ...s, currentPage: results[0].page }));
    }
  };

  // Signature
  const handleSignatureRequest = () => setShowSignature(true);

  const handleSignatureSelect = (signatureData: string) => {
    // Place signature in center of current page
    addAnnotation('signature', state.currentPage - 1, {
      x: 0.3, y: 0.7, width: 0.3, height: 0.1,
    }, state.currentStyle, { signatureData });
    setShowSignature(false);
    showToast('Signature ajoutée');
  };

  return (
    <div className="app-layout">
      <Toolbar
        state={state}
        onToolChange={tool => setState(s => ({ ...s, currentTool: tool }))}
        onShapeChange={shape => setState(s => ({ ...s, currentShapeType: shape }))}
        onZoomIn={() => setState(s => ({ ...s, zoom: Math.min(s.zoom + 0.25, 5) }))}
        onZoomOut={() => setState(s => ({ ...s, zoom: Math.max(s.zoom - 0.25, 0.25) }))}
        onRotate={() => setState(s => ({ ...s, rotation: (s.rotation + 90) % 360 }))}
        onUndo={undo}
        onRedo={redo}
        onSave={handleSave}
        onExport={handleExport}
        onToggleDark={() => setState(s => ({ ...s, darkMode: !s.darkMode }))}
        onToggleSidebar={() => setState(s => ({ ...s, sidebarOpen: !s.sidebarOpen }))}
        onSearch={handleSearch}
        searchQuery={searchQuery}
        searchResults={searchResults}
        canUndo={canUndo}
        canRedo={canRedo}
        hasDocument={!!pdfDoc}
      />

      <div className="app-body">
        {pdfDoc && (
          <Sidebar
            state={state}
            onTabChange={tab => setState(s => ({ ...s, sidebarTab: tab }))}
            onPageClick={page => setState(s => ({ ...s, currentPage: page }))}
            pdfDoc={pdfDoc}
            annotations={annotations}
            docId={docId}
            onDeleteAnnotation={deleteAnnotation}
          />
        )}

        {!pdfDoc ? (
          <LandingScreen onFilesSelected={handleFilesSelected} loading={uploading || pdfLoading} />
        ) : (
          <PDFViewer
            pdfDoc={pdfDoc}
            zoom={state.zoom}
            rotation={state.rotation}
            currentPage={state.currentPage}
            onPageChange={page => setState(s => ({ ...s, currentPage: page }))}
            annotations={annotations}
            currentTool={state.currentTool}
            currentStyle={state.currentStyle}
            currentShapeType={state.currentShapeType}
            onAddAnnotation={addAnnotation}
            onUpdateAnnotation={updateAnnotation}
            onDeleteAnnotation={deleteAnnotation}
            onSignatureRequest={handleSignatureRequest}
          />
        )}
      </div>

      {pdfDoc && (
        <PropertiesBar
          style={state.currentStyle}
          tool={state.currentTool}
          onStyleChange={updates => setState(s => ({
            ...s,
            currentStyle: { ...s.currentStyle, ...updates },
          }))}
          currentPage={state.currentPage}
          totalPages={pageCount}
        />
      )}

      {showSignature && (
        <SignatureModal
          onClose={() => setShowSignature(false)}
          onSelect={handleSignatureSelect}
          savedSignatures={savedSignatures}
          onSaveSignature={sig => setSavedSignatures(prev => [...prev, sig])}
        />
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      {pdfError && (
        <div className="toast error">{pdfError}</div>
      )}
    </div>
  );
}
