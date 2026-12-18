import React from 'react';
import { SeoHead } from './SeoHead';
import { useRegistrSubjektu } from './registr/useRegistrSubjektu';
import { RegistrHeader } from './registr/RegistrHeader';
import { RegistrAresCard } from './registr/RegistrAresCard';
import { RegistrList } from './registr/RegistrList';
import { RegistrDetailModal } from './registr/RegistrDetailModal';
import { RegistrReviewModal } from './registr/RegistrReviewModal';
import { RegistrAddSubjektModal } from './registr/RegistrAddSubjektModal';
import { RegistrAddPracovnikModal } from './registr/RegistrAddPracovnikModal';
import { RegistrPracovnikRatingModal } from './registr/RegistrPracovnikRatingModal';

export const RegistrSubjektu: React.FC<{ onNavigate?: (path: string) => void }> = ({ onNavigate }) => {
  const registr = useRegistrSubjektu(onNavigate);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SeoHead
        title="Registr & Hodnocení opatrovnických subjektů"
        description="Transparentní registr soudců, orgánů OSPOD, znalců a rodinných advokátů. Ověřené zkušenosti rodičů s podporou střídavé péče a dodržováním práv dítěte."
        canonicalPath="/registr-subjektu"
      />
      <RegistrHeader registr={registr} />
      <RegistrAresCard registr={registr} />
      <RegistrList registr={registr} />
      <RegistrDetailModal registr={registr} />
      <RegistrReviewModal registr={registr} />
      <RegistrAddSubjektModal registr={registr} />
      <RegistrAddPracovnikModal registr={registr} />
      <RegistrPracovnikRatingModal registr={registr} />
    </div>
  );
};
