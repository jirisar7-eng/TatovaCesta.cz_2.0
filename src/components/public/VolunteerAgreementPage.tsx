import React from 'react';
import { SeoHead } from './SeoHead';
import { useVolunteerAgreement } from './volunteerAgreement/useVolunteerAgreement';
import { AgreementTopControls } from './volunteerAgreement/AgreementTopControls';
import { VolunteerInfoCard } from './volunteerAgreement/VolunteerInfoCard';
import { PageTabSelector } from './volunteerAgreement/PageTabSelector';
import { DocumentHeader } from './volunteerAgreement/DocumentHeader';
import { AgreementPage1 } from './volunteerAgreement/AgreementPage1';
import { AgreementPage2 } from './volunteerAgreement/AgreementPage2';
import { AgreementPage3 } from './volunteerAgreement/AgreementPage3';
import { AgreementPage4 } from './volunteerAgreement/AgreementPage4';
import { AgreementPage5 } from './volunteerAgreement/AgreementPage5';
import { SignatureForm } from './volunteerAgreement/SignatureForm';

interface VolunteerAgreementPageProps {
  onNavigate?: (path: string) => void;
}

export const VolunteerAgreementPage: React.FC<VolunteerAgreementPageProps> = ({ onNavigate }) => {
  const agreement = useVolunteerAgreement();
  const { printRef } = agreement;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <SeoHead
        title="Dohoda o dobrovolné spolupráci • e-Smlouva Synthesis OS"
        description="Oficiální e-Smlouva projektu Táta má právo / Synthesis OS: Dohoda o dobrovolné spolupráci, mlčenlivosti (NDA), ochraně informací, licenci k výstupům a GDPR."
        canonicalPath="/dohoda-o-spolupraci"
      />

      <div className="max-w-5xl mx-auto space-y-6">
        <AgreementTopControls agreement={agreement} onNavigate={onNavigate} />

        <VolunteerInfoCard agreement={agreement} />

        <PageTabSelector agreement={agreement} />

        {/* ========================================================================= */}
        {/* DOCUMENT CONTENT PRINT CONTAINER */}
        {/* ========================================================================= */}
        <div ref={printRef} className="bg-white p-6 sm:p-12 rounded-3xl border border-slate-300 shadow-md space-y-8 text-slate-800 text-sm leading-relaxed print:p-0 print:border-none print:shadow-none">
          <DocumentHeader agreement={agreement} />

          <AgreementPage1 agreement={agreement} />

          <AgreementPage2 agreement={agreement} />

          <AgreementPage3 agreement={agreement} />

          <AgreementPage4 agreement={agreement} />

          <AgreementPage5 agreement={agreement} />
        </div>

        <SignatureForm agreement={agreement} onNavigate={onNavigate} />
      </div>
    </div>
  );
};
