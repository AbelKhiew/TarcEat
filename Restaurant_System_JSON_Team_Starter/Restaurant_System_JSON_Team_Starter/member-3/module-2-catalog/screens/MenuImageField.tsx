'use client';

import { useRef, useState } from 'react';
import { previewMenuImage } from '../functions/previewMenuImage';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MenuImageField({ imageUrl = '', required = false }: {
  imageUrl?: string;
  required?: boolean;
}) {
  const [value, setValue] = useState(imageUrl);
  const [fileMeta, setFileMeta] = useState<{ name: string; size?: number } | null>(
    imageUrl ? { name: 'Current food image' } : null,
  );
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError('');
    if (!file.size || file.size > MAX_IMAGE_BYTES || !ACCEPTED_TYPES.includes(file.type)) {
      setError('Choose a JPG, JPEG, PNG or WebP image up to 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const response = await previewMenuImage(file);
      if (response.ok) {
        setValue(response.data);
        setFileMeta({ name: file.name, size: file.size });
      } else {
        setError(response.error.message);
      }
    } catch {
      setError('Image upload failed. Please try a smaller image.');
    } finally {
      setUploading(false);
    }
  }

  function removeImage() {
    setValue('');
    setFileMeta(null);
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className="stack">
      <span>
        Food Image {required && <span className="required-mark">*</span>}
      </span>
      <input type="hidden" name="imageUrl" value={value} />
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={event => void handleFile(event.currentTarget.files?.[0])}
      />
      {value ? (
        <div className="upload-preview-card">
          <img className="upload-preview-thumb" src={value} alt="Food image preview" />
          <div className="stack">
            <div>
              <strong>{fileMeta?.name ?? 'Food image'}</strong>
              {fileMeta?.size !== undefined && (
                <div className="muted">({formatBytes(fileMeta.size)})</div>
              )}
            </div>
            <div className="actions-row">
              <button
                type="button"
                className="button button-secondary"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
              >
                {uploading ? 'Uploading…' : 'Change image'}
              </button>
              <button
                type="button"
                className="button button-danger-ghost"
                disabled={uploading}
                onClick={removeImage}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
                </svg>
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          className={`upload-dropzone${dragging ? ' upload-dropzone-active' : ''}`}
          onClick={() => inputRef.current?.click()}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={event => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => {
            event.preventDefault();
            setDragging(false);
            void handleFile(event.dataTransfer.files?.[0]);
          }}
        >
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M20 16.5A4.5 4.5 0 0 0 17.5 8h-1.1A7 7 0 1 0 4 14.9" />
            <path d="M12 12v9M8.5 15.5 12 12l3.5 3.5" />
          </svg>
          <strong>{uploading ? 'Uploading image…' : 'Click or drag to upload image'}</strong>
          <span className="muted">JPG, JPEG, PNG or WebP · Max 5 MB</span>
        </div>
      )}
      {error && <p role="alert" className="notice notice-error">{error}</p>}
    </div>
  );
}
