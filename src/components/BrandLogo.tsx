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
  const glowId = `bf-glow-${uid}`;
  const mintId = `bf-mint-${uid}`;
  const goldId = `bf-gold-${uid}`;
  const clipId = `bf-clip-${uid}`;

  const classes = [
    "bf-logo shrink-0 select-none",
    animateBuild ? "bf-logo-build" : "",
    pulse ? "bf-logo-pulse" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (variant === "transparent") {
    const tTealId = `bf-tt-${uid}`;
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
          <linearGradient id={tTealId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0F7066" />
            <stop offset="100%" stopColor="#073C37" />
          </linearGradient>
          <linearGradient id={goldId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E5AA34" />
            <stop offset="100%" stopColor="#9E6604" />
          </linearGradient>
        </defs>
        <g className="bf-layer-radar" fill="none" strokeLinecap="round">
          <path
            className="bf-radar-outer"
            d="M 164 78 A 106 106 0 0 1 348 78"
            stroke="#48645F"
            strokeOpacity="0.55"
            strokeWidth="9"
          />
          <path
            className="bf-radar-inner"
            d="M 198 106 A 66 66 0 0 1 314 106"
            stroke="#0D5C54"
            strokeWidth="12"
          />
          <g className="bf-radar-dot">
            <path
              d="M 256 100 L 262 115 L 277 121 L 262 127 L 256 142 L 250 127 L 235 121 L 250 115 Z"
              fill="#D99B26"
            />
            <circle cx="256" cy="121" r="3.5" fill="#FFDFB0" />
          </g>
        </g>
        <g className="bf-layer-base">
          <rect x="64" y="424" width="384" height="18" rx="9" fill="#CBEAE4" />
          <rect x="206" y="427" width="100" height="12" rx="6" fill="#D99B26" />
        </g>
        <g className="bf-layer-left-wing">
          <rect x="88" y="256" width="98" height="168" rx="9" fill="#F1F3EE" stroke="#0D5C54" strokeWidth="8" />
          <rect x="111" y="292" width="20" height="88" rx="6" fill="#B9EFE6" stroke="#0D5C54" strokeWidth="4" />
          <rect x="143" y="292" width="20" height="88" rx="6" fill="#B9EFE6" stroke="#0D5C54" strokeWidth="4" />
        </g>
        <g className="bf-layer-right-wing">
          <rect x="326" y="256" width="98" height="168" rx="9" fill="#F1F3EE" stroke="#0D5C54" strokeWidth="8" />
          <rect x="349" y="292" width="20" height="88" rx="6" fill="#B9EFE6" stroke="#0D5C54" strokeWidth="4" />
          <rect x="381" y="292" width="20" height="88" rx="6" fill="#B9EFE6" stroke="#0D5C54" strokeWidth="4" />
        </g>
        <g className="bf-layer-lower-eaves">
          <rect x="66" y="230" width="130" height="28" rx="8" fill="#FFFFFF" stroke="#0D5C54" strokeWidth="7" />
          <rect x="316" y="230" width="130" height="28" rx="8" fill="#FFFFFF" stroke="#0D5C54" strokeWidth="7" />
        </g>
        <g className="bf-layer-center">
          <rect x="184" y="198" width="144" height="226" rx="6" fill="#F6F7F4" />
          <rect x="176" y="194" width="32" height="230" rx="8" fill={`url(#${tTealId})`} />
          <rect x="304" y="194" width="32" height="230" rx="8" fill={`url(#${tTealId})`} />
          <rect x="220" y="234" width="72" height="12" rx="6" fill="#0D5C54" />
          <rect x="236" y="256" width="40" height="7" rx="3.5" fill="#D99B26" />
        </g>
        <g className="bf-layer-upper-roof">
          <rect x="148" y="170" width="216" height="30" rx="9" fill="#FFFFFF" stroke="#0D5C54" strokeWidth="7" />
          <rect x="132" y="152" width="248" height="19" rx="8" fill={`url(#${tTealId})`} />
        </g>
        <g className="bf-layer-door">
          <path d="M 224 424 V 334 A 32 32 0 0 1 288 334 V 424 Z" fill={`url(#${goldId})`} />
          <path d="M 234 424 V 338 A 22 22 0 0 1 278 338 V 424 Z" fill="#FFDFB0" fillOpacity="0.32" />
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
          <stop offset="0%" stopColor="#0F7066" />
          <stop offset="100%" stopColor="#073C37" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="22%" r="48%">
          <stop offset="0%" stopColor="#B9EFE6" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#B9EFE6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={mintId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#B9EFE6" />
          <stop offset="100%" stopColor="#6FD0C1" />
        </linearGradient>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F2B94B" />
          <stop offset="100%" stopColor="#9E6604" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="24" y="24" width="464" height="464" rx="116" />
        </clipPath>
      </defs>
      <g className="bf-layer-backdrop">
        <rect x="24" y="24" width="464" height="464" rx="116" fill={`url(#${bgId})`} />
        <rect
          x="24"
          y="24"
          width="464"
          height="464"
          fill={`url(#${glowId})`}
          clipPath={`url(#${clipId})`}
        />
        <rect
          x="32"
          y="32"
          width="448"
          height="448"
          rx="108"
          fill="none"
          stroke="#B9EFE6"
          strokeOpacity="0.26"
          strokeWidth="3"
        />
      </g>
      <g className="bf-layer-radar" fill="none" strokeLinecap="round">
        <path
          className="bf-radar-outer"
          d="M 176 96 A 94 94 0 0 1 336 96"
          stroke="#B9EFE6"
          strokeOpacity="0.5"
          strokeWidth="8"
        />
        <path
          className="bf-radar-inner"
          d="M 206 120 A 56 56 0 0 1 306 120"
          stroke="#B9EFE6"
          strokeWidth="11"
        />
        <g className="bf-radar-dot">
          <circle cx="256" cy="134" r="14" fill="#FFDFB0" fillOpacity="0.2" />
          <path
            d="M 256 116 L 261 129 L 274 134 L 261 139 L 256 152 L 251 139 L 238 134 L 251 129 Z"
            fill="#F5C156"
          />
          <circle cx="256" cy="134" r="3.5" fill="#FFFFFF" />
        </g>
      </g>
      <g className="bf-layer-base">
        <rect x="88" y="392" width="336" height="16" rx="8" fill="#B9EFE6" fillOpacity="0.34" />
        <rect x="212" y="395" width="88" height="10" rx="5" fill="#F2B94B" fillOpacity="0.88" />
      </g>
      <g className="bf-layer-left-wing">
        <rect x="110" y="250" width="86" height="142" rx="8" fill="#F6F7F4" />
        <rect x="130" y="280" width="18" height="76" rx="6" fill="#0D5C54" fillOpacity="0.26" />
        <rect x="158" y="280" width="18" height="76" rx="6" fill="#0D5C54" fillOpacity="0.26" />
      </g>
      <g className="bf-layer-right-wing">
        <rect x="316" y="250" width="86" height="142" rx="8" fill="#F6F7F4" />
        <rect x="336" y="280" width="18" height="76" rx="6" fill="#0D5C54" fillOpacity="0.26" />
        <rect x="364" y="280" width="18" height="76" rx="6" fill="#0D5C54" fillOpacity="0.26" />
      </g>
      <g className="bf-layer-lower-eaves">
        <rect x="90" y="228" width="114" height="24" rx="7" fill="#FFFFFF" />
        <rect x="308" y="228" width="114" height="24" rx="7" fill="#FFFFFF" />
      </g>
      <g className="bf-layer-center">
        <rect x="192" y="200" width="128" height="192" rx="6" fill="#EAF0ED" />
        <rect x="184" y="196" width="28" height="196" rx="7" fill={`url(#${mintId})`} />
        <rect x="300" y="196" width="28" height="196" rx="7" fill={`url(#${mintId})`} />
        <rect x="224" y="232" width="64" height="10" rx="5" fill="#0D5C54" fillOpacity="0.82" />
        <rect x="238" y="250" width="36" height="6" rx="3" fill="#D99B26" />
      </g>
      <g className="bf-layer-upper-roof">
        <rect x="160" y="176" width="192" height="26" rx="8" fill="#FFFFFF" />
        <rect x="146" y="162" width="220" height="16" rx="7" fill="#B9EFE6" />
      </g>
      <g className="bf-layer-door">
        <path d="M 228 392 V 314 A 28 28 0 0 1 284 314 V 392 Z" fill={`url(#${goldId})`} />
        <path d="M 237 392 V 318 A 19 19 0 0 1 275 318 V 392 Z" fill="#FFDFB0" fillOpacity="0.3" />
      </g>
    </svg>
  );
}
