import { apiFetch } from '../../../../utils/apiClient';
import { useState, useEffect, useCallback } from 'react';
import { DocumentExportService } from '../../../../services/documentExportService';
import { useAuth } from '../../../../context/AuthContext';
import { UserChild } from '../../../../types';
import { COURT_TEMPLATES } from '../../../../data/legalTemplates';

export const useAiForms = () => {
  const { currentUser } = useAuth();

  // User Profile Form Variables
  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    birthDate: '',
    street: '',
    city: '',
    zip: '',
    phone: '',
    email: '',
    courtName: '',
    caseNumber: '',
    exFirstName: '',
    exLastName: '',
    exStreet: '',
    exCity: '',
  });

  // Children State
  const [childrenList, setChildrenList] = useState<UserChild[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [childFirstName, setChildFirstName] = useState('');
  const [childLastName, setChildLastName] = useState('');
  const [childBirthDate, setChildBirthDate] = useState('');
  const [courtAddress, setCourtAddress] = useState('');
  const [childAddressMode, setChildAddressMode] = useState<'SAME_AS_MOTHER' | 'CUSTOM'>('SAME_AS_MOTHER');
  const [childAddress, setChildAddress] = useState('');
  const [caseLoaded, setCaseLoaded] = useState(false);


  // Selected Template
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('stridava-pece');

  // e-Sbírka Verification State
  const [esbirkaClause, setEsbirkaClause] = useState<string>('');
  const [esbirkaVerifiedDate, setEsbirkaVerifiedDate] = useState<string>('');
  const [loadingEsbirka, setLoadingEsbirka] = useState<boolean>(false);

  // AI Refinement State
  const [customPrompt, setCustomPrompt] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [copied, setCopied] = useState(false);
  const [aiRefineError, setAiRefineError] = useState<string | null>(null);
  const [lastCustomPrompt, setLastCustomPrompt] = useState<string>('');

  // Generated Text State
  const [compiledText, setCompiledText] = useState<string>('');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [editedTemplateContent, setEditedTemplateContent] = useState<string>('');

  const selectedTemplate = COURT_TEMPLATES.find((t) => t.id === selectedTemplateId) || COURT_TEMPLATES[0];

  // Initialize from URL params or sessionStorage context
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const templateParam = params.get('template') || params.get('sablon');
      if (templateParam && COURT_TEMPLATES.some((t) => t.id === templateParam)) {
        setSelectedTemplateId(templateParam);
      }

      const stored = sessionStorage.getItem('tatovapravo_form_context');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.templateId && COURT_TEMPLATES.some((t) => t.id === parsed.templateId)) {
          setSelectedTemplateId(parsed.templateId);
        }
        if (parsed.customPrompt) {
          setCustomPrompt(parsed.customPrompt);
        }
        sessionStorage.removeItem('tatovapravo_form_context');
      }
    } catch (e) {
      console.warn('Error reading form prefill context:', e);
    }
  }, []);

  // Fetch e-Sbírka Status
  const fetchEsbirkaStatus = useCallback(async () => {
    setLoadingEsbirka(true);
    try {
      const res = await apiFetch('/api/esbirka');
      if (res.ok) {
        const data = await res.json();
        setEsbirkaClause(data.verificationClause || 'Právní citace nebyly ověřeny v e-Sbírce — před odesláním je ověřte.');
        setEsbirkaVerifiedDate(data.verifiedDate || new Date().toLocaleDateString('cs-CZ'));
      } else {
        const today = new Date().toLocaleDateString('cs-CZ');
        setEsbirkaClause('Právní citace nebyly ověřeny v e-Sbírce — před odesláním je ověřte.');
        setEsbirkaVerifiedDate(today);
      }
    } catch {
      const today = new Date().toLocaleDateString('cs-CZ');
      setEsbirkaClause('Právní citace nebyly ověřeny v e-Sbírce — před odesláním je ověřte.');
      setEsbirkaVerifiedDate(today);
    } finally {
      setLoadingEsbirka(false);
    }
  }, []);

  useEffect(() => {
    fetchEsbirkaStatus();
  }, [fetchEsbirkaStatus]);

  // Load Real Profile, Children & Case from Auth / API
  useEffect(() => {
    if (!currentUser) return;

    // Prefill basic email/phone from currentUser
    setProfile((prev) => ({
      ...prev,
      email: currentUser.email || prev.email,
      phone: currentUser.phone || prev.phone,
    }));

    const token = localStorage.getItem('tatovacesta_auth_token');
    const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    const params = new URLSearchParams(window.location.search);
    const caseId = params.get('caseId');

    const loadFallbackProfile = () => {
      // Fetch Full Profile
      apiFetch(`/api/user/profile/${currentUser.id}`, { headers: authHeaders })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.profile) {
            const p = data.profile;
            setProfile((prev) => ({
              ...prev,
              firstName: p.firstName || prev.firstName,
              lastName: p.lastName || prev.lastName,
              birthDate: p.birthDate || prev.birthDate,
              street: p.address || prev.street,
              city: p.city || prev.city,
              zip: p.postalCode || prev.zip,
              phone: p.phone || currentUser.phone || prev.phone,
            }));
          }
        })
        .catch((e) => console.error('Error loading user profile:', e));

      // Fetch Children
      apiFetch(`/api/portal/children/${currentUser.id}`, { headers: authHeaders })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) {
            setChildrenList(data);
            const first = data[0];
            setSelectedChildId(first.id);
            setChildFirstName(first.firstName || first.name || '');
            setChildLastName(first.lastName || '');
            setChildBirthDate(first.birthDate || '');
          }
        })
        .catch((e) => console.error('Error loading children:', e));
    };

    if (caseId) {
      apiFetch(`/api/cases/${caseId}`, { headers: authHeaders })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json && json.data) {
            const c = json.data;
            setCaseLoaded(true);

            // Court lookup
            let foundCourt = '';
            if (c.court) {
              foundCourt = c.court;

              // Only override address if not already manually set
              apiFetch(`/api/subjekty/lookup?name=${encodeURIComponent(c.court)}`)
                .then(res => {
                  if (!res.ok) throw new Error('Not found');
                  return res.json();
                })
                .then(cData => {
                  if (cData && cData.address) {
                    // Mělo by nastavit pouze pokud uživatel mezitím sám adresu nenapsal,
                    // ale v kontextu initial loadu je courtAddress zatím prázdná, takže to můžeme setnout.
                    setCourtAddress(prev => prev ? prev : cData.address);
                    setProfile(prev => ({ ...prev, courtName: cData.name || c.court }));
                  }
                })
                .catch(() => {});
            }

            // Ex / Mother
            const mother = (c.participants || []).find((p: any) => p.role === 'MATKA');
            let mFirst = '', mLast = '', mAddr = '';
            if (mother) {
              const nameParts = (mother.name || '').split(' ');
              if (nameParts.length > 1) {
                mLast = nameParts.pop() || '';
                mFirst = nameParts.join(' ');
              } else {
                mFirst = mother.name;
              }
              mAddr = mother.address || '';
            }

            setProfile((prev) => ({
              ...prev,
              caseNumber: c.caseNumber || prev.caseNumber,
              courtName: foundCourt || prev.courtName,
              exFirstName: mFirst || prev.exFirstName,
              exLastName: mLast || prev.exLastName,
              exStreet: mAddr || prev.exStreet,
            }));

            // Children
            if (c.children && c.children.length > 0) {
              setChildrenList(c.children);
              const first = c.children[0];
              setSelectedChildId(first.id);
              setChildFirstName(first.firstName || '');
              setChildLastName(first.lastName || '');
              setChildBirthDate(first.dateOfBirth || '');
              setChildAddressMode(first.addressMode || 'SAME_AS_MOTHER');
              setChildAddress(first.address || '');
            }

            // Load Father's info from owner profile fallback
            apiFetch(`/api/user/profile/${c.ownerId || currentUser.id}`, { headers: authHeaders })
              .then(r => r.ok ? r.json() : null)
              .then(pData => {
                 if (pData && pData.profile) {
                    const p = pData.profile;
                    setProfile(prev => ({
                      ...prev,
                      firstName: p.firstName || prev.firstName,
                      lastName: p.lastName || prev.lastName,
                      birthDate: p.birthDate || prev.birthDate,
                      street: p.address || prev.street,
                      city: p.city || prev.city,
                      zip: p.postalCode || prev.zip,
                    }));
                 }
              });

          } else {
            loadFallbackProfile();
          }
        })
        .catch((e) => {
          console.error('Error loading case:', e);
          loadFallbackProfile();
        });
    } else {
      loadFallbackProfile();
    }
  }, [currentUser]);

  // Handle Child Selection
  const handleSelectChild = (childId: string) => {
    setSelectedChildId(childId);
    const child = childrenList.find((c) => c.id === childId);
    if (child) {
      setChildFirstName(child.firstName || child.name || '');
      setChildLastName(child.lastName || '');
      setChildBirthDate(child.birthDate || '');
    }
  };

  // Compile document template with current variables
  const compileDocumentText = useCallback(
    (rawTemplate: string) => {
      const currentDateStr = new Date().toLocaleDateString('cs-CZ');
      const clause = esbirkaClause || 'Právní citace nebyly ověřeny v e-Sbírce — před odesláním je ověřte.';
      const finalChildAddress = childAddressMode === 'SAME_AS_MOTHER' ? profile.exStreet.trim() : childAddress.trim();

      let template = rawTemplate.replace(/\[Adresa příslušného okresního soudu\]/g, '{{court.address}}');

      return template
        .replace(/\{\{user\.firstName\}\}/g, profile.firstName.trim() || '[Jméno otce]')
        .replace(/\{\{user\.lastName\}\}/g, profile.lastName.trim() || '[Příjmení otce]')
        .replace(/\{\{user\.birthDate\}\}/g, profile.birthDate.trim() || '[Datum nar. otce]')
        .replace(/\{\{user\.street\}\}/g, profile.street.trim() || '[Ulice a č.p.]')
        .replace(/\{\{user\.city\}\}/g, profile.city.trim() || '[Město]')
        .replace(/\{\{user\.zip\}\}/g, profile.zip.trim() || '[PSČ]')
        .replace(/\{\{user\.phone\}\}/g, profile.phone.trim() || '[Telefon]')
        .replace(/\{\{user\.email\}\}/g, profile.email.trim() || '[E-mail]')
        .replace(/\{\{court\.name\}\}/g, profile.courtName.trim() || '[Místně příslušný okresní soud]')
        .replace(/\{\{court\.address\}\}/g, courtAddress.trim() || '[Adresa soudu]')
        .replace(/\{\{case\.number\}\}/g, profile.caseNumber.trim() || '[Spisová značka]')
        .replace(/\{\{ex\.firstName\}\}/g, profile.exFirstName.trim() || '[Jméno matky]')
        .replace(/\{\{ex\.lastName\}\}/g, profile.exLastName.trim() || '[Příjmení matky]')
        .replace(/\{\{ex\.street\}\}/g, profile.exStreet.trim() || '[Adresa matky]')
        .replace(/\{\{ex\.fullAddress\}\}/g, profile.exStreet.trim() || '[Adresa matky]')
        .replace(/\{\{ex\.city\}\}/g, profile.exCity.trim() || '')
        .replace(/\{\{child\.firstName\}\}/g, childFirstName.trim() || '[Jméno dítěte]')
        .replace(/\{\{child\.lastName\}\}/g, childLastName.trim() || '[Příjmení dítěte]')
        .replace(/\{\{child\.birthDate\}\}/g, childBirthDate.trim() || '[Datum nar. dítěte]')
        .replace(/\{\{child\.address\}\}/g, finalChildAddress || '[Adresa dítěte]')
        .replace(/\{\{current\.date\}\}/g, currentDateStr)
        .replace(/\{\{esbirka\.clause\}\}/g, clause);
    },
    [profile, childFirstName, childLastName, childBirthDate, childAddressMode, childAddress, courtAddress, esbirkaClause]
  );

  // Update compiled text on template / variable changes
  useEffect(() => {
    const raw = editedTemplateContent || selectedTemplate.content;
    setCompiledText(compileDocumentText(raw));
  }, [editedTemplateContent, selectedTemplate, compileDocumentText]);

  // Select Template
  const handleSelectTemplate = (id: string) => {
    setSelectedTemplateId(id);
    const tmpl = COURT_TEMPLATES.find((t) => t.id === id);
    if (tmpl) {
      setEditedTemplateContent(tmpl.content);
    }
  };

  // Generate Document Action Button
  const validateGeneratedDocument = (text: string) => {
    const missing = [];
    if (text.includes('[Jméno otce]')) missing.push('Jméno otce');
    if (text.includes('[Příjmení otce]')) missing.push('Příjmení otce');
    if (text.includes('[Datum nar. otce]')) missing.push('Datum narození otce');
    if (text.includes('[Ulice a č.p.]')) missing.push('Ulice otce');
    if (text.includes('[Město]')) missing.push('Město otce');
    if (text.includes('[PSČ]')) missing.push('PSČ otce');
    if (text.includes('[Místně příslušný okresní soud]')) missing.push('Soud');
    if (text.includes('[Adresa soudu]')) missing.push('Adresa soudu');
    if (text.includes('[Spisová značka]')) missing.push('Spisová značka');
    if (text.includes('[Jméno matky]')) missing.push('Jméno matky');
    if (text.includes('[Příjmení matky]')) missing.push('Příjmení matky');
    if (text.includes('[Adresa matky]')) missing.push('Adresa matky');
    if (text.includes('[Jméno dítěte]')) missing.push('Jméno dítěte');
    if (text.includes('[Příjmení dítěte]')) missing.push('Příjmení dítěte');
    if (text.includes('[Datum nar. dítěte]')) missing.push('Datum nar. dítěte');
    if (text.includes('[Adresa dítěte]')) missing.push('Adresa dítěte');
    if (text.includes('[Telefon]')) missing.push('Telefon');
    if (text.includes('[E-mail]')) missing.push('E-mail');
    // Jakýkoli další nevyplněný zástupný text v šabloně.
    for (const m of text.matchAll(/\[([^\]\n]{2,60})\]/g)) {
      if (!missing.some((x) => m[1].toLowerCase().includes(x.toLowerCase()))) missing.push(m[1]);
    }
    return [...new Set(missing)];
  };

  const handleGenerateDocument = () => {
    const raw = editedTemplateContent || selectedTemplate.content;
    const result = compileDocumentText(raw);

    const missingFields = validateGeneratedDocument(result);
    if (profile.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) {
      missingFields.unshift('Platný e-mail');
    }
    if (missingFields.length > 0) {
      // Nevygenerujeme hotové podání z prázdného formuláře a neodskočíme
      // od formuláře pryč; chyba zůstane viditelná u tlačítka.
      setGenerationError('Dokument zatím nelze vygenerovat. Doplňte prosím: ' + missingFields.join(', ') + '.');
      return;
    }
    setGenerationError(null);
    setCompiledText(result);

    // Scroll smooth to document preview area
    const el = document.getElementById('document-preview-pane');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // AI Refine Document Handler
  const handleAiRefine = async (retryPrompt?: string) => {
    const promptToUse = typeof retryPrompt === 'string' ? retryPrompt : customPrompt;
    if (!promptToUse.trim() || loadingAi) return;
    setLoadingAi(true);
    setAiRefineError(null);
    setLastCustomPrompt(promptToUse);

    try {
      const currentText = compiledText;
      const res = await apiFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'user',
              content: `Dopracuj následující právní podání podle tohoto požadavku: "${promptToUse}". Zachovej formát a strukturu podání k opatrovnickému soudu ČR a nezapomeň na konečnou doložku e-Sbírky.\n\nDokument:\n${currentText}`,
            },
          ],
          mode: 'forms',
        }),
      });

      if (!res.ok) {
        throw new Error(`AI služba vrátila chybu ${res.status}`);
      }

      const data = await res.json();
      if (data.reply) {
        setEditedTemplateContent(data.reply);
        setCustomPrompt('');
      } else {
        throw new Error(data.error || 'Neznámá chyba AI odpovedi');
      }
    } catch (err: any) {
      console.error('AI Refine error:', err);
      setAiRefineError(err.message || 'AI úprava se nezdařila. Rozpracovaný obsah podání zůstal nezměněn.');
    } finally {
      setLoadingAi(false);
    }
  };

  // Copy Text
  const handleCopy = async () => {
    const success = await DocumentExportService.copyToClipboard(compiledText);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Clean Print / Export to PDF Window
  const handlePrintPdf = () => {
    DocumentExportService.printPdf(compiledText);
  };

  // Download TXT
  const handleDownloadTxt = () => {
    DocumentExportService.downloadTxt(compiledText, `${selectedTemplate.id}-podani.txt`);
  };

  const handleDownloadDocx = async () => {
    await DocumentExportService.downloadDocx(compiledText, `${selectedTemplate.id}-podani.docx`);
  };

  return {
    currentUser,
    profile, setProfile,
    childrenList, selectedChildId, handleSelectChild,
    childFirstName, setChildFirstName, childLastName, setChildLastName,
    childBirthDate, setChildBirthDate,
    courtAddress, setCourtAddress,
    childAddressMode, setChildAddressMode, childAddress, setChildAddress,
    caseLoaded, esbirkaVerifiedDate,
    selectedTemplateId, handleSelectTemplate,
    loadingEsbirka, esbirkaClause,
    customPrompt, setCustomPrompt, loadingAi, aiRefineError, lastCustomPrompt, handleAiRefine,
    copied, compiledText,
    generationError,
    handleGenerateDocument, handlePrintPdf, handleCopy, handleDownloadTxt, handleDownloadDocx,
  };
};

export type AiFormsState = ReturnType<typeof useAiForms>;
