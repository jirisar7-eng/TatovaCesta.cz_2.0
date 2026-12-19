import React from 'react';
import { SeoHead } from '../SeoHead';
import { AiLoginNotice } from './AiLoginNotice';
import { useAiForms } from './forms/useAiForms';
import { FormsHeader } from './forms/FormsHeader';
import { TemplateSelection } from './forms/TemplateSelection';
import { ProfileForm } from './forms/ProfileForm';
import { AiRefineBar } from './forms/AiRefineBar';
import { DocumentPreview } from './forms/DocumentPreview';
import { FormsDisclaimer } from './forms/FormsDisclaimer';

interface AiFormsViewProps {
  onNavigate?: (path: string) => void;
}

export const AiFormsView: React.FC<AiFormsViewProps> = ({ onNavigate }) => {
  const {
    currentUser,
    profile, setProfile,
    childrenList, selectedChildId, handleSelectChild,
    childFirstName, setChildFirstName, childLastName, setChildLastName,
    childBirthDate, setChildBirthDate,
    courtAddress, setCourtAddress,
    childAddressMode, setChildAddressMode, childAddress, setChildAddress,
    selectedTemplateId, handleSelectTemplate,
    loadingEsbirka, esbirkaClause,
    customPrompt, setCustomPrompt, loadingAi, aiRefineError, lastCustomPrompt, handleAiRefine,
    copied, compiledText, generationError,
    handleGenerateDocument, handlePrintPdf, handleCopy, handleDownloadTxt, handleDownloadDocx,
  } = useAiForms();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SeoHead
        title="AI Generátor Právních Formulářů ČR • e-Sbírka • Táta má právo"
        description="Generátor opatrovnických návrhů na střídavou péči, předběžných opatření a vyjádření pro OSPOD propojený s e-Sbírkou a vaším reálným profilem."
        canonicalPath="/ai-formulare"
      />

      <AiLoginNotice onNavigate={onNavigate} />

      <FormsHeader currentUser={currentUser} handlePrintPdf={handlePrintPdf} onNavigate={onNavigate} />

      {/* Main Form Split Screen Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Form Controls & Variables (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <TemplateSelection
            selectedTemplateId={selectedTemplateId}
            handleSelectTemplate={handleSelectTemplate}
            loadingEsbirka={loadingEsbirka}
            esbirkaClause={esbirkaClause}
          />
          <ProfileForm
            profile={profile}
            setProfile={setProfile}
            childrenList={childrenList}
            selectedChildId={selectedChildId}
            handleSelectChild={handleSelectChild}
            childFirstName={childFirstName}
            setChildFirstName={setChildFirstName}
            childLastName={childLastName}
            setChildLastName={setChildLastName}
            childBirthDate={childBirthDate}
            setChildBirthDate={setChildBirthDate}
            childAddressMode={childAddressMode}
            setChildAddressMode={setChildAddressMode}
            childAddress={childAddress}
            setChildAddress={setChildAddress}
            courtAddress={courtAddress}
            setCourtAddress={setCourtAddress}
            handleGenerateDocument={handleGenerateDocument}
            generationError={generationError}
          />
          <AiRefineBar
            customPrompt={customPrompt}
            setCustomPrompt={setCustomPrompt}
            loadingAi={loadingAi}
            aiRefineError={aiRefineError}
            lastCustomPrompt={lastCustomPrompt}
            handleAiRefine={handleAiRefine}
          />
        </div>

        <DocumentPreview
          compiledText={compiledText}
          copied={copied}
          handleCopy={handleCopy}
          handleDownloadTxt={handleDownloadTxt}
          handleDownloadDocx={handleDownloadDocx}
          handlePrintPdf={handlePrintPdf}
        />
      </div>

      <FormsDisclaimer />
    </div>
  );
};
