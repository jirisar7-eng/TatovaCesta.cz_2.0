import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';

// Helper to format ISO dates to DD.MM.YYYY (e.g., 1990-03-06 -> 06.03.1990)
const formatBirthDate = (rawDate?: string | null): string => {
  if (!rawDate) return '';
  const trimmed = String(rawDate).trim();
  if (trimmed.includes('-')) {
    const datePart = trimmed.split('T')[0];
    const parts = datePart.split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      if (year.length === 4) {
        return `${day.padStart(2, '0')}.${month.padStart(2, '0')}.${year}`;
      }
    }
  }
  return trimmed;
};

// Helper to extract fields from user and profile objects according to exact specifications:
// 1. Jméno a příjmení: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name || user.email
// 2. Datum narození: user.birthDate (převeď z YYYY-MM-DD na český formát DD.MM.YYYY, např. 06.03.1990)
// 3. Bydliště / Adresa: `${user.address || user.street || ''}, ${user.zipCode || user.postalCode || ''} ${user.city || ''}`.replace(/^,\s*/, '').trim()
// 4. E-mail: user.email
// 5. ID uživatele: user.id
const mapUserDataToFields = (userObj: any, profileObj?: any) => {
  if (!userObj) return null;
  const user = userObj;
  const profile = profileObj || user.profile || {};

  // 1. Jméno a příjmení
  const firstName = user.firstName || profile.firstName || '';
  const lastName = user.lastName || profile.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim() || user.name || profile.name || user.email || '';

  // 2. Datum narození
  const rawBirth = user.birthDate || profile.birthDate || '';
  const mappedBirthDate = formatBirthDate(rawBirth);

  // 3. Bydliště / Adresa
  const streetOrAddress = user.address || user.street || profile.address || profile.street || '';
  const zip = user.zipCode || user.postalCode || profile.zipCode || profile.postalCode || '';
  const city = user.city || profile.city || '';
  const mappedAddress = `${streetOrAddress}, ${zip} ${city}`.replace(/^,\s*/, '').replace(/,\s*$/, '').trim();

  // 4. E-mail
  const mappedEmail = user.email || profile.email || '';

  // 5. ID uživatele
  const mappedUserId = user.id || profile.id || '';

  return {
    volunteerName: fullName,
    birthDate: mappedBirthDate,
    address: mappedAddress,
    email: mappedEmail,
    userId: mappedUserId,
  };
};

export const useVolunteerAgreement = () => {
  const { currentUser } = useAuth();
  const user = currentUser;
  const [fetchedProfile, setFetchedProfile] = useState<any>(null);

  // Generate stable contract ID and timestamp
  const [contractId] = useState<string>(() => {
    const rand = (typeof window !== 'undefined' && window.crypto?.randomUUID) 
      ? window.crypto.randomUUID().replace(/-/g, '').substring(0, 8).toUpperCase() 
      : Date.now().toString(36).substring(0, 8).toUpperCase();
    return `SYNTH-VOL-${rand}`;
  });

  const [timestamp] = useState<string>(() => {
    return new Date().toLocaleString('cs-CZ', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  });

  // Volunteer form state
  const [volunteerName, setVolunteerName] = useState<string>('');
  const [birthDate, setBirthDate] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [userId, setUserId] = useState<string>('');

  // Active page tab: 'all' | 1 | 2 | 3 | 4 | 5
  const [activePage, setActivePage] = useState<number | 'all'>('all');

  // Acceptance & signature state
  const [readAllPages, setReadAllPages] = useState<boolean>(false);
  const [signatureText, setSignatureText] = useState<string>('');
  const [isSigned, setIsSigned] = useState<boolean>(false);
  const [signLoading, setSignLoading] = useState<boolean>(false);
  const [signSuccessMessage, setSignSuccessMessage] = useState<string | null>(null);
  const [signError, setSignError] = useState<string | null>(null);

  // Digital fingerprint / audit hash preview
  const auditHash = `${contractId}_${userId}_${timestamp.replace(/\s+/g, '')}`.toUpperCase();

  const printRef = useRef<HTMLDivElement>(null);

  // Fetch profile from API /api/profile or /api/users/me
  useEffect(() => {
    let active = true;
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('tatovacesta_auth_token');
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

        let res = await apiFetch('/api/profile', { headers });
        if (!res.ok) {
          res = await apiFetch('/api/users/me', { headers });
        }
        if (!res.ok && user?.id) {
          res = await apiFetch(`/api/user/profile/${user.id}`, { headers });
        }

        if (res.ok) {
          const data = await res.json();
          if (active) {
            setFetchedProfile(data.profile || data.user?.profile || data);
          }
        }
      } catch (err) {
        console.warn('Error loading user profile API in VolunteerAgreementPage:', err);
      }
    };

    if (user) {
      fetchProfile();
    }
    return () => {
      active = false;
    };
  }, [user]);

  // Reactive effect updating agreement form & text whenever user or profile changes
  useEffect(() => {
    if (user) {
      const mapped = mapUserDataToFields(user, fetchedProfile);
      if (mapped) {
        setVolunteerName(mapped.volunteerName || '');
        setBirthDate(mapped.birthDate || '');
        setAddress(mapped.address || '');
        setEmail(mapped.email || '');
        setUserId(mapped.userId || '');
      }
    }
  }, [user, fetchedProfile]);

  // Default signature text to volunteerName if not set
  useEffect(() => {
    if (volunteerName && !signatureText && !isSigned) {
      setSignatureText(volunteerName);
    }
  }, [volunteerName]);

  const handleSignAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignError(null);
    if (!user) {
      setSignError('Pro podepsání dohody se musíte přihlásit.');
      return;
    }
    if (!readAllPages) {
      setSignError('Prosím potvrďte, že jste si přečetl/a všechna ustanovení dohody.');
      return;
    }
    if (!signatureText.trim()) {
      setSignError('Prosím vložte svůj elektronický podpis (vaše jméno a příjmení).');
      return;
    }

    try {
      setSignLoading(true);
      const res = await apiFetch('/api/compliance/volunteer-agreement/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contractId,
          timestamp,
          volunteerName,
          birthDate,
          address,
          email,
          userId,
          signatureText,
          auditHash,
        }),
      });

      if (res.ok) {
        setIsSigned(true);
        setSignSuccessMessage(`Dohoda ID ${contractId} byla úspěšně elektronicky podepsána a uložena do databáze.`);
      } else if (res.status === 401) {
        setSignError('Pro podepsání dohody se musíte přihlásit.');
      } else {
        setSignError('Podpis se nepodařilo uložit. Zkuste to prosím znovu.');
      }
    } catch (err) {
      console.error('Sign agreement error:', err);
      setSignError('Podpis se nepodařilo uložit. Zkuste to prosím znovu.');
    } finally {
      setSignLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return {
    contractId,
    timestamp,
    volunteerName,
    setVolunteerName,
    birthDate,
    setBirthDate,
    address,
    setAddress,
    email,
    setEmail,
    userId,
    setUserId,
    activePage,
    setActivePage,
    readAllPages,
    setReadAllPages,
    signatureText,
    setSignatureText,
    isSigned,
    signLoading,
    signSuccessMessage,
    signError,
    isAuthenticated: !!user,
    auditHash,
    printRef,
    handleSignAgreement,
    handlePrint,
  };
};

export type VolunteerAgreementState = ReturnType<typeof useVolunteerAgreement>;
