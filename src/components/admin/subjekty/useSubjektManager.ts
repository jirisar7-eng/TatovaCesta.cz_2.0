import { ENTITY_CONFIG } from '../../../config/entityConfig';
import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../../utils/apiClient';
import type { Subjekt, EntityType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { useSubjektDetail } from './useSubjektDetail';

export const useSubjektManager = () => {
  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'SUPER_ADMIN_OWNER';
  const isModerator = isAdmin || currentUser?.role === 'MODERATOR';

  const [subjekty, setSubjekty] = useState<Subjekt[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedRegion, setSelectedRegion] = useState<string>('Všechny kraje');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [verifiedFilter, setVerifiedFilter] = useState<'ALL' | 'VERIFIED' | 'PENDING_REVIEW' | 'STALE'>('ALL');

  // Edit / Add modal
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingSubjekt, setEditingSubjekt] = useState<Subjekt | null>(null);

  const [form, setForm] = useState({
    type: 'SOUD' as EntityType,
    name: '',
    titleBefore: '',
    position: '',
    institution: '',
    city: '',
    region: 'Pardubický kraj',
    address: '',
    email: '',
    phone: '',
    website: '',
    isVerified: true,
    lat: "" as string | number,
    lng: "" as string | number,
  });

  const [saving, setSaving] = useState<boolean>(false);

  // ARES State
  const [aresIco, setAresIco] = useState<string>('');
  const [aresLoading, setAresLoading] = useState<boolean>(false);
  const [aresResult, setAresResult] = useState<any | null>(null);
  const [aresError, setAresError] = useState<string | null>(null);
  const [aresApplied, setAresApplied] = useState<boolean>(false);

  useEffect(() => {
    fetchSubjekty();
  }, [selectedType, selectedRegion, search, statusFilter]);

  const fetchSubjekty = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedType !== 'ALL') params.append('type', selectedType);
      if (selectedRegion !== 'Všechny kraje') params.append('region', selectedRegion);
      if (statusFilter !== 'ALL') params.append('status', statusFilter);
      if (search.trim()) params.append('search', search.trim());

      const res = await apiFetch(`/api/subjekty?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setSubjekty(data);
      }
    } catch (err) {
      console.error('Error fetching subjekty in admin:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingSubjekt(null);
    setAresIco('');
    setAresResult(null);
    setAresError(null);
    setAresApplied(false);
    setForm({
      type: 'SOUD',
      name: '',
      titleBefore: '',
      position: '',
      institution: '',
      city: '',
      region: 'Pardubický kraj',
      address: '',
      email: '',
      phone: '',
      website: '',
      isVerified: true,
    lat: "" as string | number,
    lng: "" as string | number,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (item: Subjekt) => {
    setEditingSubjekt(item);
    setAresIco('');
    setAresResult(null);
    setAresError(null);
    setAresApplied(false);
    setForm({
      type: item.type,
      name: item.name,
      titleBefore: item.titleBefore || '',
      position: item.position || '',
      institution: item.institution || '',
      city: item.city,
      region: item.region,
      address: item.address || '',
      email: item.email || '',
      phone: item.phone || '',
      website: item.website || '',
      isVerified: item.isVerified,
      lat: typeof item.lat === "number" ? item.lat : "",
      lng: typeof item.lng === "number" ? item.lng : "",
    });
    setShowModal(true);
  };

  const handleVerifyAres = async () => {
    const cleanIco = aresIco.trim();
    if (!cleanIco) {
      setAresError('Zadejte platné IČO subjektu (6 až 8 číslic).');
      setAresResult(null);
      return;
    }

    setAresLoading(true);
    setAresError(null);
    setAresResult(null);
    setAresApplied(false);

    try {
      const res = await apiFetch('/api/subjekty/verify-ico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ico: cleanIco }),
      });
      const data = await res.json();
      if (data.success && data.subject) {
        setAresResult(data.subject);
      } else {
        setAresError(data.error?.message || 'Subjekt s tímto IČO nebyl v registru ARES nalezen.');
      }
    } catch (err: any) {
      console.error('Error verifying IČO with ARES in UI:', err);
      setAresError('Chyba při komunikaci se serverem při dotazu na ARES.');
    } finally {
      setAresLoading(false);
    }
  };

  const handleApplyAresData = () => {
    if (!aresResult) return;
    setForm((prev) => ({
      ...prev,
      name: aresResult.name || prev.name,
      city: aresResult.city || prev.city,
      region: aresResult.region || prev.region,
      address: aresResult.address || prev.address,
      type: (aresResult.suggestedType && Object.keys(ENTITY_CONFIG).includes(aresResult.suggestedType))
        ? (aresResult.suggestedType as EntityType)
        : prev.type,
      isVerified: true,
    lat: "" as string | number,
    lng: "" as string | number,
    }));
    setAresApplied(true);
  };

  
  const [geocodeLoading, setGeocodeLoading] = useState<boolean>(false);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);

  const handleGeocode = async () => {
    const addressQuery = `${form.address ? form.address + ',' : ''} ${form.city}`.trim();
    if (!addressQuery || addressQuery === ',') {
      setGeocodeError('Zadejte město a nejlépe i adresu pro vyhledání.');
      return;
    }
    setGeocodeLoading(true);
    setGeocodeError(null);
    try {
      const res = await apiFetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressQuery)}&limit=1`);
      const data = await res.json();
      if (data && data.length > 0) {
        setForm(prev => ({ ...prev, lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) }));
        setGeocodeError(null);
      } else {
        setGeocodeError('Poloha nebyla nalezena. Zadejte souřadnice ručně.');
      }
    } catch (err) {
      setGeocodeError('Chyba při komunikaci s geocoding službou.');
    } finally {
      setGeocodeLoading(false);
    }
  };

const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
    let finalLat = typeof form.lat === 'number' ? form.lat : parseFloat(form.lat as string);
    let finalLng = typeof form.lng === 'number' ? form.lng : parseFloat(form.lng as string);
    
    if (!isNaN(finalLat) && (finalLat < -90 || finalLat > 90)) {
       alert("Zeměpisná šířka (Latitude) musí být mezi -90 a 90.");
       setSaving(false);
       return;
    }
    if (!isNaN(finalLng) && (finalLng < -180 || finalLng > 180)) {
       alert("Zeměpisná délka (Longitude) musí být mezi -180 a 180.");
       setSaving(false);
       return;
    }

    const payload = {
       ...form,
       lat: !isNaN(finalLat) ? finalLat : null,
       lng: !isNaN(finalLng) ? finalLng : null,
    };

      if (editingSubjekt) {
        await apiFetch(`/api/subjekty/${editingSubjekt.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/subjekty', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      setShowModal(false);
      fetchSubjekty();
    } catch (err) {
      console.error('Error saving subjekt:', err);
    } finally {
      setSaving(false);
    }
  };

  
  const handleApprove = async (id: string) => {
    try {
      const res = await apiFetch(`/api/subjekty/${id}/approve`, { method: 'PUT' });
      if (res.ok) {
        fetchSubjekty();
      } else {
        const error = await res.json();
        alert(error.error || 'Chyba při schvalování');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Zadejte důvod zamítnutí:');
    if (!reason) return;
    try {
      const res = await apiFetch(`/api/subjekty/${id}/reject`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rejectionReason: reason })
      });
      if (res.ok) {
        fetchSubjekty();
      } else {
        const error = await res.json();
        alert(error.error || 'Chyba při zamítání');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Opravdu chcete smazat tento subjekt včetně všech jeho recenzí?')) return;
    try {
      await apiFetch(`/api/subjekty/${id}`, { method: 'DELETE' });
      fetchSubjekty();
    } catch (err) {
      console.error('Error deleting subjekt:', err);
    }
  };

  const detail = useSubjektDetail({ isModerator, fetchSubjekty });

  // Client-side filtering by verified information status
  const filteredSubjekty = subjekty.filter((item) => {
    if (verifiedFilter === 'VERIFIED') {
      return item.verifiedProfile?.status === 'VERIFIED' && (!item.pendingSourcesCount || item.pendingSourcesCount === 0);
    }
    if (verifiedFilter === 'PENDING_REVIEW') {
      return (item.pendingSourcesCount && item.pendingSourcesCount > 0) || item.verifiedProfile?.status === 'PENDING_REVIEW';
    }
    if (verifiedFilter === 'STALE') {
      return item.verifiedProfile?.status === 'STALE';
    }
    return true;
  });

  return {
    currentUser, isAdmin, isModerator, subjekty, loading, search, setSearch, selectedType, setSelectedType,
    selectedRegion, setSelectedRegion, statusFilter, setStatusFilter, verifiedFilter, setVerifiedFilter,
    showModal, setShowModal, editingSubjekt, form, setForm, saving, aresIco, setAresIco, aresLoading,
    aresResult, aresError, aresApplied, geocodeLoading, geocodeError, fetchSubjekty, handleOpenCreate,
    handleOpenEdit, handleVerifyAres, handleApplyAresData, handleGeocode, handleSave, handleApprove,
    handleReject, handleDelete, filteredSubjekty,
    ...detail,
  };
};

export type SubjektManagerState = ReturnType<typeof useSubjektManager>;
