import React from 'react';
import {
  MousePointer2, Hand, Highlighter, Type, Pen, Eraser,
  Square, Circle, ArrowRight, Minus, StickyNote, PenTool,
  Underline, Strikethrough, ZoomIn, ZoomOut, RotateCw,
  Undo2, Redo2, Download, Save, Search, Sun, Moon,
  FileText, ChevronLeft, ChevronRight, Shield
} from 'lucide-react';
import { ToolType, ShapeType, AppState } from '../types';

interface Props {
  state: AppState;
  onToolChange: (tool: ToolType) => void;
  onShapeChange: (shape: ShapeType) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotate: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onExport: () => void;
  onToggleDark: () => void;
  onToggleSidebar: () => void;
  onSearch: (query: string) => void;
  searchQuery: string;
  searchResults: number;
  canUndo: boolean;
  canRedo: boolean;
  hasDocument: boolean;
}

export default function Toolbar({
  state, onToolChange, onShapeChange,
  onZoomIn, onZoomOut, onRotate,
  onUndo, onRedo, onSave, onExport,
  onToggleDark, onToggleSidebar,
  onSearch, searchQuery, searchResults,
  canUndo, canRedo, hasDocument
}: Props) {
  const T = (tool: ToolType, Icon: any, label: string) => (
    <button
      className={`tool-btn ${state.currentTool === tool ? 'active' : ''}`}
      onClick={() => onToolChange(tool)}
      title={label}
      disabled={!hasDocument}
    >
      <Icon size={18} />
      <span className="label">{label}</span>
    </button>
  );

  const S = (shape: ShapeType, Icon: any, label: string) => (
    <button
      className={`tool-btn ${state.currentTool === 'shape' && state.currentShapeType === shape ? 'active' : ''}`}
      onClick={() => { onToolChange('shape'); onShapeChange(shape); }}
      title={label}
      disabled={!hasDocument}
    >
      <Icon size={18} />
      <span className="label">{label}</span>
    </button>
  );

  return (
    <header className="app-header">
      <div className="logo">
        <FileText size={20} />
        <span>PDF Studio</span>
      </div>

      <button className="tool-btn" onClick={onToggleSidebar} title="Panneau latéral">
        {state.sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
      </button>

      <div className="toolbar-group">
        {T('select', MousePointer2, 'Sélection')}
        {T('hand', Hand, 'Main')}
      </div>

      <div className="toolbar-group">
        {T('highlight', Highlighter, 'Surligner')}
        {T('underline', Underline, 'Souligner')}
        {T('strikethrough', Strikethrough, 'Barrer')}
      </div>

      <div className="toolbar-group">
        {T('textbox', Type, 'Texte')}
        {T('ink', Pen, 'Dessin')}
        {T('eraser', Eraser, 'Gomme')}
      </div>

      <div className="toolbar-group">
        {S('rectangle', Square, 'Rectangle')}
        {S('circle', Circle, 'Cercle')}
        {S('arrow', ArrowRight, 'Flèche')}
        {S('line', Minus, 'Ligne')}
      </div>

      <div className="toolbar-group">
        {T('note', StickyNote, 'Note')}
        {T('signature', PenTool, 'Signature')}
      </div>

      <div className="toolbar-group">
        <button className="tool-btn" onClick={onUndo} disabled={!canUndo} title="Annuler">
          <Undo2 size={18} />
        </button>
        <button className="tool-btn" onClick={onRedo} disabled={!canRedo} title="Refaire">
          <Redo2 size={18} />
        </button>
      </div>

      <div style={{ flex: 1 }} />

      {hasDocument && (
        <div className="search-bar">
          <Search size={14} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Rechercher..."
            value={searchQuery}
            onChange={e => onSearch(e.target.value)}
          />
          {searchQuery && <span className="count">{searchResults}</span>}
        </div>
      )}

      <div className="toolbar-group">
        <div className="zoom-controls">
          <button className="tool-btn" onClick={onZoomOut} disabled={!hasDocument} title="Zoom -">
            <ZoomOut size={18} />
          </button>
          <span className="zoom-value">{Math.round(state.zoom * 100)}%</span>
          <button className="tool-btn" onClick={onZoomIn} disabled={!hasDocument} title="Zoom +">
            <ZoomIn size={18} />
          </button>
        </div>
        <button className="tool-btn" onClick={onRotate} disabled={!hasDocument} title="Pivoter">
          <RotateCw size={18} />
        </button>
      </div>

      <div className="toolbar-group">
        <button className="tool-btn" onClick={onSave} disabled={!hasDocument} title="Sauvegarder annotations">
          <Save size={18} />
        </button>
        <button className="tool-btn" onClick={onExport} disabled={!hasDocument} title="Exporter PDF">
          <Download size={18} />
        </button>
      </div>

      <button className="tool-btn" onClick={onToggleDark} title="Thème">
        {state.darkMode ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </header>
  );
}
