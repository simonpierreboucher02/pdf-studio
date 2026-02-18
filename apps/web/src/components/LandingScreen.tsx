import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload } from 'lucide-react';

interface Props {
  onFilesSelected: (files: File[]) => void;
  loading: boolean;
}

export default function LandingScreen({ onFilesSelected, loading }: Props) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const pdfFiles = acceptedFiles.filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
    if (pdfFiles.length > 0) onFilesSelected(pdfFiles);
  }, [onFilesSelected]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: true,
  });

  return (
    <div className="landing-screen">
      <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
        <input {...getInputProps()} />
        {loading ? (
          <>
            <div className="spinner" style={{ margin: '0 auto 16px' }} />
            <p>Chargement du PDF...</p>
          </>
        ) : (
          <>
            <Upload size={48} color="var(--accent)" style={{ marginBottom: 16 }} />
            <h2>Ouvrir un PDF</h2>
            <p>Glissez-déposez vos fichiers PDF ici, ou cliquez pour sélectionner</p>
            <button className="btn btn-primary" onClick={e => e.stopPropagation()}>
              Parcourir les fichiers
            </button>
          </>
        )}
      </div>
    </div>
  );
}
