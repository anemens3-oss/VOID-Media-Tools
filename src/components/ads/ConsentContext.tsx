import { createContext, useContext, useState, type ReactNode } from 'react';

const STORAGE_KEY = 'void_cookie_consent_v1';

export interface ConsentState {
  decided: boolean;
  adsAllowed: boolean;
  updatedAt: string | null;
}

const DEFAULT_STATE: ConsentState = {
  decided: false,
  adsAllowed: false,
  updatedAt: null,
};

function readStoredConsent(): ConsentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    return {
      decided: Boolean(parsed.decided),
      adsAllowed: Boolean(parsed.adsAllowed),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeStoredConsent(state: ConsentState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

interface ConsentContextValue {
  consent: ConsentState;
  settingsOpen: boolean;
  acceptAds: () => void;
  rejectAds: () => void;
  openSettings: () => void;
  closeSettings: () => void;
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<ConsentState>(() => readStoredConsent());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const acceptAds = () => {
    const next: ConsentState = {
      decided: true,
      adsAllowed: true,
      updatedAt: new Date().toISOString(),
    };
    setConsent(next);
    writeStoredConsent(next);
    setSettingsOpen(false);
  };

  const rejectAds = () => {
    const next: ConsentState = {
      decided: true,
      adsAllowed: false,
      updatedAt: new Date().toISOString(),
    };
    setConsent(next);
    writeStoredConsent(next);
    setSettingsOpen(false);
  };

  return (
    <ConsentContext.Provider
      value={{
        consent,
        settingsOpen,
        acceptAds,
        rejectAds,
        openSettings: () => setSettingsOpen(true),
        closeSettings: () => setSettingsOpen(false),
      }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent(): ConsentContextValue {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error('useConsent must be used within ConsentProvider');
  return ctx;
}
