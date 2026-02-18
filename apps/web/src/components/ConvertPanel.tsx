import React, { useState } from 'react';
import { FileText, FileType, Image, ScanLine } from 'lucide-react';
import { convertToTxt, convertToDocx, convertToImages, extractText, downloadBlob } from '../utils/api';

interface Props {
  docId: string;
}

export default function ConvertPanel({ docId }: Props) {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<string | null>(null);

  const handleConvert = async (type: string) => {
    setLoading(type);
    setError(null);
    try {
      switch (type) {
        case 'txt': {
          const blob = await convertToTxt(docId);
          downloadBlob(blob, 'document.txt');
          break;
        }
        case 'docx': {
          const blob = await convertToDocx(docId);
          downloadBlob(blob, 'document.docx');
          break;
        }
        case 'images': {
          const blob = await convertToImages(docId);
          downloadBlob(blob, 'pages.zip');
          break;
        }
        case 'ocr': {
          const result = await extractText(docId);
          if (result.isScanned) {
            setOcrResult('Document scanné détecté. Extraction OCR effectuée.');
          } else {
            setOcrResult(`Texte extrait : ${result.totalChars} caractères sur ${result.pages.length} pages.`);
          }
          break;
        }
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="convert-panel">
      <ConvertCard
        icon={FileText}
        title="PDF → Texte"
        desc="Extraction du texte brut"
        onClick={() => handleConvert('txt')}
        loading={loading === 'txt'}
      />
      <ConvertCard
        icon={FileType}
        title="PDF → DOCX"
        desc="Conversion Word (best effort)"
        onClick={() => handleConvert('docx')}
        loading={loading === 'docx'}
      />
      <ConvertCard
        icon={Image}
        title="PDF → Images"
        desc="Export page par page (PNG)"
        onClick={() => handleConvert('images')}
        loading={loading === 'images'}
      />
      <ConvertCard
        icon={ScanLine}
        title="OCR / Extraction"
        desc="Reconnaissance de texte (scans)"
        onClick={() => handleConvert('ocr')}
        loading={loading === 'ocr'}
      />

      {error && (
        <div style={{ padding: 10, background: '#fff0f0', borderRadius: 6, color: 'var(--danger)', fontSize: 12, marginTop: 8 }}>
          {error}
        </div>
      )}
      {ocrResult && (
        <div style={{ padding: 10, background: 'var(--accent-light)', borderRadius: 6, fontSize: 12, marginTop: 8 }}>
          {ocrResult}
        </div>
      )}

      <div style={{ marginTop: 12, padding: 10, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
        <strong>Note :</strong> La conversion DOCX est en "best effort". Meilleure qualité sur les PDF natifs (pas scans).
        La mise en page peut être approximative.
      </div>
    </div>
  );
}

function ConvertCard({ icon: Icon, title, desc, onClick, loading }: {
  icon: any; title: string; desc: string; onClick: () => void; loading: boolean;
}) {
  return (
    <div className="convert-card" onClick={loading ? undefined : onClick} style={{ opacity: loading ? 0.7 : 1 }}>
      <div className="icon">
        {loading ? <div className="spinner" /> : <Icon size={20} />}
      </div>
      <div className="info">
        <h4>{title}</h4>
        <p>{desc}</p>
      </div>
    </div>
  );
}
