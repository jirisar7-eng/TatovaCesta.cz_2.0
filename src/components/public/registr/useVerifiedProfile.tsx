import React from 'react';
import { Subjekt } from '../../../types';

// Odvozené hodnoty ověřeného profilu vybraného subjektu (přesunuto z RegistrSubjektu).
export const useVerifiedProfile = (selectedSubjekt: Subjekt | null) => {
  // Validated safe external booking URL (must be http/https, no javascript: or HTML)
  const safeBookingUrl = React.useMemo(() => {
    const url = selectedSubjekt?.verifiedProfile?.bookingUrl;
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return null;
  }, [selectedSubjekt?.verifiedProfile?.bookingUrl]);

  // Human-readable submission methods mapping
  const formattedSubmissionMethods = React.useMemo(() => {
    const raw = selectedSubjekt?.verifiedProfile?.submissionMethods;
    if (!raw) return [];
    let list: string[] = [];
    if (Array.isArray(raw)) {
      list = raw;
    } else if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed;
        else list = [raw];
      } catch {
        list = raw.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }
    return list.map((m) => {
      switch (m) {
        case 'DATA_BOX':
          return 'Datová schránka';
        case 'POST':
          return 'Pošta';
        case 'IN_PERSON':
          return 'Osobně na podatelně';
        case 'EMAIL_SIGNED':
          return 'E-mail s uznávaným el. podpisem';
        default:
          return m;
      }
    });
  }, [selectedSubjekt?.verifiedProfile?.submissionMethods]);

  // Structured rendering of opening hours
  const renderedOpeningHours = React.useMemo(() => {
    const vp = selectedSubjekt?.verifiedProfile;
    if (!vp) return null;
    const hoursData = vp.openingHours;
    const rawData = vp.openingHoursRaw;
    if (!hoursData && !rawData) return null;

    let parsed = hoursData;
    if (typeof parsed === 'string') {
      try {
        parsed = JSON.parse(parsed);
      } catch {
        // keep as string
      }
    }

    const DAY_CONFIG = [
      { key: 'monday', label: 'Pondělí' },
      { key: 'tuesday', label: 'Úterý' },
      { key: 'wednesday', label: 'Středa' },
      { key: 'thursday', label: 'Čtvrtek' },
      { key: 'friday', label: 'Pátek' },
      { key: 'saturday', label: 'Sobota' },
      { key: 'sunday', label: 'Neděle' },
    ];

    if (parsed && typeof parsed === 'object' && ('monday' in parsed || 'tuesday' in parsed)) {
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
            {DAY_CONFIG.map(({ key, label }) => {
              const day = (parsed as any)[key];
              if (!day) return null;
              return (
                <div key={key} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0 text-slate-700">
                  <span className="font-semibold text-slate-800">{label}</span>
                  <span className="text-right">
                    {day.isOpen && Array.isArray(day.intervals) && day.intervals.length > 0 ? (
                      <span className="font-medium">
                        {day.intervals.map((iv: any, i: number) => (
                          <span key={i} className="inline-block ml-1.5 first:ml-0">
                            {iv.from}–{iv.to}
                            {iv.type === 'APPOINTMENT_ONLY' && (
                              <span className="text-[10px] text-amber-700 ml-1 font-normal">(pouze pro objednané)</span>
                            )}
                            {iv.type === 'FILING_OFFICE' && (
                              <span className="text-[10px] text-indigo-700 ml-1 font-normal">(podatelna)</span>
                            )}
                          </span>
                        ))}
                        {day.note && <span className="text-[10px] text-slate-400 block sm:inline sm:ml-1 font-normal">({day.note})</span>}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">Zavřeno</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
          {parsed.irregularScheduleNote && (
            <p className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-100">
              Poznámka: {parsed.irregularScheduleNote}
            </p>
          )}
        </div>
      );
    }

    const textVal = typeof hoursData === 'string' ? hoursData : rawData;
    if (textVal) {
      return (
        <pre className="text-xs text-slate-700 whitespace-pre-wrap font-sans bg-slate-50 p-2.5 rounded-lg border border-slate-100">
          {textVal}
        </pre>
      );
    }

    return null;
  }, [selectedSubjekt?.verifiedProfile]);

  return { safeBookingUrl, formattedSubmissionMethods, renderedOpeningHours };
};
