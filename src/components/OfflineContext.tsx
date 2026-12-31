"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import type { BriefLanguage, OfficialRole } from "@/lib/types";

export type ToastTone = "success" | "warning" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface OfflineContextValue {
  offlineMode: boolean;
  setOfflineMode: (value: boolean) => void;
  toggleOfflineMode: () => void;
  activeRole: OfficialRole;
  setActiveRole: (role: OfficialRole) => void;
  briefLanguage: BriefLanguage;
  setBriefLanguage: (lang: BriefLanguage) => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
  refreshEpoch: number;
  triggerRefresh: () => void;
  geminiConfigured: boolean | null;
  setGeminiConfigured: (configured: boolean) => void;
  notify: (message: string, tone?: ToastTone) => void;
}

const STORAGE_KEY = "barangay_foresight_offline_mode";
const ROLE_STORAGE_KEY = "barangay_foresight_active_role";
const LANG_STORAGE_KEY = "barangay_foresight_brief_lang";
const CONTRAST_STORAGE_KEY = "barangay_foresight_high_contrast";

const VALID_ROLES: OfficialRole[] = [
  "Punong Barangay",
  "Barangay Treasurer",
  "Barangay Secretary",
  "BAC Chair",
];

const VALID_LANGS: BriefLanguage[] = ["en", "ceb", "tl"];

const OfflineContext = createContext<OfflineContextValue | null>(null);

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const [offlineMode, setOfflineModeState] = useState<boolean>(false);
  const [activeRole, setActiveRoleState] = useState<OfficialRole>("Punong Barangay");
  const [briefLanguage, setBriefLanguageState] = useState<BriefLanguage>("en");
  const [highContrast, setHighContrastState] = useState<boolean>(false);
  const [refreshEpoch, setRefreshEpoch] = useState<number>(0);
  const [geminiConfigured, setGeminiConfiguredState] = useState<boolean | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounterRef = useRef<number>(1);
  const timeoutsRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "true") setOfflineModeState(true);
      else if (saved === "false") setOfflineModeState(false);

      const savedRole = window.localStorage.getItem(ROLE_STORAGE_KEY) as OfficialRole | null;
      if (savedRole && VALID_ROLES.includes(savedRole)) setActiveRoleState(savedRole);

      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY) as BriefLanguage | null;
      if (savedLang && VALID_LANGS.includes(savedLang)) setBriefLanguageState(savedLang);

      if (window.localStorage.getItem(CONTRAST_STORAGE_KEY) === "true") {
        setHighContrastState(true);
        document.documentElement.dataset.contrast = "high";
      }
    } catch {
      // Restricted storage contexts degrade gracefully
    }
  }, []);

  useEffect(() => {
    const activeTimeouts = timeoutsRef.current;
    return () => {
      activeTimeouts.forEach((timer) => clearTimeout(timer));
      activeTimeouts.clear();
    };
  }, []);

  const setOfflineMode = useCallback((value: boolean) => {
    setOfflineModeState(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch {}
  }, []);

  const setActiveRole = useCallback((role: OfficialRole) => {
    setActiveRoleState(role);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {}
  }, []);

  const setBriefLanguage = useCallback((lang: BriefLanguage) => {
    setBriefLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {}
  }, []);

  const toggleHighContrast = useCallback(() => {
    setHighContrastState((prev) => {
      const next = !prev;
      if (next) document.documentElement.dataset.contrast = "high";
      else delete document.documentElement.dataset.contrast;
      try {
        window.localStorage.setItem(CONTRAST_STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
  }, []);

  const toggleOfflineMode = useCallback(() => {
    setOfflineModeState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshEpoch((prev) => prev + 1);
  }, []);

  const setGeminiConfigured = useCallback((configured: boolean) => {
    setGeminiConfiguredState(configured);
  }, []);

  const dismissToast = useCallback((id: number) => {
    const existing = timeoutsRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timeoutsRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    const id = toastCounterRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    const timer = setTimeout(() => {
      timeoutsRef.current.delete(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
    timeoutsRef.current.set(id, timer);
  }, []);

  const value = useMemo<OfflineContextValue>(
    () => ({
      offlineMode,
      setOfflineMode,
      toggleOfflineMode,
      activeRole,
      setActiveRole,
      briefLanguage,
      setBriefLanguage,
      highContrast,
      toggleHighContrast,
      refreshEpoch,
      triggerRefresh,
      geminiConfigured,
      setGeminiConfigured,
      notify,
    }),
    [
      offlineMode,
      setOfflineMode,
      toggleOfflineMode,
      activeRole,
      setActiveRole,
      briefLanguage,
      setBriefLanguage,
      highContrast,
      toggleHighContrast,
      refreshEpoch,
      triggerRefresh,
      geminiConfigured,
      setGeminiConfigured,
      notify,
    ]
  );

  return (
    <OfflineContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          className="no-print fixed right-5 bottom-5 z-[60] flex max-w-sm flex-col gap-2"
          aria-live="polite"
        >
          {toasts.map((toast) => {
            const iconMap: Record<ToastTone, React.ReactNode> = {
              success: (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--md-sys-color-inverse-primary)]" />
              ),
              warning: <AlertTriangle className="h-4 w-4 shrink-0 text-[#FFD18C]" />,
              error: <AlertTriangle className="h-4 w-4 shrink-0 text-[#FFB4AB]" />,
              info: (
                <Info className="h-4 w-4 shrink-0 text-[var(--md-sys-color-inverse-primary)]" />
              ),
            };
            return (
              <div
                key={toast.id}
                className="flex items-center gap-3 rounded-[var(--md-sys-shape-corner-small)] bg-[var(--md-sys-color-inverse-surface)] px-4 py-3 text-sm text-[var(--md-sys-color-inverse-on-surface)] shadow-md"
              >
                {iconMap[toast.tone]}
                <p className="flex-1 leading-snug">{toast.message}</p>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="rounded-full p-1 text-[var(--md-sys-color-inverse-on-surface)]/80 transition-colors hover:bg-white/10"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </OfflineContext.Provider>
  );
}

export function useOffline(): OfflineContextValue {
  const ctx = useContext(OfflineContext);
  if (!ctx) {
    throw new Error("useOffline must be used within an OfflineProvider");
  }
  return ctx;
}
