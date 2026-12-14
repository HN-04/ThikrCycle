import React from 'react';
import { IllustrationKey } from '../types/app';

export type AvatarVariant = 'sana' | 'layla' | 'amina' | 'noor';

export type SkinTone = 'fair' | 'light' | 'medium' | 'caramel' | 'brown' | 'deep';

export const SKIN_TONES: Array<{
  id: SkinTone;
  label: string;
  skin: string;
  cheek: string;
  outline: string;
  feature: string;
}> = [
  { id: 'fair', label: 'Porcelain', skin: '#F9DEC9', cheek: '#F4A2B2', outline: '#6B4A53', feature: '#4A2E37' },
  { id: 'light', label: 'Warm Peach', skin: '#F0C3A4', cheek: '#EC93A5', outline: '#68454C', feature: '#422730' },
  { id: 'medium', label: 'Golden Tan', skin: '#DBA077', cheek: '#DE7F8E', outline: '#5C392F', feature: '#341D1B' },
  { id: 'caramel', label: 'Caramel', skin: '#BE7F57', cheek: '#C96A79', outline: '#4C2D23', feature: '#2B1513' },
  { id: 'brown', label: 'Chestnut', skin: '#945A38', cheek: '#B55C6C', outline: '#3B2016', feature: '#210F0C' },
  { id: 'deep', label: 'Rich Espresso', skin: '#673B24', cheek: '#994C5B', outline: '#2B150E', feature: '#180A08' },
];

const DEFAULT_VARIANT_SKIN: Record<AvatarVariant, SkinTone> = {
  sana: 'light',
  layla: 'medium',
  amina: 'brown',
  noor: 'deep',
};

export function AvatarIllustration({
  variant = 'sana',
  skinTone,
  size = 44,
  className = '',
}: {
  variant?: AvatarVariant;
  skinTone?: SkinTone;
  size?: number;
  className?: string;
}) {
  const hijabPalette = {
    sana: { bg: '#F7E1E6', hijab: '#F2C1CE', hijabDark: '#DFA2B3' },
    layla: { bg: '#E8E0F7', hijab: '#C5B4EA', hijabDark: '#A894D9' },
    amina: { bg: '#DCEFE6', hijab: '#A4D8BF', hijabDark: '#82BFA3' },
    noor: { bg: '#FCEAD2', hijab: '#F4C79B', hijabDark: '#DFA876' },
  }[variant];

  const resolvedSkinId = skinTone ?? DEFAULT_VARIANT_SKIN[variant];
  const tone = SKIN_TONES.find((t) => t.id === resolvedSkinId) ?? SKIN_TONES[1];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="31" fill={hijabPalette.bg} stroke="#E9D6D9" strokeWidth="1.5" />
      {/* Shoulders / Hijab drape */}
      <path
        d="M14 55C15.5 43.5 22.5 39 32 39C41.5 39 48.5 43.5 50 55C45 59.5 38.8 62 32 62C25.2 62 19 59.5 14 55Z"
        fill={hijabPalette.hijab}
        stroke="#6B4A53"
        strokeWidth="1.6"
      />
      {/* Hijab hood */}
      <path
        d="M17.5 33C17.5 21 23.5 14 32 14C40.5 14 46.5 21 46.5 33C46.5 41 42.5 47 32 47C21.5 47 17.5 41 17.5 33Z"
        fill={hijabPalette.hijab}
        stroke="#6B4A53"
        strokeWidth="1.6"
      />
      {/* Inner shadow wrap */}
      <path
        d="M21 41C23.5 44.5 27.5 46.5 32 46.5C36.5 46.5 40.5 44.5 43 41"
        stroke={hijabPalette.hijabDark}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Face */}
      <ellipse cx="32" cy="31.5" rx="9.8" ry="11.2" fill={tone.skin} stroke={tone.outline} strokeWidth="1.4" />
      {/* Eyes + subtle warm catchlights */}
      <circle cx="28.3" cy="31" r="1.55" fill={tone.feature} />
      <circle cx="27.8" cy="30.45" r="0.45" fill="#FFFFFF" opacity="0.8" />
      <circle cx="35.7" cy="31" r="1.55" fill={tone.feature} />
      <circle cx="35.2" cy="30.45" r="0.45" fill="#FFFFFF" opacity="0.8" />
      {/* Cheeks */}
      <ellipse cx="25.8" cy="34.2" rx="2.1" ry="1.2" fill={tone.cheek} opacity="0.58" />
      <ellipse cx="38.2" cy="34.2" rx="2.1" ry="1.2" fill={tone.cheek} opacity="0.58" />
      {/* Gentle smile */}
      <path
        d="M29.4 35.8C30.4 37.2 33.6 37.2 34.6 35.8"
        stroke={tone.feature}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ModuleIllustration({
  type,
  size = 46,
  className = '',
}: {
  type: IllustrationKey;
  size?: number;
  className?: string;
}) {
  switch (type) {
    case 'diamond':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M20 18H44L53 29L32 52L11 29L20 18Z" fill="#CFE1FF" stroke="#3E5088" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M20 18L26 29L32 52L38 29L44 18" stroke="#3E5088" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M11 29H53" stroke="#3E5088" strokeWidth="1.8" />
          <path d="M26 29L32 18L38 29" fill="#EEF4FF" stroke="#3E5088" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M52 13L53.5 16.5L57 18L53.5 19.5L52 23L50.5 19.5L47 18L50.5 16.5L52 13Z" fill="#FBD38D" stroke="#3E5088" strokeWidth="1.2" />
          <path d="M12 40L13 42.5L15.5 43.5L13 44.5L12 47L11 44.5L8.5 43.5L11 42.5L12 40Z" fill="#F9B4C8" stroke="#3E5088" strokeWidth="1.1" />
        </svg>
      );
    case 'sun':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 7L36 14L44 10L44 18L53 19L49 26L56 32L49 38L53 45L44 46L44 54L36 50L32 57L28 50L20 54L20 46L11 45L15 38L8 32L15 26L11 19L20 18L20 10L28 14L32 7Z"
            fill="#FCD36B"
            stroke="#8A6118"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="14" fill="#FFE69A" stroke="#8A6118" strokeWidth="1.8" />
          <circle cx="27.5" cy="30.5" r="1.5" fill="#6E4B10" />
          <circle cx="36.5" cy="30.5" r="1.5" fill="#6E4B10" />
          <path d="M29.2 35C30.4 36.6 33.6 36.6 34.8 35" stroke="#6E4B10" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'palm':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M33 27C31 35 30 44 29 54H36C35.5 44 36 35 37 27" fill="#D5A177" stroke="#5E432C" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M31 36H35.5M30.5 42H35.5M30 48H35.5" stroke="#8C6342" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M34 25C26 17 15 18 12 26C19 25 26 26 33 28" fill="#8CD2A7" stroke="#2D6A4A" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M34 25C30 14 21 10 15 14C22 16 28 20 33 26" fill="#A6E0BA" stroke="#2D6A4A" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M34 25C41 14 51 15 54 24C47 23 40 25 35 28" fill="#8CD2A7" stroke="#2D6A4A" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M34 25C38 14 46 10 51 13C44 16 39 20 35 26" fill="#A6E0BA" stroke="#2D6A4A" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="31.5" cy="28" r="2.3" fill="#B57B50" stroke="#5E432C" strokeWidth="1.4" />
          <circle cx="36" cy="28.5" r="2.3" fill="#B57B50" stroke="#5E432C" strokeWidth="1.4" />
        </svg>
      );
    case 'beads':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M22 44L14 52M22 44L18 54" stroke="#9B4D5E" strokeWidth="2.2" strokeLinecap="round" />
          {[
            [24, 41, '#F6A8B8'],
            [21, 34, '#FAD0C4'],
            [22, 26, '#F6A8B8'],
            [27, 19, '#FAD0C4'],
            [35, 16, '#F6A8B8'],
            [43, 18, '#FAD0C4'],
            [48, 24, '#F6A8B8'],
            [49, 32, '#FAD0C4'],
            [45, 39, '#F6A8B8'],
            [38, 43, '#FAD0C4'],
            [31, 44, '#F6A8B8'],
          ].map(([cx, cy, fill], i) => (
            <circle
              key={i}
              cx={cx as number}
              cy={cy as number}
              r="4.2"
              fill={fill as string}
              stroke="#8B4856"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      );
    case 'book':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M12 20C18 17 26 17 32 22C38 17 46 17 52 20V46C46 43 38 43 32 48C26 43 18 43 12 46V20Z" fill="#DFCEF9" stroke="#5D438A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M15 18C21 15 27 16 32 21C37 16 43 15 49 18V42C43 39 37 40 32 44C27 40 21 39 15 42V18Z" fill="#FFFDF9" stroke="#5D438A" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M32 21V44" stroke="#5D438A" strokeWidth="1.8" />
          <path d="M19 25H27M19 30H27M19 35H25" stroke="#A690CE" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M37 25H45M37 30H45M37 35H43" stroke="#A690CE" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M51 11L52.3 14L55.3 15.2L52.3 16.5L51 19.5L49.7 16.5L46.7 15.2L49.7 14L51 11Z" fill="#FBD38D" stroke="#5D438A" strokeWidth="1.1" />
        </svg>
      );
    case 'scales':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 14V48" stroke="#8C4A60" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M22 48H42" stroke="#8C4A60" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 22H48" stroke="#8C4A60" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="14" r="3" fill="#F8B4CB" stroke="#8C4A60" strokeWidth="1.8" />
          <path d="M16 22L11 35H21L16 22Z" stroke="#8C4A60" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10 35C10 38.8 12.7 41 16 41C19.3 41 22 38.8 22 35H10Z" fill="#FAD2E0" stroke="#8C4A60" strokeWidth="1.7" />
          <path d="M48 22L43 35H53L48 22Z" stroke="#8C4A60" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M42 35C42 38.8 44.7 41 48 41C51.3 41 54 38.8 54 35H42Z" fill="#FAD2E0" stroke="#8C4A60" strokeWidth="1.7" />
        </svg>
      );
    case 'sparkleHeart':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 50C32 50 13 38.5 13 24.5C13 18.2 17.8 13.5 23.5 13.5C27.2 13.5 30.3 15.5 32 18.4C33.7 15.5 36.8 13.5 40.5 13.5C46.2 13.5 51 18.2 51 24.5C51 38.5 32 50 32 50Z"
            fill="#BFE6F9"
            stroke="#2B6282"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M49 12L50.5 15.5L54 17L50.5 18.5L49 22L47.5 18.5L44 17L47.5 15.5L49 12Z" fill="#FCE08B" stroke="#2B6282" strokeWidth="1.2" />
        </svg>
      );
    case 'shield':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 11L49 17.5V31.5C49 42.5 41.8 50.2 32 54C22.2 50.2 15 42.5 15 31.5V17.5L32 11Z"
            fill="#F9D0DE"
            stroke="#863956"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M25.5 32L30 36.5L39.5 26.5" stroke="#863956" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'crescent':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M35 12C25.6 12 18 19.6 18 29C18 38.4 25.6 46 35 46C40.5 46 45.4 43.3 48.5 39.2C47.2 39.6 45.8 39.8 44.3 39.8C36.5 39.8 30.2 33.5 30.2 25.7C30.2 20.1 33.5 15.2 38.3 13C37.2 12.4 36.1 12 35 12Z"
            fill="#FDE08D"
            stroke="#8B6328"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M15 48H43C46.3 48 49 45.5 49 42.3C49 39.4 46.8 37 43.9 36.7C42.9 32.9 39.5 30 35.4 30C31.5 30 28.2 32.5 27.1 36C26.5 35.8 25.8 35.7 25.1 35.7C21.7 35.7 19 38.3 18.8 41.6C16.6 42.1 15 44.1 15 46.5V48Z"
            fill="#FFF7FA"
            stroke="#9B7583"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M47 16L48.3 19L51.3 20.2L48.3 21.5L47 24.5L45.7 21.5L42.7 20.2L45.7 19L47 16Z" fill="#F9B4C8" />
        </svg>
      );
    case 'duaHands':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M28 45C20 45 14 39 14 31V22C14 20.3 15.3 19 17 19C18.7 19 20 20.3 20 22V28M20 28V18C20 16.3 21.3 15 23 15C24.7 15 26 16.3 26 18V28M26 28V20C26 18.3 27.3 17 29 17C30.7 17 32 18.3 32 20V38C32 42 30.2 45 28 45Z"
            fill="#F9D5C4"
            stroke="#7B4C42"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M36 45C44 45 50 39 50 31V22C50 20.3 48.7 19 47 19C45.3 19 44 20.3 44 22V28M44 28V18C44 16.3 42.7 15 41 15C39.3 15 38 16.3 38 18V28M38 28V20C38 18.3 36.7 17 35 17C33.3 17 32 18.3 32 20V38C32 42 33.8 45 36 45Z"
            fill="#F9D5C4"
            stroke="#7B4C42"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M32 8L33.2 10.8L36 12L33.2 13.2L32 16L30.8 13.2L28 12L30.8 10.8L32 8Z" fill="#FBD38D" stroke="#7B4C42" strokeWidth="1" />
        </svg>
      );
  }
}

export function TreasureChestIcon({ size = 46 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="11" y="27" width="42" height="24" rx="5" fill="#D59A62" stroke="#6E4422" strokeWidth="2" />
      <path d="M11 29C11 20 18 15 32 15C46 15 53 20 53 29H11Z" fill="#E5AE77" stroke="#6E4422" strokeWidth="2" />
      <path d="M11 33H53" stroke="#F8D272" strokeWidth="3.5" />
      <rect x="27" y="29" width="10" height="11" rx="2.5" fill="#FCE08B" stroke="#6E4422" strokeWidth="1.8" />
      <circle cx="32" cy="34.5" r="1.5" fill="#6E4422" />
      <circle cx="12" cy="49" r="3" fill="#FCE08B" stroke="#6E4422" strokeWidth="1.4" />
      <circle cx="17" cy="51" r="2.6" fill="#FCE08B" stroke="#6E4422" strokeWidth="1.4" />
      <path d="M51 12L52.5 15.5L56 17L52.5 18.5L51 22L49.5 18.5L46 17L49.5 15.5L51 12Z" fill="#FCE08B" stroke="#6E4422" strokeWidth="1.1" />
    </svg>
  );
}
