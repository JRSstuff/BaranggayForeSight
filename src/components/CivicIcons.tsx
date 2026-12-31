"use client";

import React from "react";
import CalendarCheck from "kubai-icons-react/line/icons/calendar-check";
import Check from "kubai-icons-react/line/icons/check";
import Clock from "kubai-icons-react/line/icons/clock";
import Cloud from "kubai-icons-react/line/icons/cloud";
import Compass from "kubai-icons-react/line/icons/compass";
import Contrast from "kubai-icons-react/line/icons/contrast";
import Copy from "kubai-icons-react/line/icons/copy";
import Database from "kubai-icons-react/line/icons/database";
import Download from "kubai-icons-react/line/icons/download";
import FileText from "kubai-icons-react/line/icons/file-text";
import Folder from "kubai-icons-react/line/icons/folder";
import Info from "kubai-icons-react/line/icons/info";
import Lock from "kubai-icons-react/line/icons/lock";
import Menu from "kubai-icons-react/line/icons/menu";
import Plus from "kubai-icons-react/line/icons/plus";
import Printer from "kubai-icons-react/line/icons/printer";
import Radar from "kubai-icons-react/line/icons/radar";
import Scan from "kubai-icons-react/line/icons/scan";
import Search from "kubai-icons-react/line/icons/search";
import Send from "kubai-icons-react/line/icons/send";
import ShieldAlert from "kubai-icons-react/line/icons/shield-alert";
import ShieldCheck from "kubai-icons-react/line/icons/shield-check";
import Sparkles from "kubai-icons-react/line/icons/sparkles";
import Table from "kubai-icons-react/line/icons/table";
import Tag from "kubai-icons-react/line/icons/tag";
import Trash from "kubai-icons-react/line/icons/trash";
import UserCheck from "kubai-icons-react/line/icons/user-check";
import Wallet from "kubai-icons-react/line/icons/wallet";
import Wifi from "kubai-icons-react/line/icons/wifi";
import WifiOff from "kubai-icons-react/line/icons/wifi-off";
import Wrench from "kubai-icons-react/line/icons/wrench";
import X from "kubai-icons-react/line/icons/x";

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
