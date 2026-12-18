import React from 'react';
import { useEsbirkaAdminPanel } from './esbirka/useEsbirkaAdminPanel';
import { EsbirkaHeader } from './esbirka/EsbirkaHeader';
import { EsbirkaStatusSection } from './esbirka/EsbirkaStatusSection';
import { EsbirkaLawsSection } from './esbirka/EsbirkaLawsSection';
import { EsbirkaAuditsSection } from './esbirka/EsbirkaAuditsSection';
import { EsbirkaStatsSection } from './esbirka/EsbirkaStatsSection';

export const EsbirkaAdminPanel: React.FC = () => {
  const esbirka = useEsbirkaAdminPanel();

  return (
    <div className="space-y-6">
      <EsbirkaHeader esbirka={esbirka} />

      {/* RENDER ACTIVE SUBTAB */}

      <EsbirkaStatusSection esbirka={esbirka} />
      <EsbirkaLawsSection esbirka={esbirka} />
      <EsbirkaAuditsSection esbirka={esbirka} />
      <EsbirkaStatsSection esbirka={esbirka} />
    </div>
  );
};
