import React, { useRef, useState, useEffect } from 'react';
import SignaturePad from 'signature_pad';
import { X, Trash2, Upload, Check } from 'lucide-react';
import { SignatureEntry, SignatureType } from '../types';

interface Props {
  onClose: () => void;
  onSelect: (signatureData: string) => void;
  savedSignatures: SignatureEntry[];
  onSaveSignature: (entry: SignatureEntry) => void;
}

export default function SignatureModal({ onClose, onSelect, savedSignatures, onSaveSignature }: Props) {
  const [tab, setTab] = useState<SignatureType>('drawn');
  const [typedText, setTypedText] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sigPadRef = useRef<SignaturePad | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tab === 'drawn' && canvasRef.current) {
      const canvas = canvasRef.current;
      canvas.width = canvas.offsetWidth * 2;
      canvas.height = 400;
      const ctx = canvas.getContext('2d')!;
      ctx.scale(2, 2);

      sigPadRef.current = new SignaturePad(canvas, {
        backgroundColor: 'rgb(255, 255, 255)',
        penColor: 'rgb(0, 0, 0)',
      });
    }
    return () => { sigPadRef.current?.off(); };
  }, [tab]);

  const handleDrawnConfirm = () => {
    if (!sigPadRef.current || sigPadRef.current.isEmpty()) return;
    const data = sigPadRef.current.toDataURL('image/png');
    onSelect(data);
    // Save to vault
    onSaveSignature({
      id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
      type: 'drawn',
      data,
      label: 'Signature dessinée',
      createdAt: new Date().toISOString(),
    });
  };

  const handleTypedConfirm = () => {
    if (!typedText.trim()) return;
    // Render typed signature to canvas
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 150;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 400, 150);
    ctx.fillStyle = 'black';
    ctx.font = '48px "Brush Script MT", "Dancing Script", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedText, 200, 75);
    const data = canvas.toDataURL('image/png');
    onSelect(data);
    onSaveSignature({
      id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
      type: 'typed',
      data,
      label: typedText,
      createdAt: new Date().toISOString(),
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const data = reader.result as string;
      onSelect(data);
      onSaveSignature({
        id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
        type: 'image',
        data,
        label: file.name,
        createdAt: new Date().toISOString(),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleClear = () => {
    if (sigPadRef.current) sigPadRef.current.clear();
  };

  return (
    <div className="signature-modal" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="signature-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3>Ajouter votre signature</h3>
          <button className="tool-btn" onClick={onClose}><X size={18} /></button>
        </div>

        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
          Cette fonctionnalité permet uniquement d'ajouter votre propre signature.
          Il est interdit de reproduire la signature d'un tiers.
        </p>

        <div className="signature-tabs">
          <button className={`sig-tab ${tab === 'drawn' ? 'active' : ''}`} onClick={() => setTab('drawn')}>Dessiner</button>
          <button className={`sig-tab ${tab === 'typed' ? 'active' : ''}`} onClick={() => setTab('typed')}>Taper</button>
          <button className={`sig-tab ${tab === 'image' ? 'active' : ''}`} onClick={() => setTab('image')}>Image</button>
        </div>

        {tab === 'drawn' && (
          <>
            <div className="sig-canvas-wrapper">
              <canvas ref={canvasRef} style={{ width: '100%', height: 200 }} />
            </div>
            <div className="sig-actions">
              <button className="btn btn-secondary" onClick={handleClear}>
                <Trash2 size={14} /> Effacer
              </button>
              <button className="btn btn-primary" onClick={handleDrawnConfirm}>
                <Check size={14} /> Confirmer
              </button>
            </div>
          </>
        )}

        {tab === 'typed' && (
          <>
            <input
              className="sig-typed-input"
              type="text"
              value={typedText}
              onChange={e => setTypedText(e.target.value)}
              placeholder="Votre nom..."
              autoFocus
            />
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <span style={{ fontFamily: '"Brush Script MT", "Dancing Script", cursive', fontSize: 36, color: 'var(--text-primary)' }}>
                {typedText || 'Aperçu'}
              </span>
            </div>
            <div className="sig-actions">
              <button className="btn btn-primary" onClick={handleTypedConfirm} disabled={!typedText.trim()}>
                <Check size={14} /> Confirmer
              </button>
            </div>
          </>
        )}

        {tab === 'image' && (
          <>
            <div
              className="sig-canvas-wrapper"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, cursor: 'pointer' }}
              onClick={() => fileInputRef.current?.click()}
            >
              <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                <Upload size={32} style={{ marginBottom: 8 }} />
                <p>Cliquez pour importer une image (PNG/JPG)</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg"
                style={{ display: 'none' }}
                onChange={handleImageUpload}
              />
            </div>
          </>
        )}

        {savedSignatures.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <h4 style={{ fontSize: 13, marginBottom: 8, color: 'var(--text-secondary)' }}>Signatures enregistrées</h4>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {savedSignatures.map(sig => (
                <div
                  key={sig.id}
                  onClick={() => onSelect(sig.data)}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: 6,
                    cursor: 'pointer',
                    width: 100,
                    height: 50,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <img src={sig.data} alt="Signature" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
