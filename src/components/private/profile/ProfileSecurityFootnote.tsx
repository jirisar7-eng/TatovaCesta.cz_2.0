import React from 'react';
import {
  ShieldAlert,
} from 'lucide-react';

export const ProfileSecurityFootnote: React.FC = () => {
  return (
    <>
      {/* Security Info Footnote */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 border border-slate-800 flex items-start gap-3 mt-8">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-300 leading-relaxed">
          Uživatelské účty a bezpečnostní údaje jsou šifrovány. Portál "Táta má právo" striktně chrání vaše soukromí a vaše kontakty nikdy nepředává třetím osobám.
        </p>
      </div>
    </>
  );
};
