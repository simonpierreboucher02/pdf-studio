import React from 'react';
import { AnnotationStyle, ToolType } from '../types';

interface Props {
  style: AnnotationStyle;
  tool: ToolType;
  onStyleChange: (updates: Partial<AnnotationStyle>) => void;
  currentPage: number;
  totalPages: number;
}

export default function PropertiesBar({ style, tool, onStyleChange, currentPage, totalPages }: Props) {
  const showColor = ['highlight', 'underline', 'strikethrough', 'textbox', 'ink', 'shape', 'note'].includes(tool);
  const showStroke = ['ink', 'shape'].includes(tool);
  const showFont = ['textbox'].includes(tool);
  const showOpacity = ['highlight', 'ink', 'shape'].includes(tool);
  const showFill = ['shape'].includes(tool);

  return (
    <div className="properties-bar">
      <div className="prop-group">
        <label>Page</label>
        <span>{currentPage} / {totalPages}</span>
      </div>

      {showColor && (
        <div className="prop-group">
          <label>Couleur</label>
          <input
            type="color"
            value={style.color}
            onChange={e => onStyleChange({ color: e.target.value })}
          />
        </div>
      )}

      {showFill && (
        <div className="prop-group">
          <label>Remplissage</label>
          <input
            type="color"
            value={style.fillColor || '#ffffff'}
            onChange={e => onStyleChange({ fillColor: e.target.value })}
          />
        </div>
      )}

      {showStroke && (
        <div className="prop-group">
          <label>Épaisseur</label>
          <input
            type="range"
            min="1"
            max="20"
            value={style.strokeWidth}
            onChange={e => onStyleChange({ strokeWidth: parseInt(e.target.value) })}
          />
          <span>{style.strokeWidth}px</span>
        </div>
      )}

      {showOpacity && (
        <div className="prop-group">
          <label>Opacité</label>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.1"
            value={style.opacity}
            onChange={e => onStyleChange({ opacity: parseFloat(e.target.value) })}
          />
          <span>{Math.round(style.opacity * 100)}%</span>
        </div>
      )}

      {showFont && (
        <>
          <div className="prop-group">
            <label>Taille</label>
            <select
              value={style.fontSize || 14}
              onChange={e => onStyleChange({ fontSize: parseInt(e.target.value) })}
            >
              {[8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48].map(s => (
                <option key={s} value={s}>{s}px</option>
              ))}
            </select>
          </div>
          <div className="prop-group">
            <label>Police</label>
            <select
              value={style.fontFamily || 'sans-serif'}
              onChange={e => onStyleChange({ fontFamily: e.target.value })}
            >
              <option value="sans-serif">Sans Serif</option>
              <option value="serif">Serif</option>
              <option value="monospace">Monospace</option>
              <option value="cursive">Cursive</option>
            </select>
          </div>
        </>
      )}

      {/* Quick color presets */}
      {showColor && (
        <div className="prop-group">
          {['#FFEB3B', '#FF5722', '#4CAF50', '#2196F3', '#9C27B0', '#000000'].map(c => (
            <div
              key={c}
              onClick={() => onStyleChange({ color: c })}
              style={{
                width: 18, height: 18, borderRadius: '50%',
                background: c, cursor: 'pointer',
                border: style.color === c ? '2px solid var(--text-primary)' : '1px solid var(--border)',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
