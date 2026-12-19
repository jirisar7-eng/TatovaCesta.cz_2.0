import { apiFetch, safeJsonResponse } from '../utils/apiClient';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { Theme, ThemeSetting, ThemeVariable } from '../types';

interface ThemeContextType {
  branding: any;
  themes: Theme[];
  activeTheme: Theme | null;
  themeSettings: ThemeSetting[];
  updateColor: (key: string, value: string) => Promise<void>;
  updateThemeVars: (themeId: string, variables: Record<string, string>) => Promise<void>;
  activateTheme: (themeIdOrKey: string) => Promise<void>;
  createNewTheme: (data: { key: string; name: string; description?: string; context?: string; variables?: Record<string, string> }) => Promise<void>;
  deleteThemeById: (themeId: string) => Promise<void>;
  resetToDefaults: () => Promise<void>;
  reloadThemes: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Globals for revoking object URLs to prevent memory leaks
let activeManifestUrl: string | null = null;

const updateDynamicFavicon = (faviconSvg?: string | null) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  
  const links = document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]');
  
  if (faviconSvg && faviconSvg.trim()) {
    const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(faviconSvg)}`;
    
    links.forEach(link => {
      link.setAttribute('href', dataUrl);
    });
  } else {
    // Reset to defaults
    links.forEach(link => {
      const type = link.getAttribute('type');
      const sizes = link.getAttribute('sizes');
      if (type === 'image/svg+xml') {
        link.setAttribute('href', '/images/logo.webp');
      } else if (sizes === '32x32') {
        link.setAttribute('href', '/favicon-32x32.png');
      } else if (sizes === '16x16') {
        link.setAttribute('href', '/favicon-16x16.png');
      } else {
        link.setAttribute('href', '/favicon.ico');
      }
    });
  }
};

const updateDynamicMetadata = (branding?: any) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  
  if (branding && branding.primaryLogoSvg && branding.primaryLogoSvg.trim()) {
    const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(branding.primaryLogoSvg)}`;
    
    let appleTouchIcon: HTMLLinkElement | null = document.querySelector('link[rel="apple-touch-icon"]');
    if (appleTouchIcon) {
      appleTouchIcon.setAttribute('href', dataUrl);
    }
    
    const ogImage = document.querySelector('meta[property="og:image"]');
    if (ogImage) ogImage.setAttribute('content', dataUrl);
    
    const twitterImage = document.querySelector('meta[name="twitter:image"]');
    if (twitterImage) twitterImage.setAttribute('content', dataUrl);
  }
};

const updateDynamicManifest = (branding?: any) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  
  let manifestLink: HTMLLinkElement | null = document.querySelector('link[rel="manifest"]');
  if (!manifestLink) return;

  if (activeManifestUrl) {
    URL.revokeObjectURL(activeManifestUrl);
    activeManifestUrl = null;
  }

  const baseManifest = {
    "name": branding?.logoAlt || "Táta má právo",
    "short_name": branding?.logoAlt || "Táta má právo",
    "description": "Informační a klientský portál pro otce v rozvodové situaci, sdílené rodičovství a krizovou pomoc.",
    "start_url": "/",
    "scope": "/",
    "display": "standalone",
    "orientation": "portrait-primary",
    "theme_color": "#1e3a8a",
    "background_color": "#f8fafc",
    "icons": [
      {
        "src": branding?.faviconSvg ? `data:image/svg+xml;utf8,${encodeURIComponent(branding.faviconSvg)}` : "/favicon.ico",
        "sizes": "48x48",
        "type": branding?.faviconSvg ? "image/svg+xml" : "image/x-icon"
      },
      {
        "src": branding?.primaryLogoSvg ? `data:image/svg+xml;utf8,${encodeURIComponent(branding.primaryLogoSvg)}` : "/icon-512x512.png",
        "sizes": branding?.primaryLogoSvg ? "any" : "512x512",
        "type": branding?.primaryLogoSvg ? "image/svg+xml" : "image/png",
        "purpose": "any"
      }
    ]
  };
  
  const manifestBlob = new Blob([JSON.stringify(baseManifest, null, 2)], { type: 'application/json' });
  activeManifestUrl = URL.createObjectURL(manifestBlob);
  manifestLink.setAttribute('href', activeManifestUrl);
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [activeTheme, setActiveThemeState] = useState<Theme | null>(null);
  const [themeSettings, setThemeSettings] = useState<ThemeSetting[]>([]);
  const [branding, setBranding] = useState<any>(null);


  const { currentUser } = useAuth();
  
  
  const fetchBranding = async () => {
    try {
      const res = await apiFetch('/api/public/branding');
      if (res.ok) {
        const data = await res.json();
        setBranding(data);
        if (data) {
          updateDynamicFavicon(data.faviconSvg);
          updateDynamicMetadata(data);
          updateDynamicManifest(data);
        }
      }
    } catch (e) {
      console.warn('Failed to fetch branding', e);
    }
  };

  const applyPreferences = (prefs: any) => {
    const root = document.documentElement;
    // Theme mode
    if (prefs.themeMode === 'dark' || (prefs.themeMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Color presets: nejdriv uklidit predchozi volbu, jinak po prepnuti
    // napr. fialova -> vychozi zustavala stara primarni barva i kontrast.
    const PRESET_COLORS: Record<string, [string, string]> = {
      blue: ['#2563eb', '#eff6ff'],
      green: ['#16a34a', '#f0fdf4'],
      purple: ['#9333ea', '#faf5ff'],
      neutral: ['#475569', '#f8fafc'],
      'high-contrast': ['#000000', '#ffffff'],
    };
    const preset = PRESET_COLORS[prefs.colorPreset];
    if (preset) {
      root.setAttribute('data-color-preset', prefs.colorPreset);
      root.style.setProperty('--color-primary', preset[0]);
      root.style.setProperty('--color-background', preset[1]);
    } else {
      root.removeAttribute('data-color-preset');
      root.style.removeProperty('--color-primary');
      root.style.removeProperty('--color-background');
    }
    // Vysoky kontrast: tema i samostatny prepinac pristupnosti.
    root.classList.toggle('high-contrast', prefs.colorPreset === 'high-contrast' || prefs.highContrast === true);

    // Typography
    if (prefs.fontFamily && prefs.fontFamily !== 'default') {
      root.style.setProperty('font-family', prefs.fontFamily);
    } else {
      root.style.removeProperty('font-family');
    }

    // Font size
    if (prefs.fontSize) {
      root.style.setProperty('font-size', `${prefs.fontSize}%`);
    } else {
      root.style.removeProperty('font-size');
    }

    // Density a zaobleni: CSS promenne v index.css (Tailwind --spacing/--radius-*).
    if (prefs.density && prefs.density !== 'standard') {
      root.setAttribute('data-density', prefs.density);
    } else {
      root.removeAttribute('data-density');
    }
    if (prefs.borderRadius && prefs.borderRadius !== 'standard') {
      root.setAttribute('data-radius', prefs.borderRadius);
    } else {
      root.removeAttribute('data-radius');
    }
  };

  useEffect(() => {
    if (currentUser?.preferences) {
      applyPreferences(currentUser.preferences);
    } else {
      // Clear preferences if logged out
      const root = document.documentElement;
      root.classList.remove('dark', 'high-contrast');
      root.removeAttribute('data-color-preset');
      root.style.removeProperty('font-family');
      root.style.removeProperty('font-size');
      root.removeAttribute('data-density');
      root.removeAttribute('data-radius');
      // Re-apply global theme
      if (activeTheme?.variables) {
         applyCssVariables(activeTheme.variables);
      }
    }
  }, [currentUser?.preferences, activeTheme]);

  useEffect(() => {
    // Systemovy rezim musi reagovat na zmenu nastaveni zarizeni za behu.
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onScheme = () => {
      if (currentUser?.preferences?.themeMode === 'system') applyPreferences(currentUser.preferences);
    };
    mq.addEventListener?.('change', onScheme);
    return () => mq.removeEventListener?.('change', onScheme);
  }, [currentUser?.preferences]);

  useEffect(() => {
    const handlePrefChange = (e: any) => {
      applyPreferences(e.detail);
    };
    window.addEventListener('user-preferences-updated', handlePrefChange);
    return () => window.removeEventListener('user-preferences-updated', handlePrefChange);
  }, []);

  const applyCssVariables = (vars: ThemeVariable[] | ThemeSetting[]) => {
    const root = document.documentElement;
    vars.forEach((v) => {
      
      // Only apply if user has not overridden color (handled in applyPreferences)
      if (!currentUser?.preferences || currentUser.preferences.colorPreset === 'default') {
        root.style.setProperty(`--color-${v.key}`, v.value);
      }
    
    });
  };

  const reloadThemes = async () => {
    try {
      const res = await apiFetch('/api/themes');
      if (res.ok) {
        const data: Theme[] | null = await safeJsonResponse(res);
        if (data && Array.isArray(data)) {
          setThemes(data);

          // Find active theme or default
          const active = data.find((t) => t.active) || data.find((t) => t.isDefault) || data[0];
          if (active) {
            setActiveThemeState(active);
            if (active.variables) {
              applyCssVariables(active.variables);
              setThemeSettings(
                active.variables.map((v) => ({
                  id: v.id,
                  key: v.key,
                  value: v.value,
                  label: v.label,
                  category: v.category,
                  updatedAt: v.updatedAt || new Date().toISOString(),
                }))
              );
            }
          }
        }
      }
    } catch (e) {
      console.error('Error fetching themes:', e);
    }
  };

  useEffect(() => {
    reloadThemes();
    fetchBranding();
  }, []);

  useEffect(() => {
    const handleBrandingUpdate = () => {
      fetchBranding();
    };
    window.addEventListener('branding-updated', handleBrandingUpdate);
    return () => window.removeEventListener('branding-updated', handleBrandingUpdate);
  }, []);

  const updateColor = async (key: string, value: string) => {
    if (!activeTheme) return;
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch(`/api/themes/${activeTheme.id}/variables`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ [key]: value }),
      });
      if (res.ok) {
        document.documentElement.style.setProperty(`--color-${key}`, value);
        await reloadThemes();
      }
    } catch (e) {
      console.error('Error updating theme color:', e);
    }
  };

  const updateThemeVars = async (themeId: string, variables: Record<string, string>) => {
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch(`/api/themes/${themeId}/variables`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(variables),
      });
      if (res.ok) {
        await reloadThemes();
      }
    } catch (e) {
      console.error('Error updating theme variables:', e);
    }
  };

  const activateTheme = async (themeIdOrKey: string) => {
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch(`/api/themes/${themeIdOrKey}/activate`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        await reloadThemes();
      }
    } catch (e) {
      console.error('Error activating theme:', e);
    }
  };

  const createNewTheme = async (data: { key: string; name: string; description?: string; context?: string; variables?: Record<string, string> }) => {
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch('/api/themes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        await reloadThemes();
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Chyba při vytváření tématu');
      }
    } catch (e) {
      console.error('Error creating theme:', e);
      throw e;
    }
  };

  const deleteThemeById = async (themeId: string) => {
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch(`/api/themes/${themeId}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        await reloadThemes();
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Chyba při mazání tématu');
      }
    } catch (e) {
      console.error('Error deleting theme:', e);
      throw e;
    }
  };

  const resetToDefaults = async () => {
    const defaultColors: Record<string, string> = {
      primary: '#1e3a8a',
      secondary: '#0284c7',
      background: '#f8fafc',
      surface: '#ffffff',
      text: '#1e293b',
      textMuted: '#64748b',
      heading: '#0f172a',
      link: '#2563eb',
      border: '#e2e8f0',
      button: '#1e3a8a',
      buttonHover: '#0f172a',
      success: '#16a34a',
      warning: '#d97706',
      error: '#dc2626',
    };

    if (activeTheme) {
      await updateThemeVars(activeTheme.id, defaultColors);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        themes,
        activeTheme,
        themeSettings,
        updateColor,
        updateThemeVars,
        activateTheme,
        createNewTheme,
        deleteThemeById,
        branding,
        resetToDefaults,
        reloadThemes,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
