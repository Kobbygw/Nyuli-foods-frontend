'use client';

import React, { useState, useRef } from 'react';
import { Upload, X, Check, Image as ImageIcon, Loader2, Link as LinkIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { resolveImageUrl } from '@/lib/transformers';

export interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
  label?: string;
  className?: string;
}

export function ImageUpload({ value, onChange, label, className }: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayUrl = resolveImageUrl(value);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (15MB max)
    if (file.size > 15 * 1024 * 1024) {
      setError('File exceeds 15MB limit.');
      return;
    }

    setIsUploading(true);
    setError(null);

    // 1. Immediately create local Base64 Data URL as guarantee against losing image
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = typeof reader.result === 'string' ? reader.result : '';

      try {
        // 2. Upload file to backend / S3 storage
        const response = await api.upload.image(file);
        if (response && response.url) {
          onChange(response.url);
        } else if (base64Data) {
          onChange(base64Data);
        }
      } catch (err: any) {
        console.warn('Backend upload fell back to persistent base64 data:', err);
        if (base64Data) {
          onChange(base64Data);
        }
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };

    reader.onerror = () => {
      setError('Could not read image file.');
      setIsUploading(false);
    };

    reader.readAsDataURL(file);
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (urlInput.trim()) {
      onChange(urlInput.trim());
      setUrlInput('');
      setShowUrlInput(false);
      setError(null);
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setError(null);
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between">
        {label && <label className="block text-[12.5px] font-medium text-ink">{label}</label>}
        <button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-[11.5px] text-forest hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
        >
          <LinkIcon className="w-3 h-3" />
          <span>{showUrlInput ? 'Hide URL input' : 'Paste Image URL instead'}</span>
        </button>
      </div>

      {showUrlInput && (
        <form onSubmit={handleApplyUrl} className="flex gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/produce.jpg"
            className="input-field text-[13px] flex-1"
          />
          <button
            type="submit"
            className="bg-forest hover:bg-forest-dark text-white text-[12px] font-medium px-3.5 py-1.5 rounded transition-colors"
          >
            Apply URL
          </button>
        </form>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/jpg, image/webp, image/avif"
        onChange={handleFileChange}
        className="hidden"
      />

      {displayUrl ? (
        <div className="relative group rounded border border-hairline overflow-hidden bg-offwhite/50 h-52 sm:h-64 w-full flex items-center justify-center">
          <img
            src={displayUrl}
            alt="Uploaded produce"
            className="w-full h-full object-cover object-center"
            onError={(e) => {
              // If image fails to load, provide fallback
              console.warn('Image failed to render:', displayUrl);
              setError('Image could not be rendered from the provided source.');
            }}
          />
          <div className="absolute inset-0 bg-ink/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-white hover:bg-offwhite text-ink text-[12px] font-medium px-3 py-1.5 rounded transition-colors shadow-xs cursor-pointer"
            >
              Replace File
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="bg-red-600 hover:bg-red-700 text-white text-[12px] font-medium p-1.5 rounded transition-colors shadow-xs cursor-pointer"
              aria-label="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            'border-2 border-dashed border-hairline hover:border-forest/60 rounded p-6 text-center cursor-pointer transition-colors bg-offwhite/30 hover:bg-offwhite/70 flex flex-col items-center justify-center gap-2',
            isUploading && 'pointer-events-none opacity-60'
          )}
        >
          {isUploading ? (
            <>
              <Loader2 className="w-6 h-6 text-forest animate-spin" />
              <p className="text-[13px] font-medium text-ink">Uploading &amp; Processing Image...</p>
              <p className="text-[11.5px] text-ink-secondary">Storing produce image for catalog display</p>
            </>
          ) : (
            <>
              <div className="w-10 h-10 rounded-full bg-sage flex items-center justify-center text-forest">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[13px] font-medium text-ink">
                  Click to upload produce photograph from your device
                </p>
                <p className="text-[11.5px] text-ink-secondary mt-0.5">
                  JPEG, PNG, WebP or AVIF &bull; Up to 15MB
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {error && <p className="text-[11.5px] text-amber-700">{error}</p>}
    </div>
  );
}
