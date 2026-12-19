import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';

export interface MailboxItem {
  username: string;
  name: string;
  active: number | boolean | string;
  quota: number;
  quota_used?: number;
  domain?: string;
  local_part?: string;
  created?: string;
  messages?: number;
}

export interface HealthInfo {
  status: 'OK' | 'UNAVAILABLE' | 'UNAUTHORIZED' | 'MISCONFIGURED' | 'TIMEOUT';
  healthy: boolean;
  httpStatus?: number;
  latencyMs?: number;
  publicUrl: string;
  dnsHostname?: string;
  targetPort?: number;
  targetKind?: 'internal' | 'public';
  errorCategory?: string;
  attempts?: Array<{ target: 'internal' | 'public'; category: string; durationMs: number; httpStatus?: number }>;
  sniHostname?: string;
  tlsValidation?: boolean;
  tlsValidationNote?: string;
  apiKeyConfigured: boolean;
  mailboxesCount?: number;
  message: string;
}

export const useMailcowManager = (initialName = '') => {
  const [mailboxes, setMailboxes] = useState<MailboxItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [hasLoadedSuccessfully, setHasLoadedSuccessfully] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Diagnostics / Health check state
  const [healthInfo, setHealthInfo] = useState<HealthInfo | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [showHealthModal, setShowHealthModal] = useState(false);

  // Form states
  const [formName, setFormName] = useState(initialName);
  const [formLocalPart, setFormLocalPart] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formQuota, setFormQuota] = useState(3072); // 3GB default
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Password change modal state
  const [passwordModal, setPasswordModal] = useState<{ email: string; newPass: string; visible: boolean } | null>(null);
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);

  // Synchronize initialName
  useEffect(() => {
    if (initialName) {
      setFormName(initialName);
      // Auto suggest local_part from name (e.g. "Pavel Novák" -> "pavel.novak")
      const normalized = initialName
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '.')
        .replace(/\.+/g, '.')
        .replace(/^\.|\.$/g, '');
      if (normalized) {
        setFormLocalPart(normalized);
      }
    }
  }, [initialName]);

  const generateRandomPassword = (): string => {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const nums = '23456789';
    const syms = '!@#$%*_-';
    const allChars = upper + lower + nums + syms;

    const length = 18;
    const randomValues = new Uint32Array(length);
    window.crypto.getRandomValues(randomValues);

    const passwordArray = [
      upper[randomValues[0] % upper.length],
      lower[randomValues[1] % lower.length],
      nums[randomValues[2] % nums.length],
      syms[randomValues[3] % syms.length],
    ];

    for (let i = 4; i < length; i++) {
      passwordArray.push(allChars[randomValues[i] % allChars.length]);
    }

    const shuffleValues = new Uint32Array(length);
    window.crypto.getRandomValues(shuffleValues);
    for (let i = passwordArray.length - 1; i > 0; i--) {
      const j = shuffleValues[i] % (i + 1);
      const temp = passwordArray[i];
      passwordArray[i] = passwordArray[j];
      passwordArray[j] = temp;
    }

    return passwordArray.join('');
  };

  const handleGenerateFormPassword = () => {
    const generated = generateRandomPassword();
    setFormPassword(generated);
    setShowPassword(true);
  };

  const fetchMailboxes = async () => {
    setLoading(true);
    setError(null);
    setErrorCode(null);
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch('/api/mailcow/mailboxes', {
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
      });

      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const errText = await res.text().catch(() => '');
        console.error('[MailcowManager] Neplatná odpověď serveru:', errText);
        setErrorCode('MAILCOW_UNAVAILABLE');
        throw new Error('API endpoint nevrátil JSON data.');
      }

      const data = await res.json();
      if (!res.ok || data.success === false) {
        setErrorCode(data.error || 'MAILCOW_UNAVAILABLE');
        throw new Error(data.message || data.error || `Chyba serveru (${res.status})`);
      }

      // Support { success: true, mailboxes: [...] } as well as raw array [...]
      const mailboxList = Array.isArray(data.mailboxes)
        ? data.mailboxes
        : Array.isArray(data)
        ? data
        : typeof data === 'object' && data !== null
        ? Object.values(data).filter((v: any) => v && typeof v === 'object' && v.username)
        : [];

      setMailboxes(mailboxList);
      setHasLoadedSuccessfully(true);
    } catch (e: any) {
      setError(e.message || 'Chyba připojení k serveru.');
    } finally {
      setLoading(false);
    }
  };

  const runHealthCheck = async () => {
    setHealthLoading(true);
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch('/api/mailcow/health', {
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();
      if (data.health) {
        setHealthInfo(data.health);
      }
    } catch (e: any) {
      setHealthInfo({
        status: 'UNAVAILABLE',
        healthy: false,
        publicUrl: 'https://mail.tatovacesta.cz',
        targetKind: 'public',
        attempts: [],
        apiKeyConfigured: false,
        message: e.message || 'Nepodařilo se odeslat diagnostický požadavek.',
      });
    } finally {
      setHealthLoading(false);
      setShowHealthModal(true);
    }
  };

  useEffect(() => {
    fetchMailboxes();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formLocalPart.trim()) {
      setError('Zadejte prosím název schránky (před @tatovacesta.cz).');
      return;
    }
    if (!formPassword.trim()) {
      setError('Zadejte prosím heslo pro novou schránku.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    const email = `${formLocalPart.toLowerCase().trim()}@tatovacesta.cz`;
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch('/api/mailcow/mailboxes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          local_part: formLocalPart.trim(),
          domain: 'tatovacesta.cz',
          name: formName.trim(),
          password: formPassword,
          quota: formQuota,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.message || data.error || `Chyba serveru (${res.status})`);
      }

      setSuccess(`Schránka ${email} byla úspěšně vytvořena v Mailcow.`);
      setFormLocalPart('');
      setFormName('');
      setFormPassword('');
      fetchMailboxes();
    } catch (e: any) {
      setError(e.message || 'Vytvoření schránky selhalo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (email: string) => {
    if (!window.confirm(`Opravdu chcete trvale smazat schránku ${email} v Mailcow? Tato akce je nevratná.`)) return;

    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch(`/api/mailcow/mailboxes/${encodeURIComponent(email)}`, {
        method: 'DELETE',
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.message || data.error || `Chyba při mazání schránky (${res.status})`);
      }

      setSuccess(`Schránka ${email} byla úspěšně smazána.`);
      fetchMailboxes();
    } catch (e: any) {
      setError(e.message || 'Chyba při mazání schránky.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPasswordModal = (email: string) => {
    const initialPass = generateRandomPassword();
    setPasswordModal({ email, newPass: initialPass, visible: true });
  };

  const handleConfirmPasswordChange = async () => {
    if (!passwordModal || !passwordModal.newPass.trim()) return;

    setPasswordChangeLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch(`/api/mailcow/mailboxes/${encodeURIComponent(passwordModal.email)}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ password: passwordModal.newPass }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.message || data.error || `Chyba při změně hesla (${res.status})`);
      }

      setSuccess(`Heslo pro ${passwordModal.email} bylo úspěšně změněno.`);
      setPasswordModal(null);
    } catch (e: any) {
      setError(e.message || 'Chyba při změně hesla.');
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  const filteredMailboxes = mailboxes.filter((m) => {
    if (!searchTerm.trim()) return true;
    const query = searchTerm.toLowerCase();
    const username = (m.username || '').toLowerCase();
    const name = (m.name || '').toLowerCase();
    return username.includes(query) || name.includes(query);
  });

  return {
    mailboxes,
    loading,
    error,
    setError,
    errorCode,
    hasLoadedSuccessfully,
    success,
    setSuccess,
    searchTerm,
    setSearchTerm,
    healthInfo,
    healthLoading,
    showHealthModal,
    setShowHealthModal,
    formName,
    setFormName,
    formLocalPart,
    setFormLocalPart,
    formPassword,
    setFormPassword,
    showPassword,
    setShowPassword,
    formQuota,
    setFormQuota,
    isSubmitting,
    passwordModal,
    setPasswordModal,
    passwordChangeLoading,
    generateRandomPassword,
    handleGenerateFormPassword,
    fetchMailboxes,
    runHealthCheck,
    handleCreate,
    handleDelete,
    handleOpenPasswordModal,
    handleConfirmPasswordChange,
    filteredMailboxes,
  };
};

export type MailcowState = ReturnType<typeof useMailcowManager>;
