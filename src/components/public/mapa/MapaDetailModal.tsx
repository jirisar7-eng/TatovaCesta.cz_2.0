import React from 'react';
import {
  X,
} from 'lucide-react';
import { MapaDetailHeader } from './MapaDetailHeader';
import { MapaDetailVerified } from './MapaDetailVerified';
import { MapaDetailWorkers } from './MapaDetailWorkers';
import { MapaDetailReviews } from './MapaDetailReviews';
import type { MapaState } from './useMapaSubjektu';
import { SubjektZdrojInfo } from '../SubjektZdrojInfo';

export const MapaDetailModal: React.FC<{ mapa: MapaState }> = ({ mapa }) => {
  const {
    detailSubjekt,
    setDetailSubjekt,
  } = mapa;
  return (
    <>
      {/* DETAIL MODAL */}
      {detailSubjekt && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setDetailSubjekt(null)}
              className="absolute right-5 top-5 text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <MapaDetailHeader mapa={mapa} />
            <SubjektZdrojInfo subjekt={detailSubjekt} />
            <MapaDetailVerified mapa={mapa} />
            <MapaDetailWorkers mapa={mapa} />
            <MapaDetailReviews mapa={mapa} />
          </div>
        </div>
      )}
    </>
  );
};
