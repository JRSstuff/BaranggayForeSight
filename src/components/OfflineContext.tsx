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
  refreshEpoch: number;
  triggerRefresh: () => void;
  geminiConfigured: boolean | null;
  setGeminiConfigured: (configured: boolean) => void;
  notify: (message: string, tone?: ToastTone) => void;
}

const STORAGE_KEY = "barangay_foresight_offline_mode";
const ROLE_STORAGE_KEY = "barangay_foresight_active_role";
const LANG_STORAGE_KEY = "barangay_foresight_brief_lang";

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
  const [refreshEpoch, setRefreshEpoch] = useState<number>(0);
  const [geminiConfigured, setGeminiConfiguredState] = useState<boolean | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounterRef = useRef<number>(1);
  const timeoutsRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "true") {
        setOfflineModeState(true);
      } else if (saved === "false") {
        setOfflineModeState(false);
      }
      const savedRole = window.localStorage.getItem(ROLE_STORAGE_KEY) as OfficialRole | null;
      if (savedRole && VALID_ROLES.includes(savedRole)) {
        setActiveRoleState(savedRole);
      }
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY) as BriefLanguage | null;
      if (savedLang && VALID_LANGS.includes(savedLang)) {
        setBriefLanguageState(savedLang);
      }
    } catch {
      // Ignore storage access errors in restricted contexts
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
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const setActiveRole = useCallback((role: OfficialRole) => {
    setActiveRoleState(role);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const setBriefLanguage = useCallback((lang: BriefLanguage) => {
    setBriefLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleOfflineMode = useCallback(() => {
    setOfflineModeState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors
      }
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

  const notify = useCallback(
    (message: string, tone: ToastTone = "success") => {
      const id = toastCounterRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      const timer = setTimeout(() => {
        timeoutsRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
      timeoutsRef.current.set(id, timer);
    },
    []
  );

  const value = useMemo<OfflineContextValue>(
    () => ({
      offlineMode,
      setOfflineMode,
      toggleOfflineMode,
      activeRole,
      setActiveRole,
      briefLanguage,
      setBriefLanguage,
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
          className="no-print fixed right-4 bottom-4 z-[60] flex max-w-sm flex-col gap-2"
          aria-live="polite"
        >
          {toasts.map((toast) => {
            const styleMap: Record<ToastTone, string> = {
              success: "border-emerald-200 bg-white text-[#0F172A]",
              warning: "border-amber-200 bg-amber-50 text-[#78350F]",
              error: "border-red-200 bg-red-50 text-[#7F1D1D]",
              info: "border-slate-200 bg-white text-[#0F172A]",
            };
            const iconMap: Record<ToastTone, React.ReactNode> = {
              success: <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F766E]" />,
              warning: <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" />,
              error: <AlertTriangle className="h-4 w-4 shrink-0 text-[#B91C1C]" />,
              info: <Info className="h-4 w-4 shrink-0 text-[#0F2942]" />,
            };
            return (
              <div
                key={toast.id}
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-lg ${styleMap[toast.tone]}`}
              >
                <span className="mt-0.5">{iconMap[toast.tone]}</span>
                <p className="flex-1 leading-snug">{toast.message}</p>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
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
