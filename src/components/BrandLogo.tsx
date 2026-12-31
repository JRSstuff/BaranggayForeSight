"use client";

import React, { useId } from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
  animateBuild?: boolean;
  pulse?: boolean;
  variant?: "badge" | "transparent";
}

export function BrandLogo({
  size = 40,
  className = "",
  animateBuild = false,
  pulse = false,
  variant = "badge",
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `bf-bg-${uid}`;
  const mintId = `bf-mint-${uid}`;

  const classes = [
    "bf-logo shrink-0 select-none",
    animateBuild ? "bf-logo-build" : "",
    pulse ? "bf-logo-pulse" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (variant === "transparent") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        width={size}
        height={size}
        className={classes}
        role="img"
        aria-label="BarangayForesight"
      >
        <g className="bf-layer-radar" fill="none" strokeLinecap="round">
          <path
            className="bf-radar-inner"
            d="M 206 108 A 62 62 0 0 1 306 108"
            stroke="#0D5C54"
            strokeWidth="12"
          />
          <path
            className="bf-radar-outer"
            d="M 174 78 A 104 104 0 0 1 338 78"
            stroke="#48645F"
            strokeOpacity="0.55"
            strokeWidth="9"
          />
          <circle className="bf-radar-dot" cx="256" cy="124" r="9" fill="#8B5B00" />
        </g>
        <g className="bf-layer-base">
          <rect x="64" y="424" width="384" height="18" rx="9" fill="#CBEAE4" />
        </g>
        <g className="bf-layer-left-wing">
          <rect x="88" y="252" width="102" height="172" rx="8" fill="#E9ECE6" stroke="#0D5C54" strokeWidth="8" />
          <rect x="108" y="278" width="54" height="42" rx="5" fill="#B9EFE6" stroke="#0D5C54" strokeWidth="5" />
          <rect x="108" y="340" width="54" height="56" rx="5" fill="#B9EFE6" stroke="#0D5C54" strokeWidth="5" />
        </g>
        <g className="bf-layer-right-wing">
          <rect x="322" y="252" width="102" height="172" rx="8" fill="#E9ECE6" stroke="#0D5C54" strokeWidth="8" />
          <rect x="350" y="278" width="54" height="42" rx="5" fill="#B9EFE6" stroke="#0D5C54" strokeWidth="5" />
          <rect x="350" y="340" width="54" height="42" rx="5" fill="#B9EFE6" stroke="#0D5C54" strokeWidth="5" />
        </g>
        <g className="bf-layer-lower-eaves">
          <rect x="66" y="226" width="134" height="26" rx="7" fill="#FFFFFF" stroke="#0D5C54" strokeWidth="7" />
          <rect x="312" y="226" width="134" height="26" rx="7" fill="#FFFFFF" stroke="#0D5C54" strokeWidth="7" />
        </g>
        <g className="bf-layer-center">
          <rect x="184" y="196" width="144" height="228" rx="6" fill="#F6F7F4" />
          <rect x="178" y="192" width="32" height="232" rx="7" fill="#0D5C54" />
          <rect x="302" y="192" width="32" height="232" rx="7" fill="#0D5C54" />
          <rect x="210" y="256" width="92" height="50" rx="6" fill="#FFFFFF" stroke="#0D5C54" strokeWidth="5" />
          <rect x="224" y="272" width="64" height="9" rx="4.5" fill="#0D5C54" />
          <rect x="236" y="288" width="40" height="6" rx="3" fill="#8B5B00" />
        </g>
        <g className="bf-layer-upper-roof">
          <rect x="150" y="170" width="212" height="28" rx="8" fill="#FFFFFF" stroke="#0D5C54" strokeWidth="7" />
          <rect x="136" y="152" width="240" height="18" rx="7" fill="#0D5C54" />
        </g>
        <g className="bf-layer-door">
          <rect x="228" y="328" width="56" height="96" rx="7" fill="#8B5B00" />
          <rect x="235" y="335" width="42" height="82" rx="4" fill="#A66E08" />
          <circle cx="270" cy="378" r="4" fill="#FFDFB0" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={classes}
      role="img"
      aria-label="BarangayForesight"
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0F6B62" />
          <stop offset="100%" stopColor="#09453F" />
        </linearGradient>
        <linearGradient id={mintId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#B9EFE6" />
          <stop offset="100%" stopColor="#7FD5C7" />
        </linearGradient>
      </defs>
      <g className="bf-layer-backdrop">
        <rect x="24" y="24" width="464" height="464" rx="108" fill={`url(#${bgId})`} />
        <rect
          x="34"
          y="34"
          width="444"
          height="444"
          rx="98"
          fill="none"
          stroke="#B9EFE6"
          strokeOpacity="0.24"
          strokeWidth="3"
        />
      </g>
      <g className="bf-layer-radar" fill="none" strokeLinecap="round">
        <path
          className="bf-radar-inner"
          d="M 212 132 A 54 54 0 0 1 300 132"
          stroke="#B9EFE6"
          strokeWidth="10"
        />
        <path
          className="bf-radar-outer"
          d="M 184 106 A 90 90 0 0 1 328 106"
          stroke="#B9EFE6"
          strokeOpacity="0.55"
          strokeWidth="8"
        />
        <circle className="bf-radar-dot" cx="256" cy="146" r="8" fill="#FFDFB0" />
      </g>
      <g className="bf-layer-base">
        <rect x="92" y="388" width="328" height="16" rx="8" fill="#B9EFE6" fillOpacity="0.35" />
      </g>
      <g className="bf-layer-left-wing">
        <rect x="116" y="244" width="84" height="144" rx="6" fill="#F6F7F4" />
        <rect x="132" y="264" width="44" height="36" rx="4" fill="#0D5C54" fillOpacity="0.28" />
        <rect x="132" y="316" width="44" height="46" rx="4" fill="#0D5C54" fillOpacity="0.22" />
      </g>
      <g className="bf-layer-right-wing">
        <rect x="312" y="244" width="84" height="144" rx="6" fill="#F6F7F4" />
        <rect x="336" y="264" width="44" height="36" rx="4" fill="#0D5C54" fillOpacity="0.28" />
        <rect x="336" y="316" width="44" height="34" rx="4" fill="#0D5C54" fillOpacity="0.22" />
      </g>
      <g className="bf-layer-lower-eaves">
        <rect x="96" y="224" width="114" height="22" rx="6" fill="#FFFFFF" />
        <rect x="302" y="224" width="114" height="22" rx="6" fill="#FFFFFF" />
      </g>
      <g className="bf-layer-center">
        <rect x="194" y="198" width="124" height="190" rx="6" fill="#E9ECE6" />
        <rect x="190" y="194" width="26" height="194" rx="6" fill={`url(#${mintId})`} />
        <rect x="296" y="194" width="26" height="194" rx="6" fill={`url(#${mintId})`} />
        <rect x="216" y="248" width="80" height="42" rx="5" fill="#FFFFFF" />
        <rect x="228" y="262" width="56" height="8" rx="4" fill="#0D5C54" />
        <rect x="238" y="276" width="36" height="5" rx="2.5" fill="#8B5B00" />
      </g>
      <g className="bf-layer-upper-roof">
        <rect x="166" y="176" width="180" height="24" rx="7" fill="#FFFFFF" />
        <rect x="154" y="164" width="204" height="15" rx="6" fill="#B9EFE6" />
      </g>
      <g className="bf-layer-door">
        <rect x="232" y="308" width="48" height="80" rx="6" fill="#8B5B00" />
        <rect x="238" y="314" width="36" height="68" rx="3" fill="#A66E08" />
        <circle cx="268" cy="350" r="3.5" fill="#FFDFB0" />
      </g>
    </svg>
  );
}
