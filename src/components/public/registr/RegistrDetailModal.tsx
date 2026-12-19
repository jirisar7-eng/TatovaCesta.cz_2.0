import React from 'react';
import {
  X,
} from 'lucide-react';
import { RegistrDetailHeader } from './RegistrDetailHeader';
import { RegistrDetailVerified } from './RegistrDetailVerified';
import { RegistrDetailWorkers } from './RegistrDetailWorkers';
import { RegistrDetailReviews } from './RegistrDetailReviews';
import type { RegistrState } from './useRegistrSubjektu';
import { SubjektZdrojInfo } from '../SubjektZdrojInfo';

export const RegistrDetailModal: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    selectedSubjekt,
    setSelectedSubjekt,
  } = registr;
  return (
    <>
      {/* DETAIL MODAL */}
      {selectedSubjekt && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedSubjekt(null)}
              className="absolute right-5 top-5 text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <RegistrDetailHeader registr={registr} />
            <SubjektZdrojInfo subjekt={selectedSubjekt} />
            <RegistrDetailVerified registr={registr} />
            <RegistrDetailWorkers registr={registr} />
            <RegistrDetailReviews registr={registr} />
          </div>
        </div>
      )}
    </>
  );
};
