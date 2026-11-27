import React from 'react';
import { LoadingState } from '@/components/ui/LoadingState';

export default function Loading() {
  return (
    <LoadingState
      message="Loading NYULI Foods..."
      subtext="Preparing export catalog &amp; consignment records..."
      fullScreen={true}
    />
  );
}
