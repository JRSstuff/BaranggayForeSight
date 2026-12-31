"use client";

import React from "react";
import {
  CalendarCheck,
  Check,
  Clock,
  Cloud,
  Compass,
  Contrast,
  Copy,
  Database,
  Download,
  FileText,
  Folder,
  Info,
  Lock,
  Menu,
  Plus,
  Printer,
  Radar,
  Scan,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Table,
  Tag,
  Trash,
  UserCheck,
  Wallet,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from "kubai-icons-react/line";

interface IconWrapProps {
  className?: string;
  size?: number;
  title?: string;
}

function makeIcon(
  Comp: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
    variant?: "outline" | "line-duo" | "fill" | "solid-tint";
    trigger?: "hover" | "parent" | "auto" | "none";
    className?: string;
    title?: string;
  }>,
  defaultSize = 18
) {
  return function WrappedKubaiIcon({
    className,
    size = defaultSize,
    title,
  }: IconWrapProps) {
    return (
      <Comp
        size={size}
        color="currentColor"
        strokeWidth={1.75}
        variant="outline"
        trigger="auto"
        className={className}
        title={title}
      />
    );
  };
}

export const KubaiRadar = makeIcon(Radar, 18);
export const KubaiWallet = makeIcon(Wallet, 18);
export const KubaiScan = makeIcon(Scan, 18);
export const KubaiLock = makeIcon(Lock, 18);
export const KubaiSparkles = makeIcon(Sparkles, 18);
export const KubaiFileText = makeIcon(FileText, 18);
export const KubaiShieldCheck = makeIcon(ShieldCheck, 18);
export const KubaiShieldAlert = makeIcon(ShieldAlert, 18);
export const KubaiCloud = makeIcon(Cloud, 18);
export const KubaiTrash = makeIcon(Trash, 16);
export const KubaiSearch = makeIcon(Search, 16);
export const KubaiSend = makeIcon(Send, 16);
export const KubaiCalendarCheck = makeIcon(CalendarCheck, 18);
export const KubaiDownload = makeIcon(Download, 16);
export const KubaiCopy = makeIcon(Copy, 16);
export const KubaiPrinter = makeIcon(Printer, 16);
export const KubaiMenu = makeIcon(Menu, 20);
export const KubaiPlus = makeIcon(Plus, 18);
export const KubaiTag = makeIcon(Tag, 14);
export const KubaiCompass = makeIcon(Compass, 16);
export const KubaiUserCheck = makeIcon(UserCheck, 16);
export const KubaiWifi = makeIcon(Wifi, 15);
export const KubaiWifiOff = makeIcon(WifiOff, 15);
export const KubaiFolder = makeIcon(Folder, 18);
export const KubaiDatabase = makeIcon(Database, 14);
export const KubaiWrench = makeIcon(Wrench, 14);
export const KubaiContrast = makeIcon(Contrast, 16);
export const KubaiTable = makeIcon(Table, 18);
export const KubaiClock = makeIcon(Clock, 16);
export const KubaiCheck = makeIcon(Check, 16);
export const KubaiInfo = makeIcon(Info, 16);
export const KubaiClose = makeIcon(X, 16);
