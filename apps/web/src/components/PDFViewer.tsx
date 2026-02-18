import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Annotation, ToolType, AnnotationStyle, ShapeType, Point } from '../types';

interface Props {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  zoom: number;
  rotation: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  annotations: Annotation[];
  currentTool: ToolType;
  currentStyle: AnnotationStyle;
  currentShapeType: ShapeType;
  onAddAnnotation: (
    type: Annotation['type'],
    pageIndex: number,
    rect: { x: number; y: number; width: number; height: number },
    style: AnnotationStyle,
    extra?: Partial<Annotation>
  ) => void;
  onUpdateAnnotation: (id: string, updates: Partial<Annotation>) => void;
  onDeleteAnnotation: (id: string) => void;
  onSignatureRequest: () => void;
}

export default function PDFViewer({
  pdfDoc, zoom, rotation, currentPage, onPageChange,
  annotations, currentTool, currentStyle, currentShapeType,
  onAddAnnotation, onUpdateAnnotation, onDeleteAnnotation,
  onSignatureRequest,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const [pagesDimensions, setPagesDimensions] = useState<Map<number, { w: number; h: number }>>(new Map());
  const [drawing, setDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<Point | null>(null);
  const [inkPoints, setInkPoints] = useState<Point[]>([]);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [editingTextbox, setEditingTextbox] = useState<string | null>(null);
  const renderingRef = useRef<Set<number>>(new Set());

  // Render all visible pages
  useEffect(() => {
    if (!pdfDoc) return;
    const renderPages = async () => {
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        if (renderingRef.current.has(i)) continue;
        renderingRef.current.add(i);

        const canvas = pagesRef.current.get(i);
        if (!canvas) { renderingRef.current.delete(i); continue; }

        try {
          const page = await pdfDoc.getPage(i);
          const viewport = page.getViewport({ scale: zoom, rotation });
          const ctx = canvas.getContext('2d')!;
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = viewport.width + 'px';
          canvas.style.height = viewport.height + 'px';

          await page.render({ canvasContext: ctx, viewport }).promise;
          setPagesDimensions(prev => {
            const next = new Map(prev);
            next.set(i, { w: viewport.width, h: viewport.height });
            return next;
          });
        } catch (e) {
          console.error('Render error page', i, e);
        }
        renderingRef.current.delete(i);
      }
    };
    renderPages();
  }, [pdfDoc, zoom, rotation]);

  // Scroll to current page
  useEffect(() => {
    const el = document.getElementById(`page-${currentPage}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [currentPage]);

  // Observer for page tracking
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const pageNum = parseInt(entry.target.getAttribute('data-page') || '1');
            onPageChange(pageNum);
            break;
          }
        }
      },
      { root: containerRef.current, threshold: 0.5 }
    );

    const pages = containerRef.current.querySelectorAll('.page-wrapper');
    pages.forEach(p => observer.observe(p));
    return () => observer.disconnect();
  }, [pdfDoc, onPageChange]);

  const getPageCoords = (e: React.MouseEvent, pageIndex: number): Point | null => {
    const dims = pagesDimensions.get(pageIndex);
    if (!dims) return null;
    const wrapper = document.getElementById(`page-${pageIndex}`);
    if (!wrapper) return null;
    const rect = wrapper.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / dims.w,
      y: (e.clientY - rect.top) / dims.h,
    };
  };

  const handleMouseDown = (e: React.MouseEvent, pageIndex: number) => {
    if (currentTool === 'select' || currentTool === 'hand') return;
    if (currentTool === 'signature') { onSignatureRequest(); return; }

    const pt = getPageCoords(e, pageIndex);
    if (!pt) return;

    if (currentTool === 'note') {
      onAddAnnotation('note', pageIndex - 1, { x: pt.x, y: pt.y, width: 0.04, height: 0.04 }, currentStyle, {
        content: '',
      });
      return;
    }

    setDrawing(true);
    setDrawStart(pt);
    if (currentTool === 'ink') {
      setInkPoints([pt]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent, pageIndex: number) => {
    if (!drawing) return;
    if (currentTool === 'ink') {
      const pt = getPageCoords(e, pageIndex);
      if (pt) setInkPoints(prev => [...prev, pt]);
    }
  };

  const handleMouseUp = (e: React.MouseEvent, pageIndex: number) => {
    if (!drawing || !drawStart) { setDrawing(false); return; }
    const pt = getPageCoords(e, pageIndex);
    if (!pt) { setDrawing(false); return; }

    const type = currentTool as Annotation['type'];

    if (currentTool === 'ink') {
      if (inkPoints.length > 2) {
        const xs = inkPoints.map(p => p.x);
        const ys = inkPoints.map(p => p.y);
        const minX = Math.min(...xs), minY = Math.min(...ys);
        const maxX = Math.max(...xs), maxY = Math.max(...ys);
        onAddAnnotation('ink', pageIndex - 1, {
          x: minX, y: minY, width: maxX - minX, height: maxY - minY
        }, currentStyle, { points: inkPoints });
      }
      setInkPoints([]);
    } else if (currentTool === 'highlight' || currentTool === 'underline' || currentTool === 'strikethrough') {
      const rect = {
        x: Math.min(drawStart.x, pt.x),
        y: Math.min(drawStart.y, pt.y),
        width: Math.abs(pt.x - drawStart.x),
        height: Math.abs(pt.y - drawStart.y),
      };
      if (rect.width > 0.005 && rect.height > 0.002) {
        onAddAnnotation(type, pageIndex - 1, rect, currentStyle);
      }
    } else if (currentTool === 'textbox') {
      const rect = {
        x: Math.min(drawStart.x, pt.x),
        y: Math.min(drawStart.y, pt.y),
        width: Math.max(Math.abs(pt.x - drawStart.x), 0.1),
        height: Math.max(Math.abs(pt.y - drawStart.y), 0.04),
      };
      onAddAnnotation('textbox', pageIndex - 1, rect, currentStyle, { content: '' });
    } else if (currentTool === 'shape') {
      const rect = {
        x: Math.min(drawStart.x, pt.x),
        y: Math.min(drawStart.y, pt.y),
        width: Math.abs(pt.x - drawStart.x),
        height: Math.abs(pt.y - drawStart.y),
      };
      if (rect.width > 0.005 || rect.height > 0.005) {
        onAddAnnotation('shape', pageIndex - 1, rect, currentStyle, {
          shapeType: currentShapeType,
          points: currentShapeType === 'arrow' || currentShapeType === 'line'
            ? [drawStart, pt] : undefined,
        });
      }
    } else if (currentTool === 'eraser') {
      // Find annotations at click point
      const pageAnns = annotations.filter(a => a.pageIndex === pageIndex - 1);
      for (const ann of pageAnns) {
        if (pt.x >= ann.rect.x && pt.x <= ann.rect.x + ann.rect.width &&
            pt.y >= ann.rect.y && pt.y <= ann.rect.y + ann.rect.height) {
          onDeleteAnnotation(ann.id);
          break;
        }
      }
    }

    setDrawing(false);
    setDrawStart(null);
  };

  const renderAnnotation = (ann: Annotation, dims: { w: number; h: number }) => {
    const left = ann.rect.x * dims.w;
    const top = ann.rect.y * dims.h;
    const width = ann.rect.width * dims.w;
    const height = ann.rect.height * dims.h;
    const baseStyle: React.CSSProperties = {
      position: 'absolute',
      left, top, width, height,
      pointerEvents: 'auto',
    };

    switch (ann.type) {
      case 'highlight':
        return (
          <div key={ann.id} className="annotation-item annotation-highlight"
            style={{ ...baseStyle, backgroundColor: ann.style.color, opacity: ann.style.opacity }}
            onClick={() => currentTool === 'eraser' && onDeleteAnnotation(ann.id)}
          />
        );
      case 'underline':
        return (
          <div key={ann.id} className="annotation-item"
            style={{ ...baseStyle, borderBottom: `2px solid ${ann.style.color}`, opacity: ann.style.opacity }}
          />
        );
      case 'strikethrough':
        return (
          <div key={ann.id} className="annotation-item annotation-strikethrough"
            style={{ ...baseStyle, color: ann.style.color, opacity: ann.style.opacity }}
          />
        );
      case 'textbox':
        return (
          <div key={ann.id} className="annotation-item annotation-textbox"
            style={{
              ...baseStyle,
              color: ann.style.color,
              fontSize: (ann.style.fontSize || 14) * zoom,
              fontFamily: ann.style.fontFamily || 'sans-serif',
              opacity: ann.style.opacity,
            }}
            contentEditable={currentTool === 'select'}
            suppressContentEditableWarning
            onBlur={e => onUpdateAnnotation(ann.id, { content: e.currentTarget.textContent || '' })}
          >
            {ann.content}
          </div>
        );
      case 'ink':
        if (!ann.points || ann.points.length < 2) return null;
        const pathData = ann.points.map((p, i) => {
          const px = (p.x - ann.rect.x) * dims.w;
          const py = (p.y - ann.rect.y) * dims.h;
          return `${i === 0 ? 'M' : 'L'} ${px} ${py}`;
        }).join(' ');
        return (
          <svg key={ann.id} style={{ ...baseStyle, overflow: 'visible' }}
            onClick={() => currentTool === 'eraser' && onDeleteAnnotation(ann.id)}
          >
            <path d={pathData} fill="none" stroke={ann.style.color}
              strokeWidth={ann.style.strokeWidth * zoom}
              strokeLinecap="round" strokeLinejoin="round"
              opacity={ann.style.opacity}
            />
          </svg>
        );
      case 'shape':
        return (
          <svg key={ann.id} style={{ ...baseStyle, overflow: 'visible' }}
            onClick={() => currentTool === 'eraser' && onDeleteAnnotation(ann.id)}
          >
            {ann.shapeType === 'rectangle' && (
              <rect x="0" y="0" width={width} height={height}
                fill={ann.style.fillColor || 'none'} stroke={ann.style.color}
                strokeWidth={ann.style.strokeWidth * zoom} opacity={ann.style.opacity}
              />
            )}
            {ann.shapeType === 'circle' && (
              <ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2}
                fill={ann.style.fillColor || 'none'} stroke={ann.style.color}
                strokeWidth={ann.style.strokeWidth * zoom} opacity={ann.style.opacity}
              />
            )}
            {(ann.shapeType === 'line' || ann.shapeType === 'arrow') && ann.points && ann.points.length >= 2 && (
              <>
                <line
                  x1={(ann.points[0].x - ann.rect.x) * dims.w}
                  y1={(ann.points[0].y - ann.rect.y) * dims.h}
                  x2={(ann.points[1].x - ann.rect.x) * dims.w}
                  y2={(ann.points[1].y - ann.rect.y) * dims.h}
                  stroke={ann.style.color}
                  strokeWidth={ann.style.strokeWidth * zoom}
                  opacity={ann.style.opacity}
                  markerEnd={ann.shapeType === 'arrow' ? 'url(#arrowhead)' : undefined}
                />
                {ann.shapeType === 'arrow' && (
                  <defs>
                    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
                      <polygon points="0 0, 10 3.5, 0 7" fill={ann.style.color} />
                    </marker>
                  </defs>
                )}
              </>
            )}
          </svg>
        );
      case 'note':
        return (
          <div key={ann.id}>
            <div className="annotation-item annotation-note"
              style={{ ...baseStyle, width: 32, height: 32, backgroundColor: ann.style.color || '#ffd54f' }}
              onClick={() => setEditingNote(editingNote === ann.id ? null : ann.id)}
            >
              <StickyNoteIcon />
            </div>
            {editingNote === ann.id && (
              <div className="note-popup" style={{ position: 'absolute', left: left + 36, top }}>
                <textarea
                  defaultValue={ann.content || ''}
                  onBlur={e => { onUpdateAnnotation(ann.id, { content: e.target.value }); }}
                  placeholder="Ajouter une note..."
                  autoFocus
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                  <button className="btn btn-sm btn-danger" onClick={() => onDeleteAnnotation(ann.id)}>
                    Supprimer
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      case 'signature':
        return (
          <div key={ann.id} className="annotation-item"
            style={{ ...baseStyle, cursor: 'move' }}
            onClick={() => currentTool === 'eraser' && onDeleteAnnotation(ann.id)}
          >
            {ann.signatureData && (
              <img src={ann.signatureData} alt="Signature" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            )}
          </div>
        );
      default:
        return null;
    }
  };

  // Render ink preview while drawing
  const renderInkPreview = (pageIndex: number) => {
    if (!drawing || currentTool !== 'ink' || inkPoints.length < 2) return null;
    const dims = pagesDimensions.get(pageIndex);
    if (!dims) return null;

    const pathData = inkPoints.map((p, i) => {
      const px = p.x * dims.w;
      const py = p.y * dims.h;
      return `${i === 0 ? 'M' : 'L'} ${px} ${py}`;
    }).join(' ');

    return (
      <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
        <path d={pathData} fill="none" stroke={currentStyle.color}
          strokeWidth={currentStyle.strokeWidth * zoom}
          strokeLinecap="round" strokeLinejoin="round"
          opacity={currentStyle.opacity}
        />
      </svg>
    );
  };

  const getCursor = () => {
    switch (currentTool) {
      case 'hand': return 'grab';
      case 'select': return 'default';
      case 'eraser': return 'crosshair';
      case 'ink': return 'crosshair';
      default: return 'crosshair';
    }
  };

  return (
    <div className="viewer-container" ref={containerRef} style={{ cursor: getCursor() }}>
      {Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1).map(pageNum => (
        <div
          key={pageNum}
          id={`page-${pageNum}`}
          className="page-wrapper"
          data-page={pageNum}
          style={{ position: 'relative' }}
          onMouseDown={e => handleMouseDown(e, pageNum)}
          onMouseMove={e => handleMouseMove(e, pageNum)}
          onMouseUp={e => handleMouseUp(e, pageNum)}
        >
          <canvas
            ref={el => { if (el) pagesRef.current.set(pageNum, el); }}
          />
          <div className={`annotation-layer ${currentTool !== 'select' && currentTool !== 'hand' ? 'interactive' : currentTool === 'hand' ? 'hand-tool' : 'select-tool'}`}>
            {pagesDimensions.get(pageNum) &&
              annotations
                .filter(a => a.pageIndex === pageNum - 1)
                .map(a => renderAnnotation(a, pagesDimensions.get(pageNum)!))
            }
            {renderInkPreview(pageNum)}
          </div>
        </div>
      ))}
    </div>
  );
}

function StickyNoteIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z" />
      <path d="M14 3v4a2 2 0 0 0 2 2h4" />
    </svg>
  );
}
