import { useState, useCallback, useRef } from 'react';
import { Annotation, AnnotationStyle, AnnotationType, ShapeType, Point } from '../types';

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2, 10);
}

export function useAnnotations() {
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const undoStack = useRef<Annotation[][]>([]);
  const redoStack = useRef<Annotation[][]>([]);

  const pushUndo = useCallback(() => {
    undoStack.current.push([...annotations]);
    redoStack.current = [];
  }, [annotations]);

  const addAnnotation = useCallback((
    type: AnnotationType,
    pageIndex: number,
    rect: { x: number; y: number; width: number; height: number },
    style: AnnotationStyle,
    extra?: Partial<Annotation>
  ) => {
    setAnnotations(prev => {
      undoStack.current.push([...prev]);
      redoStack.current = [];
      const ann: Annotation = {
        id: uid(),
        type,
        pageIndex,
        rect,
        style,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...extra,
      };
      return [...prev, ann];
    });
  }, []);

  const updateAnnotation = useCallback((id: string, updates: Partial<Annotation>) => {
    setAnnotations(prev => {
      undoStack.current.push([...prev]);
      redoStack.current = [];
      return prev.map(a => a.id === id ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a);
    });
  }, []);

  const deleteAnnotation = useCallback((id: string) => {
    setAnnotations(prev => {
      undoStack.current.push([...prev]);
      redoStack.current = [];
      return prev.filter(a => a.id !== id);
    });
  }, []);

  const undo = useCallback(() => {
    const prev = undoStack.current.pop();
    if (prev) {
      redoStack.current.push([...annotations]);
      setAnnotations(prev);
    }
  }, [annotations]);

  const redo = useCallback(() => {
    const next = redoStack.current.pop();
    if (next) {
      undoStack.current.push([...annotations]);
      setAnnotations(next);
    }
  }, [annotations]);

  const getPageAnnotations = useCallback((pageIndex: number) => {
    return annotations.filter(a => a.pageIndex === pageIndex);
  }, [annotations]);

  return {
    annotations,
    setAnnotations,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    getPageAnnotations,
    undo,
    redo,
    canUndo: undoStack.current.length > 0,
    canRedo: redoStack.current.length > 0,
  };
}
