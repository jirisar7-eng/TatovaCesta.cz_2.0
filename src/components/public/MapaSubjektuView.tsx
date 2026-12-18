import React from 'react';
import { SeoHead } from './SeoHead';
import { useMapaSubjektu } from './mapa/useMapaSubjektu';
import { MapaHeader } from './mapa/MapaHeader';
import { MapaNotices } from './mapa/MapaNotices';
import { MapaMainContent } from './mapa/MapaMainContent';
import { MapaDetailModal } from './mapa/MapaDetailModal';
import { MapaReviewModal } from './mapa/MapaReviewModal';
import { MapaAddPracovnikModal } from './mapa/MapaAddPracovnikModal';

interface MapaSubjektuViewProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}


export const MapaSubjektuView: React.FC<MapaSubjektuViewProps> = ({
  currentPath = '',
  onNavigate,
}) => {
  const mapa = useMapaSubjektu(currentPath, onNavigate);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <SeoHead
        title="Mapa opatrovnických subjektů ČR"
        description="Interaktivní geografická mapa opatrovnických soudů, OSPOD, soudních znalců, advokátů a krizových poraden po celé ČR."
        canonicalPath="/mapa-subjektu"
      />
      <MapaHeader mapa={mapa} />
      <MapaNotices mapa={mapa} />
      <MapaMainContent mapa={mapa} />
      <MapaDetailModal mapa={mapa} />
      <MapaReviewModal mapa={mapa} />
      <MapaAddPracovnikModal mapa={mapa} />
    </div>
  );
};
