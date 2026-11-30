'use client';

import { useEffect } from 'react';

/**
 * Custom hook to dynamically set the document and browser tab title from a specific page or component.
 * Ensures the title is consistently suffixed with '| NYULI Foods' if not already present.
 */
export function usePageTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title || typeof document === 'undefined') return;

    const formatted = title.includes('NYULI Foods') ? title : `${title} | NYULI Foods`;
    document.title = formatted;
  }, [title]);
}
