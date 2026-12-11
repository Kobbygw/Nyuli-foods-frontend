'use client';

import React, { useEffect, useId, useState, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = 'md',
}: ModalProps) {
  const titleId = useId();
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isActive, setIsActive] = useState(false);

  // Preserve title and children during the exit transition
  const displayTitleRef = useRef(title);
  const displayChildrenRef = useRef(children);

  if (isOpen) {
    displayTitleRef.current = title;
    displayChildrenRef.current = children;
  }

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isOpen) {
      setIsRendered(true);
      // Ensure initial un-animated frame is committed before triggering enter transition
      timer = setTimeout(() => {
        setIsActive(true);
      }, 20);
      return () => clearTimeout(timer);
    } else {
      setIsActive(false);
      // Wait for exit transition to conclude before unmounting from DOM
      timer = setTimeout(() => {
        setIsRendered(false);
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Lock background scroll while modal is active & support Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    }

    if (isOpen) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);

      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isRendered) return null;

  const maxWidthClasses = {
    sm: 'sm:max-w-[420px]',
    md: 'sm:max-w-[540px]',
    lg: 'sm:max-w-[680px]',
    xl: 'sm:max-w-[820px]',
  };

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain',
        isActive ? 'pointer-events-auto' : 'pointer-events-none'
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      {/* 1. Backdrop Overlay with smooth Fade transition */}
      <div
        className={cn(
          'fixed inset-0 bg-ink/60 backdrop-blur-xs transition-opacity duration-220 ease-out',
          isActive ? 'opacity-100' : 'opacity-0'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* 2. Modal Card with iOS-grade Scale & Lift spring animation */}
      <div
        className={cn(
          'relative z-10 w-full max-w-[calc(100vw-24px)] mx-auto bg-white border border-hairline rounded-2xl shadow-2xl overflow-hidden max-h-[88vh] sm:max-h-[85vh] flex flex-col will-change-transform',
          maxWidthClasses[maxWidth],
          isActive
            ? 'opacity-100 scale-100 translate-y-0 duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] transition-all'
            : 'opacity-0 scale-95 translate-y-3 duration-200 ease-in transition-all'
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header with Title and Close Button */}
        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-hairline flex items-center justify-between gap-4 shrink-0 bg-white/95 backdrop-blur-xs">
          <h3
            id={titleId}
            className="font-heading font-semibold text-[16px] sm:text-[17px] text-ink truncate pr-2"
          >
            {isOpen ? title : displayTitleRef.current}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-ink-secondary hover:text-ink hover:bg-offwhite active:bg-hairline flex items-center justify-center transition-colors shrink-0"
            aria-label="Close modal dialog"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain touch-pan-y">
          {isOpen ? children : displayChildrenRef.current}
        </div>
      </div>
    </div>
  );
}
