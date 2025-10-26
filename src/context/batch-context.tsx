
'use client';

import React, { createContext, useState, useContext, useEffect, ReactNode, useCallback } from 'react';
import type { Batch } from '@/lib/definitions';
import { useUser } from './user-context';

interface BatchContextType {
  selectedBatch: Batch | null;
  setSelectedBatch: (batch: Batch | null) => void;
  batches: Batch[];
  setBatches: React.Dispatch<React.SetStateAction<Batch[]>>;
}

const BatchContext = createContext<BatchContextType | undefined>(undefined);

export const BatchProvider = ({ children }: { children: ReactNode }) => {
  const [selectedBatch, setSelectedBatchState] = useState<Batch | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const { user } = useUser();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedBatchId = localStorage.getItem('selectedBatchId');
      if (storedBatchId) {
        // We can't fully restore the batch object here without fetching it,
        // but the layout effect will fetch and set the full object.
        // This is mainly to preserve the ID across reloads.
      }
    }
  }, []);
  
  // Clear selected batch on logout
  useEffect(() => {
    if (!user) {
        setSelectedBatchState(null);
        if (typeof window !== 'undefined') {
            localStorage.removeItem('selectedBatchId');
        }
    }
  }, [user]);

  const setSelectedBatch = useCallback((batch: Batch | null) => {
    setSelectedBatchState(batch);
    if (typeof window !== 'undefined') {
      if (batch) {
        localStorage.setItem('selectedBatchId', batch.id.toString());
      } else {
        localStorage.removeItem('selectedBatchId');
      }
    }
  }, []);

  return (
    <BatchContext.Provider value={{ selectedBatch, setSelectedBatch, batches, setBatches }}>
      {children}
    </BatchContext.Provider>
  );
};

export const useBatch = () => {
  const context = useContext(BatchContext);
  if (context === undefined) {
    throw new Error('useBatch must be used within a BatchProvider');
  }
  return context;
};
