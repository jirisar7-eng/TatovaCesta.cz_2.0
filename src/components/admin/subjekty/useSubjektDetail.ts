import { useState } from 'react';
import { apiFetch } from '../../../utils/apiClient';
import type { Subjekt } from '../../../types';
import { formatFieldKey } from './subjektFormat';

interface UseSubjektDetailDeps {
  isModerator: boolean;
  fetchSubjekty: () => Promise<void>;
}

export const useSubjektDetail = ({ isModerator, fetchSubjekty }: UseSubjektDetailDeps) => {
  // Detail Modal & Moderation state
  const [detailSubjekt, setDetailSubjekt] = useState<Subjekt | null>(null);
  const [detailProfile, setDetailProfile] = useState<any | null>(null);
  const [detailSources, setDetailSources] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [sourcesTab, setSourcesTab] = useState<'PENDING' | 'ALL'>('PENDING');

  // Review actions state
  const [reviewLoadingId, setReviewLoadingId] = useState<string | null>(null);
  const [rejectModalSource, setRejectModalSource] = useState<any | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState<string>('');
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);

  // Direct Admin Edit state
  const [directEditOpen, setDirectEditOpen] = useState<boolean>(false);
  const [directEditForm, setDirectEditForm] = useState<any>({});
  const [directEditSaving, setDirectEditSaving] = useState<boolean>(false);

  // ============================================================================
  // P1 HANDLERY PRO OVĚŘENÉ INFORMACE A MODERACI NÁVRHŮ ZDROJŮ
  // ============================================================================

  const handleOpenDetail = async (subjekt: Subjekt) => {
    setDetailSubjekt(subjekt);
    setDetailLoading(true);
    setDetailError(null);
    setActionSuccessMessage(null);
    setActionErrorMessage(null);
    try {
      const [profileRes, sourcesRes] = await Promise.all([
        apiFetch(`/api/subjekty/${subjekt.id}/verified-profile`),
        isModerator ? apiFetch(`/api/subjekty/${subjekt.id}/information-sources`) : Promise.resolve(null),
      ]);

      if (profileRes.ok) {
        const pData = await profileRes.json();
        setDetailProfile(pData);
      } else {
        setDetailProfile(null);
      }

      if (sourcesRes && sourcesRes.ok) {
        const sData = await sourcesRes.json();
        setDetailSources(Array.isArray(sData) ? sData : []);
      } else {
        setDetailSources([]);
      }
    } catch (err: any) {
      console.error('Error fetching detail verified info:', err);
      setDetailError('Nepodařilo se načíst ověřené informace subjektu.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApproveProposal = async (source: any) => {
    if (!detailSubjekt) return;
    const fieldName = formatFieldKey(source.fieldKey);
    if (!window.confirm(`Opravdu chcete schválit tento návrh pro pole "${fieldName}" a promítnout hodnotu do ověřeného profilu subjektu?`)) {
      return;
    }

    setReviewLoadingId(source.id);
    setActionErrorMessage(null);
    setActionSuccessMessage(null);

    try {
      const res = await apiFetch(`/api/subjekty/sources/${source.id}/review`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'APPROVE',
          subjektId: detailSubjekt.id,
        }),
      });

      if (res.ok) {
        setActionSuccessMessage(`Návrh pro pole "${fieldName}" byl úspěšně schválen a profil aktualizován.`);
        await handleOpenDetail(detailSubjekt);
        fetchSubjekty();
      } else {
        const data = await res.json().catch(() => ({}));
        if (res.status === 409) {
          setActionErrorMessage('Záznam byl již modifikován jiným uživatelem.');
        } else if (res.status === 403) {
          setActionErrorMessage(data.error || 'Nemáte oprávnění k této akci.');
        } else if (res.status === 404) {
          setActionErrorMessage('Subjekt nebo návrh nebyl nalezen.');
        } else {
          setActionErrorMessage(data.error || 'Došlo k chybě při schvalování návrhu.');
        }
      }
    } catch (err) {
      console.error('Error approving proposal:', err);
      setActionErrorMessage('Došlo k chybě při schvalování návrhu.');
    } finally {
      setReviewLoadingId(null);
    }
  };

  const handleOpenRejectModal = (source: any) => {
    setRejectModalSource(source);
    setRejectionReasonInput('');
    setActionErrorMessage(null);
  };

  const handleConfirmRejectProposal = async () => {
    if (!rejectModalSource || !detailSubjekt) return;
    const trimmed = rejectionReasonInput.trim();
    if (trimmed.length < 5 || trimmed.length > 500) {
      setActionErrorMessage('Důvod zamítnutí musí mít délku mezi 5 a 500 znaky.');
      return;
    }

    setReviewLoadingId(rejectModalSource.id);
    setActionErrorMessage(null);
    setActionSuccessMessage(null);

    try {
      const res = await apiFetch(`/api/subjekty/sources/${rejectModalSource.id}/review`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REJECT',
          rejectionReason: trimmed,
          subjektId: detailSubjekt.id,
        }),
      });

      if (res.ok) {
        setActionSuccessMessage(`Návrh byl zamítnut s odůvodněním.`);
        setRejectModalSource(null);
        await handleOpenDetail(detailSubjekt);
        fetchSubjekty();
      } else {
        const data = await res.json().catch(() => ({}));
        if (res.status === 409) {
          setActionErrorMessage('Záznam byl již modifikován jiným uživatelem.');
        } else if (res.status === 403) {
          setActionErrorMessage(data.error || 'Nemáte oprávnění k této akci.');
        } else if (res.status === 404) {
          setActionErrorMessage('Subjekt nebo návrh nebyl nalezen.');
        } else {
          setActionErrorMessage(data.error || 'Došlo k chybě při zamítání návrhu.');
        }
      }
    } catch (err) {
      console.error('Error rejecting proposal:', err);
      setActionErrorMessage('Došlo k chybě při zamítání návrhu.');
    } finally {
      setReviewLoadingId(null);
    }
  };

  const handleOpenDirectEdit = () => {
    if (!detailSubjekt) return;
    setDirectEditForm({
      officialWebsite: detailProfile?.officialWebsite || '',
      officialPhone: detailProfile?.officialPhone || '',
      officialEmail: detailProfile?.officialEmail || '',
      dataBoxId: detailProfile?.dataBoxId || '',
      bookingUrl: detailProfile?.bookingUrl || '',
      accessibility: detailProfile?.accessibility || '',
      appointmentRequired: Boolean(detailProfile?.appointmentRequired),
      staleAfterDays: detailProfile?.staleAfterDays || 180,
      submissionMethods: detailProfile?.submissionMethods || ['DATA_BOX', 'POST', 'IN_PERSON'],
    });
    setDirectEditOpen(true);
  };

  const handleSaveDirectEdit = async () => {
    if (!detailSubjekt) return;
    setDirectEditSaving(true);
    setActionErrorMessage(null);
    try {
      const res = await apiFetch(`/api/subjekty/${detailSubjekt.id}/verified-profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(directEditForm),
      });

      if (res.ok) {
        const updated = await res.json();
        setDetailProfile(updated);
        setDirectEditOpen(false);
        setActionSuccessMessage('Ověřený profil byl úspěšně přímo aktualizován.');
        fetchSubjekty();
      } else {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 403) {
          setActionErrorMessage('Nemáte oprávnění k této akci.');
        } else {
          setActionErrorMessage(errData.error || 'Chyba při přímé úpravě ověřeného profilu.');
        }
      }
    } catch (err) {
      console.error('Error saving direct edit:', err);
      setActionErrorMessage('Chyba při komunikaci se serverem.');
    } finally {
      setDirectEditSaving(false);
    }
  };

  return {
    detailSubjekt, setDetailSubjekt, detailProfile, setDetailProfile, detailSources, detailLoading,
    detailError, sourcesTab, setSourcesTab, reviewLoadingId, rejectModalSource, setRejectModalSource,
    rejectionReasonInput, setRejectionReasonInput, actionSuccessMessage, actionErrorMessage, directEditOpen,
    setDirectEditOpen, directEditForm, setDirectEditForm, directEditSaving, handleOpenDetail,
    handleApproveProposal, handleOpenRejectModal, handleConfirmRejectProposal, handleOpenDirectEdit,
    handleSaveDirectEdit,
  };
};
