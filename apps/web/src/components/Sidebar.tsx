import React, { useEffect, useRef, useState } from 'react';
import { FileText, Layers, RefreshCw, MessageSquare } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { AppState, Annotation } from '../types';
import ConvertPanel from './ConvertPanel';
import AIChat from './AIChat';

interface Props {
  state: AppState;
  onTabChange: (tab: AppState['sidebarTab']) => void;
  onPageClick: (page: number) => void;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  annotations: Annotation[];
  docId: string | null;
  onDeleteAnnotation: (id: string) => void;
}

export default function Sidebar({ state, onTabChange, onPageClick, pdfDoc, annotations, docId, onDeleteAnnotation }: Props) {
  if (!state.sidebarOpen) return null;

  return (
    <div className={`sidebar ${state.sidebarOpen ? '' : 'collapsed'}`}>
      <div className="sidebar-tabs">
        <TabBtn icon={FileText} label="Pages" active={state.sidebarTab === 'pages'} onClick={() => onTabChange('pages')} />
        <TabBtn icon={Layers} label="Annotations" active={state.sidebarTab === 'annotations'} onClick={() => onTabChange('annotations')} />
        <TabBtn icon={RefreshCw} label="Convertir" active={state.sidebarTab === 'convert'} onClick={() => onTabChange('convert')} />
        <TabBtn icon={MessageSquare} label="IA" active={state.sidebarTab === 'ai'} onClick={() => onTabChange('ai')} />
      </div>
      <div className="sidebar-content">
        {state.sidebarTab === 'pages' && pdfDoc && (
          <ThumbnailList pdfDoc={pdfDoc} currentPage={state.currentPage} onPageClick={onPageClick} />
        )}
        {state.sidebarTab === 'annotations' && (
          <AnnotationList annotations={annotations} onPageClick={onPageClick} onDelete={onDeleteAnnotation} />
        )}
        {state.sidebarTab === 'convert' && docId && (
          <ConvertPanel docId={docId} />
        )}
        {state.sidebarTab === 'ai' && docId && (
          <AIChat docId={docId} />
        )}
      </div>
    </div>
  );
}

function TabBtn({ icon: Icon, label, active, onClick }: { icon: any; label: string; active: boolean; onClick: () => void }) {
  return (
    <button className={`sidebar-tab ${active ? 'active' : ''}`} onClick={onClick}>
      <Icon size={16} />
      {label}
    </button>
  );
}

function ThumbnailList({ pdfDoc, currentPage, onPageClick }: {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  currentPage: number;
  onPageClick: (page: number) => void;
}) {
  const canvasRefs = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const rendered = useRef<Set<number>>(new Set());

  useEffect(() => {
    const renderThumbs = async () => {
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        if (rendered.current.has(i)) continue;
        const canvas = canvasRefs.current.get(i);
        if (!canvas) continue;
        rendered.current.add(i);

        try {
          const page = await pdfDoc.getPage(i);
          const vp = page.getViewport({ scale: 1 });
          const scale = 200 / vp.width;
          const viewport = page.getViewport({ scale });
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d')!;
          await page.render({ canvasContext: ctx, viewport }).promise;
        } catch (e) {
          console.error('Thumb render error', i, e);
        }
      }
    };
    renderThumbs();
  }, [pdfDoc]);

  return (
    <div className="thumbnails">
      {Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1).map(pageNum => (
        <div
          key={pageNum}
          className={`thumbnail ${currentPage === pageNum ? 'active' : ''}`}
          onClick={() => onPageClick(pageNum)}
        >
          <canvas ref={el => { if (el) canvasRefs.current.set(pageNum, el); }} />
          <span className="page-num">{pageNum}</span>
        </div>
      ))}
    </div>
  );
}

function AnnotationList({ annotations, onPageClick, onDelete }: {
  annotations: Annotation[];
  onPageClick: (page: number) => void;
  onDelete: (id: string) => void;
}) {
  const typeLabels: Record<string, string> = {
    highlight: 'Surlignage',
    underline: 'Soulignement',
    strikethrough: 'Barré',
    textbox: 'Zone de texte',
    ink: 'Dessin',
    shape: 'Forme',
    note: 'Note',
    signature: 'Signature',
    redaction: 'Caviardage',
  };

  if (annotations.length === 0) {
    return <p style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: 20 }}>Aucune annotation</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {annotations.map(ann => (
        <div key={ann.id} style={{
          background: 'var(--bg-primary)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-sm)',
          padding: '8px 10px',
          cursor: 'pointer',
          fontSize: 12,
        }} onClick={() => onPageClick(ann.pageIndex + 1)}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{
                display: 'inline-block', width: 10, height: 10, borderRadius: 2,
                backgroundColor: ann.style.color, marginRight: 6,
              }} />
              <strong>{typeLabels[ann.type] || ann.type}</strong>
              <span style={{ color: 'var(--text-muted)', marginLeft: 6 }}>p.{ann.pageIndex + 1}</span>
            </div>
            <button
              className="btn btn-sm btn-secondary"
              onClick={e => { e.stopPropagation(); onDelete(ann.id); }}
              style={{ padding: '2px 6px', fontSize: 11 }}
            >
              ×
            </button>
          </div>
          {ann.content && (
            <p style={{ marginTop: 4, color: 'var(--text-secondary)', fontSize: 11 }}>
              {ann.content.slice(0, 60)}{ann.content.length > 60 ? '...' : ''}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
