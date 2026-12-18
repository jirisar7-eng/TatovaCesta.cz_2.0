import React from 'react';
import { FileCode, Copy, Check, Printer, Download, Eye } from 'lucide-react';
import { AiFormsState } from './useAiForms';

type DocumentPreviewProps = Pick<AiFormsState, 'compiledText' | 'copied' | 'handleCopy' | 'handleDownloadTxt' | 'handleDownloadDocx' | 'handlePrintPdf'>;

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({ compiledText, copied, handleCopy, handleDownloadTxt, handleDownloadDocx, handlePrintPdf }) => (
  <>
    {/* Right Column: Live Document Preview (7 cols) */}
    <div
      id="document-preview-pane"
      className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden"
    >
      {/* Top Bar Actions */}
      <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-indigo-600" />
          <strong className="text-xs font-extrabold text-slate-900">
            Živý náhled vygenerovaného návrhu
          </strong>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="px-3.5 py-1.5 bg-white border border-slate-300 text-slate-800 rounded-xl text-xs font-bold hover:bg-slate-100 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-600 font-extrabold">Zkopírováno</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Kopírovat text</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownloadTxt}
            className="px-3.5 py-1.5 bg-slate-800 text-white rounded-xl text-xs font-extrabold hover:bg-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>TXT</span>
          </button>

          <button
            onClick={handleDownloadDocx}
            className="px-3.5 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-extrabold hover:bg-blue-500 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>DOCX</span>
          </button>

          <button
            onClick={handlePrintPdf}
            className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-extrabold hover:bg-indigo-500 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Export PDF / Tisk</span>
          </button>
        </div>
      </div>

      {/* Document Content View */}
      <div className="p-6 sm:p-8 flex-1 overflow-y-auto bg-slate-100/60">
        <div className="bg-white p-6 sm:p-10 rounded-2xl border border-slate-200 shadow-sm min-h-[600px] text-xs leading-relaxed text-slate-900 font-serif whitespace-pre-wrap selection:bg-indigo-100 selection:text-indigo-900">
          {compiledText}
        </div>
      </div>
    </div>
  </>
);
