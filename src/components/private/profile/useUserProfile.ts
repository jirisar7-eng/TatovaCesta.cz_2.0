import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import { User } from '../../../types';
import { useAuth } from '../../../context/AuthContext';

export type ProfileTab = 'overview' | 'profile' | 'appearance' | 'password' | 'security' | 'passkeys' | 'social' | 'notifications' | 'submissions';

const getAuthHeaders = (extraHeaders: Record<string, string> = {}) => {
  const token =
    localStorage.getItem('tatovacesta_auth_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('auth_token');
  const headers: Record<string, string> = { ...extraHeaders };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const useUserProfile = (user: User, onProfileUpdated: (updatedUser: User) => void) => {
  const { loginWithGoogle, loginWithMicrosoft, registerPasskey } = useAuth();

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');

  // --- Profile Form State ---
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone && user.phone.replace(/\s+/g, '') !== '+420777123456' ? user.phone : '');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [firstName, setFirstName] = useState(user.profile?.firstName || '');
  const [lastName, setLastName] = useState(user.profile?.lastName || '');
  const [address, setAddress] = useState(user.profile?.address || '');
  const [city, setCity] = useState(user.profile?.city || '');
  const [postalCode, setPostalCode] = useState(user.profile?.postalCode || '');
  const [bio, setBio] = useState(user.bio || '');
  const [autoFillDocs, setAutoFillDocs] = useState(user.profile?.autoFillDocs ?? true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // --- Password State ---
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passStatus, setPassStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // --- 2FA State ---
  const [is2faEnabled, setIs2faEnabled] = useState(user.totpEnabled ?? false);
  const [mfaSetupStep, setMfaSetupStep] = useState<number>(0); // 0 = off, 1 = qr code / key, 2 = code verify, 3 = backup codes
  const [qrCodeData, setQrCodeData] = useState<string>('');
  const [secretKey, setSecretKey] = useState<string>('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [totpVerifyCode, setTotpVerifyCode] = useState<string>('');
  const [mfaError, setMfaError] = useState<string>('');
  const [mfaSuccess, setMfaSuccess] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // --- Passkeys & Linked Accounts State ---
  const [passkeys, setPasskeys] = useState<any[]>([]);
  const [linkedAccounts, setLinkedAccounts] = useState<any[]>([]);
  const [newPasskeyName, setNewPasskeyName] = useState('');
  const [loadingPasskeys, setLoadingPasskeys] = useState(false);
  const [securityStatus, setSecurityStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // --- Notification Toggles ---
  const [emailNotifs, setEmailNotifs] = useState((user.preferences as any)?.emailNotifications ?? true);
  const [caseUpdates, setCaseUpdates] = useState((user.preferences as any)?.caseReminders ?? true);
  const [savingNotifs, setSavingNotifs] = useState(false);
  const [notifMsg, setNotifMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setIs2faEnabled(user.totpEnabled ?? false);
  }, [user.totpEnabled]);

  const fetchPasskeysAndAccounts = async () => {
    try {
      const headers = getAuthHeaders();
      const [pRes, aRes] = await Promise.all([
        apiFetch('/api/auth/passkey/list', { headers }),
        apiFetch('/api/auth/accounts', { headers }),
      ]);

      if (pRes.ok) {
        const pData = await pRes.json();
        setPasskeys(pData.passkeys || []);
      }
      if (aRes.ok) {
        const aData = await aRes.json();
        setLinkedAccounts(aData.accounts || []);
      }
    } catch (err) {
      console.error('Error fetching security info:', err);
    }
  };

  useEffect(() => {
    fetchPasskeysAndAccounts();
    const params = new URLSearchParams(window.location.search);
    const success = params.get('success');
    if (success === 'google_linked' || success === 'microsoft_linked') {
      setActiveTab('social');
      setSecurityStatus({ type: 'success', text: `${success === 'google_linked' ? 'Google' : 'Microsoft'} účet byl úspěšně propojen.` });
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [user.id]);

  // Avatar generation
  const handleRandomAvatar = () => {
    const randomSeed = Math.random().toString(36).substring(7);
    const newAvatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${randomSeed}`;
    setAvatar(newAvatarUrl);
  };

  // Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);

    if (postalCode && !/^[0-9]{5}$/.test(postalCode.replace(/\s+/g, ''))) {
      setProfileMsg({ type: 'error', text: 'PSČ musí obsahovat 5 číslic, nebo pole nechte prázdné.' });
      setSavingProfile(false);
      return;
    }
    if (phone) {
      const cleanPhone = phone.replace(/\s+/g, '');
      if (!/^(\+?[0-9]{9,15})$/.test(cleanPhone)) {
        setProfileMsg({ type: 'error', text: 'Zadejte platné telefonní číslo, nebo pole nechte prázdné.' });
        setSavingProfile(false);
        return;
      }
    }

    try {
      const res = await apiFetch(`/api/user/profile/${user.id}`, {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          name: name.trim() || user.name,
          email: email.trim() || user.email,
          phone: phone.trim(),
          avatar,
          firstName: firstName.trim(), lastName: lastName.trim(),
          address: address.trim(), city: city.trim(),
          postalCode: postalCode.replace(/\s+/g, ''), bio: bio.trim(), autoFillDocs,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        onProfileUpdated({ ...(result.user || result), profile: result.profile });
        setProfileMsg({ type: 'success', text: 'Osobní a kontaktní údaje byly úspěšně uloženy.' });
      } else {
        const err = await res.json();
        setProfileMsg({ type: 'error', text: err.error || 'Uložení profilu selhalo.' });
      }
    } catch (e: any) {
      setProfileMsg({ type: 'error', text: e.message || 'Chyba sítě při ukládání profilu.' });
    } finally {
      setSavingProfile(false);
    }
  };

  // Password Submit
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassStatus(null);

    if (newPassword && oldPassword && newPassword === oldPassword) {
      setPassStatus({ type: 'error', text: 'Nové heslo se musí lišit od původního.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassStatus({ type: 'error', text: 'Nové heslo a potvrzení hesla se neshodují.' });
      return;
    }

    if (newPassword.length < 8) {
      setPassStatus({ type: 'error', text: 'Nové heslo musí mít alespoň 8 znaků.' });
      return;
    }

    setChangingPassword(true);

    try {
      const res = await apiFetch('/api/user/password', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          userId: user.id,
          oldPassword,
          newPassword,
        }),
      });

      if (res.ok) {
        setPassStatus({ type: 'success', text: 'Heslo bylo úspěšně změněno.' });
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        const err = await res.json();
        setPassStatus({ type: 'error', text: err.error || 'Změna hesla selhala.' });
      }
    } catch (e: any) {
      setPassStatus({ type: 'error', text: e.message || 'Chyba sítě při změně hesla.' });
    } finally {
      setChangingPassword(false);
    }
  };

  // Social Linking
  const handleLinkGoogle = async () => {
    setSecurityStatus(null);
    try {
      const res = await loginWithGoogle({ link: true, returnUrl: '/portal/profil' });
      if (res.success) {
        setSecurityStatus({ type: 'success', text: 'Google účet byl úspěšně propojen.' });
        await fetchPasskeysAndAccounts();
      } else {
        await fetchPasskeysAndAccounts();
        setSecurityStatus({ type: 'error', text: res.error || 'Propojení Google účtu selhalo.' });
      }
    } catch (err: any) {
      setSecurityStatus({ type: 'error', text: err.message || 'Chyba při propojování Google účtu.' });
    }
  };

  const handleLinkMicrosoft = async () => {
    setSecurityStatus(null);
    try {
      const res = await loginWithMicrosoft({ link: true, returnUrl: '/portal/profil' });
      if (res.success) {
        setSecurityStatus({ type: 'success', text: 'Microsoft účet byl úspěšně propojen.' });
        await fetchPasskeysAndAccounts();
      } else {
        await fetchPasskeysAndAccounts();
        setSecurityStatus({ type: 'error', text: res.error || 'Propojení Microsoft účtu selhalo.' });
      }
    } catch (err: any) {
      setSecurityStatus({ type: 'error', text: err.message || 'Chyba při propojování Microsoft účtu.' });
    }
  };

  const handleUnlinkAccount = async (provider: string) => {
    if (!window.confirm(`Opravdu chcete odpojit účet ${provider}? Ztratíte možnost přihlašovat se tímto účtem.`)) {
      return;
    }
    setSecurityStatus(null);
    try {
      const res = await apiFetch(`/api/auth/accounts/${provider}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        setSecurityStatus({ type: 'success', text: `Účet ${provider} byl úspěšně odpojen.` });
        await fetchPasskeysAndAccounts();
      } else {
        const err = await res.json();
        setSecurityStatus({ type: 'error', text: err.error || 'Odpojení účtu selhalo.' });
      }
    } catch (err: any) {
      setSecurityStatus({ type: 'error', text: err.message || 'Chyba při odpojování účtu.' });
    }
  };

  // Passkey Registration
  const handleRegisterPasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityStatus(null);
    const passName = newPasskeyName.trim();
    if (!passName) {
      setSecurityStatus({ type: 'error', text: 'Zadejte prosím název pro bezpečnostní klíč.' });
      return;
    }

    setLoadingPasskeys(true);
    try {
      const res = await registerPasskey(passName);
      if (res.success) {
        setSecurityStatus({ type: 'success', text: 'Bezpečnostní klíč (Passkey) byl úspěšně zaregistrován.' });
        setNewPasskeyName('');
        await fetchPasskeysAndAccounts();
      } else {
        setSecurityStatus({ type: 'error', text: res.error || 'Registrace bezpečnostního klíče selhala.' });
      }
    } catch (err: any) {
      setSecurityStatus({ type: 'error', text: err.message || 'Chyba při registraci bezpečnostního klíče.' });
    } finally {
      setLoadingPasskeys(false);
    }
  };

  const handleDeletePasskey = async (id: string, passName: string) => {
    if (!window.confirm(`Opravdu chcete odstranit bezpečnostní klíč "${passName}"?`)) {
      return;
    }
    setSecurityStatus(null);
    try {
      const res = await apiFetch(`/api/auth/passkey/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        setSecurityStatus({ type: 'success', text: 'Bezpečnostní klíč byl úspěšně odstraněn.' });
        await fetchPasskeysAndAccounts();
      } else {
        const err = await res.json();
        setSecurityStatus({ type: 'error', text: err.error || 'Odstranění klíče selhalo.' });
      }
    } catch (err: any) {
      setSecurityStatus({ type: 'error', text: err.message || 'Chyba při odstraňování klíče.' });
    }
  };

  const handleSaveNotifications = async () => {
    setSavingNotifs(true); setNotifMsg(null);
    try {
      const res = await apiFetch('/api/users/me/preferences', {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ emailNotifications: emailNotifs, caseReminders: caseUpdates }),
      });
      if (res.ok) setNotifMsg({ type: 'success', text: 'Nastavení notifikací bylo uloženo.' });
      else { const err = await res.json().catch(() => ({})); setNotifMsg({ type: 'error', text: err.error || 'Uložení notifikací selhalo.' }); }
    } catch (e: any) { setNotifMsg({ type: 'error', text: e.message || 'Chyba sítě při ukládání notifikací.' }); }
    finally { setSavingNotifs(false); }
  };

  const profileDirty = [name, email, phone, avatar, firstName, lastName, address, city, postalCode, bio].join('|') !==
    [user.name || '', user.email || '', user.phone && user.phone.replace(/\s+/g, '') !== '+420777123456' ? user.phone : '', user.avatar || '', user.profile?.firstName || '', user.profile?.lastName || '', user.profile?.address || '', user.profile?.city || '', user.profile?.postalCode || '', user.bio || ''].join('|')
    || autoFillDocs !== (user.profile?.autoFillDocs ?? true);

  return {
    activeTab, setActiveTab, profileDirty,
    name, setName, email, setEmail, phone, setPhone, avatar, setAvatar, firstName, setFirstName, lastName, setLastName, address, setAddress, city, setCity, postalCode, setPostalCode, bio, setBio, autoFillDocs, setAutoFillDocs,
    savingProfile, profileMsg,
    oldPassword, setOldPassword, newPassword, setNewPassword,
    confirmPassword, setConfirmPassword, changingPassword, passStatus,
    is2faEnabled, setIs2faEnabled, mfaSetupStep, setMfaSetupStep,
    qrCodeData, setQrCodeData, secretKey, setSecretKey,
    backupCodes, setBackupCodes, totpVerifyCode, setTotpVerifyCode,
    mfaError, setMfaError, mfaSuccess, setMfaSuccess,
    copiedKey, setCopiedKey, isGenerating, setIsGenerating,
    passkeys, linkedAccounts, newPasskeyName, setNewPasskeyName,
    loadingPasskeys, securityStatus,
    emailNotifs, setEmailNotifs, caseUpdates, setCaseUpdates, savingNotifs, notifMsg, handleSaveNotifications,
    fetchPasskeysAndAccounts, handleRandomAvatar, handleSaveProfile,
    handlePasswordSubmit, handleLinkGoogle, handleLinkMicrosoft,
    handleUnlinkAccount, handleRegisterPasskey, handleDeletePasskey,
    getAuthHeaders,
  };
};

export type UseUserProfileReturn = ReturnType<typeof useUserProfile>;
