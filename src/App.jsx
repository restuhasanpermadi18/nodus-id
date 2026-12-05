import { supabase } from './supabaseClient';
import {
  fetchPublicCreators,
  fetchPublicVerifiedDeals,
  signInCreator,
  restoreCreatorSession,
  createDealInDb,
  updateDealInDb,
  createPackageInDb,
  deletePackageInDb,
  updateCreatorProfileInDb,
  createManualPortfolioInDb
} from './services/nodusApi';

import React, { useState, useEffect, useMemo } from 'react';

// Memastikan Tailwind CSS & Google Fonts selalu termuat di lingkungan Vite + React
if (typeof document !== 'undefined') {
  if (!document.getElementById('nodus-fonts')) {
    const fontLink = document.createElement('link');
    fontLink.id = 'nodus-fonts';
    fontLink.rel = 'stylesheet';
    fontLink.href = '[https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap](https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap)';
    document.head.appendChild(fontLink);
  }
  if (!document.getElementById('nodus-tailwind-cdn')) {
    const twScript = document.createElement('script');
    twScript.id = 'nodus-tailwind-cdn';
    twScript.src = '[https://cdn.tailwindcss.com](https://cdn.tailwindcss.com)';
    document.head.appendChild(twScript);
  }
  if (!document.getElementById('nodus-custom-styles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'nodus-custom-styles';
    styleEl.textContent = `
      html, body { font-family: 'Inter', system-ui, sans-serif; background-color: #F8F9FB; color: #18181B; margin: 0; padding: 0; width: 100%; min-height: 100vh; display: block !important; }
      #root { width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 !important; text-align: left !important; }
      h1, h2, h3, h4, .font-display { font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; }
      .no-scrollbar::-webkit-scrollbar { display: none; }
      .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      .card-scrim { background: linear-gradient(180deg, rgba(24, 24, 27, 0.02) 38%, rgba(24, 24, 27, 0.86) 100%); }
    `;
    document.head.appendChild(styleEl);
  }
}

// =========================================================================
// 1. SEED DATA & CONSTANTS
// =========================================================================
const STORAGE_KEY = 'nodus_v3_state';
const SHORTLIST_KEY = 'nodus_v3_shortlist';

const INITIAL_CREATORS = [
  {
    id: 'cr-1',
    username: 'alyaputri',
    fullName: 'Alya Putri',
    tagline: 'Beauty, Skincare & Daily Lifestyle Storyteller',
    bio: 'Membantu brand kecantikan dan gaya hidup membangun kepercayaan audiens lewat ulasan jujur, storytelling visual hangat, dan hook yang relevan untuk Gen-Z & Milenial.',
    location: 'Jakarta Selatan',
    availabilityStatus: 'OPEN',
    availableDate: '',
    niches: ['Beauty', 'Lifestyle'],
    platforms: ['TikTok', 'Instagram', 'UGC'],
    primaryPlatform: 'TikTok',
    primaryFollowers: '165K',
    igFollowers: 48500,
    tiktokFollowers: 165000,
    youtubeSubs: 12400,
    publicWhatsapp: '6281290001122',
    photoUrl: '[https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80](https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80)',
    fallbackPhotoUrl: '[https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80](https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80)',
    packages: [
      {
        id: 'pkg-1',
        title: 'TikTok Dedicated Review + Storytelling (60–90s)',
        platform: 'TikTok',
        description: 'Riset konsep, scriptwriting, syuting HD, editing dinamis, dan 1x revisi minor.',
        minPrice: 1500000,
        maxPrice: 2400000,
        deliveryDays: 5
      },
      {
        id: 'pkg-2',
        title: 'Instagram Reels Aesthetic + 3 Frame Story Link',
        platform: 'Instagram',
        description: 'Konten visual clean untuk feed/reels beserta 3 frame IG Story dengan tautan produk.',
        minPrice: 1300000,
        maxPrice: 2000000,
        deliveryDays: 4
      },
      {
        id: 'pkg-3',
        title: 'UGC Raw Video Bundle (Tanpa Posting Pribadi)',
        platform: 'UGC',
        description: '2 variasi video vertikal siap pakai untuk kebutuhan TikTok Ads atau Meta Ads.',
        minPrice: 1100000,
        maxPrice: 1650000,
        deliveryDays: 3
      }
    ],
    manualPortfolios: [
      {
        id: 'mp-1',
        brandName: 'Avoskin Beauty',
        campaignDate: 'Oktober 2026',
        deliverables: ['1x TikTok Dedicated', 'IG Story Mirroring'],
        contentUrl: '[https://www.tiktok.com](https://www.tiktok.com)',
        publicNote: 'Organic reach 410K views dalam 7 hari pertama'
      }
    ]
  },
  {
    id: 'cr-2',
    username: 'dimaspratama',
    fullName: 'Dimas Pratama',
    tagline: 'Tech Reviewer, Desk Setup & Productivity Gear',
    bio: 'Mengulas gadget, laptop kerja, audio gear, dan ekosistem produktivitas dengan pendekatan teknis yang ringkas dan mudah dipahami.',
    location: 'Bandung',
    availabilityStatus: 'LIMITED',
    availableDate: '',
    niches: ['Tech', 'Lifestyle'],
    platforms: ['YouTube', 'TikTok', 'Instagram'],
    primaryPlatform: 'YouTube',
    primaryFollowers: '89K',
    igFollowers: 34000,
    tiktokFollowers: 210000,
    youtubeSubs: 89000,
    publicWhatsapp: '6281322003344',
    photoUrl: '[https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80](https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80)',
    fallbackPhotoUrl: '[https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80](https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80)',
    packages: [
      {
        id: 'pkg-201',
        title: 'TikTok & Reels Short Tech Deep-Dive (60s)',
        platform: 'TikTok',
        description: 'Pengujian fitur utama produk dengan B-roll makro sinematik dan skenario pemakaian nyata.',
        minPrice: 2500000,
        maxPrice: 3500000,
        deliveryDays: 6
      },
      {
        id: 'pkg-202',
        title: 'YouTube Dedicated Review (8–12 Menit)',
        platform: 'YouTube',
        description: 'Ulasan mendalam evergreen lengkap dengan chapter timestamp & link pembelian.',
        minPrice: 4500000,
        maxPrice: 6500000,
        deliveryDays: 10
      }
    ],
    manualPortfolios: [
      {
        id: 'mp-201',
        brandName: 'Logitech Indonesia',
        campaignDate: 'November 2026',
        deliverables: ['1x YouTube Integrated', '1x TikTok Cutdown'],
        contentUrl: '[https://www.youtube.com](https://www.youtube.com)',
        publicNote: '68K views organik & CTR tinggi pada link deskripsi'
      },
      {
        id: 'mp-202',
        brandName: 'Baseus Official',
        campaignDate: 'Oktober 2026',
        deliverables: ['1x TikTok Review'],
        contentUrl: '[https://www.tiktok.com](https://www.tiktok.com)',
        publicNote: 'Terjual 1.200+ unit lewat keranjang kuning'
      }
    ]
  },
  {
    id: 'cr-3',
    username: 'clarissawijaya',
    fullName: 'Clarissa Wijaya',
    tagline: 'F&B Explorer, Cafe Hopping & Home Living UGC',
    bio: 'Berburu kuliner lokal, kafe estetik, dan produk F&B kemasan dengan penyampaian ekspresif yang menggugah selera.',
    location: 'Surabaya',
    availabilityStatus: 'OPEN',
    availableDate: '',
    niches: ['F&B', 'Lifestyle'],
    platforms: ['TikTok', 'Instagram', 'UGC'],
    primaryPlatform: 'Instagram',
    primaryFollowers: '74K',
    igFollowers: 74000,
    tiktokFollowers: 185000,
    youtubeSubs: 9500,
    publicWhatsapp: '6281234567890',
    photoUrl: '[https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80](https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80)',
    fallbackPhotoUrl: '[https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80](https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80)',
    packages: [
      {
        id: 'pkg-301',
        title: 'Outlet Visit & Food Review (TikTok + IG Reels)',
        platform: 'TikTok',
        description: 'Kunjungan langsung ke lokasi outlet, detail tekstur menu, dan ulasan jujur.',
        minPrice: 1400000,
        maxPrice: 2100000,
        deliveryDays: 4
      },
      {
        id: 'pkg-302',
        title: 'Performance UGC Pack (3 Hook Variations)',
        platform: 'UGC',
        description: 'Aset iklan video vertikal khusus Meta & TikTok Ads dengan 3 variasi pembuka.',
        minPrice: 1600000,
        maxPrice: 2300000,
        deliveryDays: 4
      }
    ],
    manualPortfolios: [
      {
        id: 'mp-301',
        brandName: 'Fore Coffee',
        campaignDate: 'Oktober 2026',
        deliverables: ['1x TikTok Store Visit'],
        contentUrl: '[https://www.tiktok.com](https://www.tiktok.com)',
        publicNote: '520K views & antrean outlet akhir pekan'
      }
    ]
  },
  {
    id: 'cr-4',
    username: 'nadiafinansial',
    fullName: 'Nadia Kusuma',
    tagline: 'Personal Finance, Investasi & Karir Profesional',
    bio: 'Menyederhanakan topik menabung, reksa dana, proteksi, dan manajemen gaji pertama agar praktis diterapkan pekerja muda.',
    location: 'Jakarta Pusat',
    availabilityStatus: 'OPEN',
    availableDate: '',
    niches: ['Finance'],
    platforms: ['Instagram', 'TikTok', 'YouTube'],
    primaryPlatform: 'Instagram',
    primaryFollowers: '112K',
    igFollowers: 112000,
    tiktokFollowers: 145000,
    youtubeSubs: 42000,
    publicWhatsapp: '6281188990011',
    photoUrl: '[https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80](https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80)',
    fallbackPhotoUrl: '[https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80](https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80)',
    packages: [
      {
        id: 'pkg-401',
        title: 'Edukasi Finansial Reels + Carousel Ringkasan',
        platform: 'Instagram',
        description: 'Studi kasus nyata menggunakan aplikasi finansial Anda dengan bahasa kredibel.',
        minPrice: 2800000,
        maxPrice: 3900000,
        deliveryDays: 5
      },
      {
        id: 'pkg-402',
        title: 'TikTok Storytelling & Simulasi Hitungan (60–90s)',
        platform: 'TikTok',
        description: 'Simulasi visual perhitungan keuangan menggunakan produk brand Anda.',
        minPrice: 2500000,
        maxPrice: 3500000,
        deliveryDays: 5
      }
    ],
    manualPortfolios: [
      {
        id: 'mp-401',
        brandName: 'Bibit.id',
        campaignDate: 'November 2026',
        deliverables: ['1x IG Reels', '1x TikTok'],
        contentUrl: '[https://www.instagram.com](https://www.instagram.com)',
        publicNote: '4.800+ saves pada konten simulasi dana darurat'
      },
      {
        id: 'mp-402',
        brandName: 'Bank Jago',
        campaignDate: 'September 2026',
        deliverables: ['1x TikTok Educational'],
        contentUrl: '[https://www.tiktok.com](https://www.tiktok.com)',
        publicNote: 'Fitur Kantong Bersama untuk pasangan muda'
      }
    ]
  }
];

const INITIAL_DEALS = [
  {
    id: 'dl-101',
    creatorId: 'cr-1',
    brandName: 'Somethinc',
    campaignTitle: 'Calm Down Skinpair Launch',
    sourceType: 'AGENCY',
    agencyName: 'Nusantaratalent Agency',
    amount: 3400000,
    deadlineDate: '2026-11-20',
    paymentDueDate: '2026-12-01',
    status: 'TUNGGU_CAIR',
    deliverables: ['1x TikTok Dedicated', 'Spark Ads 30 Hari'],
    picName: 'Kak Dinda (KOL Lead)',
    picWhatsapp: '6281211112222',
    isPublicCv: true,
    contentUrl: '[https://www.tiktok.com](https://www.tiktok.com)',
    publicNote: 'Menembus 620K organic views & masuk FYP kategori Beauty'
  },
  {
    id: 'dl-102',
    creatorId: 'cr-1',
    brandName: 'Skintific',
    campaignTitle: '5X Ceramide Barrier Routine',
    sourceType: 'AGENCY',
    agencyName: 'Nusantaratalent Agency',
    amount: 3100000,
    deadlineDate: '2026-11-12',
    paymentDueDate: '2026-12-03',
    status: 'TUNGGU_CAIR',
    deliverables: ['1x TikTok Review', '1x IG Story Link'],
    picName: 'Kak Dinda (KOL Lead)',
    picWhatsapp: '6281211112222',
    isPublicCv: true,
    contentUrl: '[https://www.tiktok.com](https://www.tiktok.com)',
    publicNote: 'Ulasan tekstur & pemakaian pagi-malam 14 hari'
  },
  {
    id: 'dl-103',
    creatorId: 'cr-1',
    brandName: 'Tokopedia',
    campaignTitle: 'Cantik Fest 12.12 Live & Teaser',
    sourceType: 'DIRECT',
    agencyName: '',
    amount: 4500000,
    deadlineDate: '2026-12-10',
    paymentDueDate: '2027-01-10',
    status: 'ON_GOING',
    deliverables: ['1x TikTok Teaser', '1x IG Reels Haul'],
    picName: 'Raka (Brand Campaign)',
    picWhatsapp: '6281399998888',
    isPublicCv: false,
    contentUrl: '',
    publicNote: ''
  },
  {
    id: 'dl-104',
    creatorId: 'cr-1',
    brandName: 'Kopi Kenangan',
    campaignTitle: 'Oat Series Morning Routine',
    sourceType: 'AGENCY',
    agencyName: 'Merah Putih Creative',
    amount: 2200000,
    deadlineDate: '2026-10-28',
    paymentDueDate: '2026-11-28',
    status: 'LUNAS',
    deliverables: ['1x IG Reels Lifestyle'],
    picName: 'Mas Bimo (Account Exec)',
    picWhatsapp: '6285677776666',
    isPublicCv: true,
    contentUrl: '[https://www.instagram.com](https://www.instagram.com)',
    publicNote: 'Kampanye peluncuran menu seri oat'
  },
  {
    id: 'dl-105',
    creatorId: 'cr-1',
    brandName: 'Wardah',
    campaignTitle: 'Colorfit Lip Mousse Series',
    sourceType: 'AGENCY',
    agencyName: 'Nusantaratalent Agency',
    amount: 2800000,
    deadlineDate: '2026-10-14',
    paymentDueDate: '2026-11-14',
    status: 'LUNAS',
    deliverables: ['1x TikTok Swatch', '3x IG Story'],
    picName: 'Kak Dinda (KOL Lead)',
    picWhatsapp: '6281211112222',
    isPublicCv: true,
    contentUrl: '[https://www.tiktok.com](https://www.tiktok.com)',
    publicNote: 'Swatch 6 shades dengan pencahayaan natural'
  }
];

// =========================================================================
// 2. FORMATTERS & HELPERS
// =========================================================================
function formatRupiah(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function formatShortPrice(num) {
  if (num >= 1000000) {
    const jt = num / 1000000;
    return 'Est. Rp ' + (Number.isInteger(jt) ? jt : jt.toFixed(1).replace('.', ',')) + 'jt';
  }
  return 'Est. Rp ' + Math.round(num / 1000) + 'rb';
}

function formatFollowers(num) {
  if (!num) return '-';
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace('.', ',') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace('.0', '').replace('.', ',') + 'K';
  return num.toString();
}

function formatDateIndo(dateStr) {
  if (!dateStr) return '-';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parseInt(parts[2], 10)} ${months[parseInt(parts[1], 10) - 1]} ${parts[0]}`;
}

function getDaysOverdue(dueDateStr) {
  const refDate = new Date('2026-12-04T00:00:00');
  const dueDate = new Date(dueDateStr + 'T00:00:00');
  return Math.floor((refDate - dueDate) / (1000 * 60 * 60 * 24));
}

function copyText(text, onSuccess) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(onSuccess).catch(() => fallbackCopy(text, onSuccess));
  } else {
    fallbackCopy(text, onSuccess);
  }
}

function fallbackCopy(text, onSuccess) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  if (onSuccess) onSuccess();
}

// =========================================================================
// 3. SHARED UI COMPONENTS (LOGO, ICONS, BADGES)
// =========================================================================
function NodusLogo({ dark = false, size = 'md' }) {
  const heightClass = size === 'sm' ? 'h-7' : 'h-8';
  const letterColor = dark ? '#FFFFFF' : '#09090B';
  const accentColor = '#8455F6';

  return (
    <div className="inline-flex items-center select-none">
      <svg
        viewBox="0 0 218 68"
        className={`${heightClass} w-auto`}
        fill="none"
        xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)"
        aria-label="nodus."
      >
        <path
          d="M11 45V26.5C11 21 15 17 20.5 17C26 17 30 21 30 26.5V45"
          stroke={letterColor}
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <line
          x1="11"
          y1="21.5"
          x2="11"
          y2="45"
          stroke={letterColor}
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <circle cx="52.5" cy="33.5" r="14.5" fill={accentColor} />
        <circle
          cx="86.5"
          cy="33.5"
          r="11.5"
          stroke={letterColor}
          strokeWidth="9"
        />
        <line
          x1="98"
          y1="11"
          x2="98"
          y2="45"
          stroke={letterColor}
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <path
          d="M116 21.5V35.5C116 41 120 45 125.5 45C131 45 135 41 135 35.5V21.5"
          stroke={letterColor}
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <line
          x1="135"
          y1="21.5"
          x2="135"
          y2="45"
          stroke={letterColor}
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <path
          d="M170.5 23.5C168.5 20.5 164.5 19.5 160.5 19.5C155.5 19.5 152 22 152 25.5C152 29.5 156 30.8 161.5 32C167.5 33.2 171.5 35 171.5 39.5C171.5 43.8 167 46.5 160.5 46.5C155.5 46.5 151.5 44.8 149.5 42"
          stroke={letterColor}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <circle cx="185" cy="43.5" r="4.8" fill={accentColor} />
        <path
          d="M45 55.5C64 51.5 125 54.5 192 58.5C130 61.5 68 61.5 46 58.2C43.5 57.8 43.2 55.9 45 55.5Z"
          fill={accentColor}
        />
      </svg>
    </div>
  );
}

const Icons = {
  Search: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
    </svg>
  ),
  Bookmark: ({ filled = false, className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
    </svg>
  ),
  Check: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  ArrowUpRight: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17 17 7" /><path d="M7 7h10v10" />
    </svg>
  ),
  ArrowLeft: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 19-7-7 7-7" /><path d="M19 12H5" />
    </svg>
  ),
  Plus: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" /><path d="M12 5v14" />
    </svg>
  ),
  Copy: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  ),
  MessageCircle: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  ),
  Lock: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Clock: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  TrendingUp: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
    </svg>
  ),
  X: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18" /><path d="m6 6 12 12" />
    </svg>
  )
};

function CreatorPhoto({ creator, className = '' }) {
  const [src, setSrc] = useState(creator.photoUrl);
  useEffect(() => {
    setSrc(creator.photoUrl);
  }, [creator.photoUrl]);

  return (
    <img
      src={src}
      alt={creator.fullName}
      onError={() => {
        if (src !== creator.fallbackPhotoUrl) {
          setSrc(creator.fallbackPhotoUrl);
        }
      }}
      className={className}
    />
  );
}

function AvailabilityBadge({ status, availableDate = '' }) {
  if (status === 'OPEN') {
    return (
      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
        Open Slot
      </span>
    );
  }
  if (status === 'LIMITED') {
    return (
      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
        <span className="w-2 h-2 rounded-full bg-amber-500"></span>
        Limited Slot
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
      Fully Booked{availableDate ? ` • ${availableDate}` : ''}
    </span>
  );
}

// =========================================================================
// 4. MAIN APPLICATION COMPONENT
// =========================================================================
export default function App() {
  const [route, setRoute] = useState(() => {
    try {
      return localStorage.getItem('nodus_active_route') || 'PUBLIC_HOME';
    } catch {
      return 'PUBLIC_HOME';
    }
  });
  const [viewingUsername, setViewingUsername] = useState('alyaputri');
  const [loggedInCreatorId, setLoggedInCreatorId] = useState(() => {
    try {
      return localStorage.getItem('nodus_logged_in_id') || null;
    } catch {
      return null;
    }
  });
  const [dashboardTab, setDashboardTab] = useState('DEALS');

  const [creators, setCreators] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return saved?.creators || INITIAL_CREATORS;
    } catch {
      return INITIAL_CREATORS;
    }
  });

  const [deals, setDeals] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return saved?.deals || INITIAL_DEALS;
    } catch {
      return INITIAL_DEALS;
    }
  });

  const [shortlistIds, setShortlistIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SHORTLIST_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [searchPlatform, setSearchPlatform] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChip, setActiveChip] = useState('Semua');
  const [workflowStep, setWorkflowStep] = useState(0);
  const [selectedDealId, setSelectedDealId] = useState('dl-101');
  const [dealFilterStatus, setDealFilterStatus] = useState('ALL');

  const [toastMsg, setToastMsg] = useState(null);
  const [negotiationModal, setNegotiationModal] = useState({ open: false, creatorId: null, packageId: null });
  const [shortlistModalOpen, setShortlistModalOpen] = useState(false);
  const [addDealModalOpen, setAddDealModalOpen] = useState(false);
  const [addPackageModalOpen, setAddPackageModalOpen] = useState(false);

  useEffect(() => {
    async function loadInitialData() {
      try {
        const [dbCreators, dbPublicDeals, activeSession] = await Promise.all([
          fetchPublicCreators(),
          fetchPublicVerifiedDeals(),
          restoreCreatorSession()
        ]);

        if (dbCreators.length > 0) setCreators(dbCreators);

        if (activeSession) {
          setLoggedInCreatorId(activeSession.creator.id);
          setCreators(prev =>
            prev.map(c => (c.id === activeSession.creator.id ? activeSession.creator : c))
          );
          setDeals(activeSession.deals);
          if (activeSession.deals[0]) setSelectedDealId(activeSession.deals[0].id);
          setRoute('DASHBOARD');
        } else if (!localStorage.getItem('nodus_logged_in_id') && dbPublicDeals.length > 0) {
          setDeals(dbPublicDeals);
        }
      } catch (err) {
        console.warn('Menggunakan fallback local data:', err.message);
      }
    }
    loadInitialData();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ creators, deals }));
      localStorage.setItem(SHORTLIST_KEY, JSON.stringify(shortlistIds));
    } catch (e) { }
  }, [creators, deals, shortlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem('nodus_active_route', route);
      if (loggedInCreatorId) {
        localStorage.setItem('nodus_logged_in_id', loggedInCreatorId);
      } else {
        localStorage.removeItem('nodus_logged_in_id');
      }
    } catch (e) { }
  }, [route, loggedInCreatorId]);

  function triggerToast(msg) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  }

  function goTo(nextRoute, options = {}) {
    setRoute(nextRoute);
    if (options.username) setViewingUsername(options.username);
    if (options.tab) setDashboardTab(options.tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleShortlist(creatorId, e) {
    if (e) e.stopPropagation();
    setShortlistIds(prev => {
      const exists = prev.includes(creatorId);
      if (exists) {
        triggerToast('Dihapus dari daftar Shortlist.');
        return prev.filter(id => id !== creatorId);
      } else {
        triggerToast('Disimpan ke Shortlist WhatsApp.');
        return [...prev, creatorId];
      }
    });
  }

  // Supabase Database Action Handlers
  async function savePackageToDb(pkgPayload) {
    try {
      const savedPkg = await createPackageInDb(loggedInCreatorId, pkgPayload);
      setCreators(prev =>
        prev.map(c =>
          c.id === loggedInCreatorId
            ? { ...c, packages: [...(c.packages || []), savedPkg] }
            : c
        )
      );
      triggerToast('Paket tarif baru disimpan ke database!');
    } catch (err) {
      triggerToast('Gagal menambah paket: ' + err.message);
    }
  }

  async function handleDeletePackage(packageId) {
    try {
      await deletePackageInDb(packageId);
      setCreators(prev =>
        prev.map(c =>
          c.id === loggedInCreatorId
            ? { ...c, packages: (c.packages || []).filter(p => p.id !== packageId) }
            : c
        )
      );
      triggerToast('Paket tarif dihapus.');
    } catch (err) {
      triggerToast('Gagal menghapus paket: ' + err.message);
    }
  }

  async function handleUpdateCreatorProfile(patch) {
    try {
      const updatedCreator = await updateCreatorProfileInDb(loggedInCreatorId, patch);
      setCreators(prev =>
        prev.map(c => (c.id === loggedInCreatorId ? updatedCreator : c))
      );
      triggerToast('Profil & status ketersediaan diperbarui!');
    } catch (err) {
      triggerToast('Gagal update profil: ' + err.message);
    }
  }

  async function handleAddManualPortfolio(portfolioPayload) {
    try {
      const savedPort = await createManualPortfolioInDb(loggedInCreatorId, portfolioPayload);
      setCreators(prev =>
        prev.map(c =>
          c.id === loggedInCreatorId
            ? { ...c, manualPortfolios: [savedPort, ...(c.manualPortfolios || [])] }
            : c
        )
      );
      triggerToast('Portofolio manual ditambahkan ke CV!');
    } catch (err) {
      triggerToast('Gagal menambah portofolio: ' + err.message);
    }
  }

  function getCreatorStats(cr) {
    const publicDeals = deals.filter(d => d.creatorId === cr.id && d.isPublicCv);
    const manualCount = cr.manualPortfolios ? cr.manualPortfolios.length : 0;
    const totalVerified = publicDeals.length + manualCount;
    const minPrice = cr.packages?.length
      ? Math.min(...cr.packages.map(p => p.minPrice))
      : 1500000;
    return { publicDeals, totalVerified, minPrice };
  }

  const filteredCreators = useMemo(() => {
    return creators.filter(cr => {
      const stats = getCreatorStats(cr);
      const brandNames = [
        ...stats.publicDeals.map(d => d.brandName.toLowerCase()),
        ...(cr.manualPortfolios || []).map(m => m.brandName.toLowerCase())
      ];
      const q = searchQuery.trim().toLowerCase();
      const matchQuery = !q ||
        cr.fullName.toLowerCase().includes(q) ||
        cr.location.toLowerCase().includes(q) ||
        cr.niches.some(n => n.toLowerCase().includes(q)) ||
        brandNames.some(b => b.includes(q));

      const matchPlatform = searchPlatform === 'Semua' || cr.platforms.includes(searchPlatform);

      let matchChip = true;
      if (activeChip === 'Open Slot') matchChip = cr.availabilityStatus === 'OPEN';
      else if (['TikTok', 'Instagram', 'YouTube', 'UGC'].includes(activeChip)) matchChip = cr.platforms.includes(activeChip);
      else if (['Beauty', 'Tech', 'F&B', 'Finance'].includes(activeChip)) matchChip = cr.niches.includes(activeChip);

      return matchQuery && matchPlatform && matchChip;
    });
  }, [creators, deals, searchPlatform, searchQuery, activeChip]);

  function buildShortlistText() {
    const selected = shortlistIds.map(id => creators.find(c => c.id === id)).filter(Boolean);
    const lines = [
      'Halo Tim, berikut rekomendasi *Shortlist Talent Terverifikasi* dari nodus.id:',
      ''
    ];
    selected.forEach((cr, idx) => {
      const stats = getCreatorStats(cr);
      const slotLabel = cr.availabilityStatus === 'OPEN' ? 'Open Slot' : cr.availabilityStatus === 'LIMITED' ? 'Limited Slot' : 'Booked';
      lines.push(`${idx + 1}. *${cr.fullName}* (@${cr.username}) — ${cr.location}`);
      lines.push(`   • Niche: ${cr.niches.join(', ')} | ${cr.primaryPlatform} ${cr.primaryFollowers}`);
      lines.push(`   • Status: ${slotLabel} | ${stats.totalVerified} Verified Deals | ${formatShortPrice(stats.minPrice)}`);
      lines.push(`   • CV Publik: [https://nodus.id/c/$](https://nodus.id/c/$){cr.username}`);
      lines.push('');
    });
    lines.push('Silakan kabari kandidat mana yang ingin diajukan brief.');
    return lines.join('\n');
  }

  // =========================================================================
  // ZONE 1A: PUBLIC LANDING & CATALOG
  // =========================================================================
  function renderPublicHome() {
    const filterChips = ['Semua', 'Open Slot', 'TikTok', 'Instagram', 'YouTube', 'UGC', 'Beauty', 'Tech', 'F&B', 'Finance'];

    const workflowSteps = [
      {
        num: '1',
        label: 'Cari Talent',
        title: 'Kurasi Talent Berdasarkan Rekam Jejak Nyata.',
        desc: 'Brand dan KOL Agency dapat memfilter kreator berdasarkan niche, platform, ketersediaan slot, dan riwayat brand tanpa perlu mendaftar akun terlebih dahulu.',
        pills: ['Tanpa Login Brand', 'Filter Riwayat Brand', '0% Komisi'],
        previewTitle: 'Katalog Talent Terverifikasi',
        previewRows: [
          { name: 'Alya Putri', tag: 'Beauty • 165K', price: 'Est. Rp 1,5jt', active: true },
          { name: 'Dimas Pratama', tag: 'Tech • 89K YT', price: 'Est. Rp 2,5jt', active: false },
          { name: 'Nadia Kusuma', tag: 'Finance • 112K', price: 'Est. Rp 2,5jt', active: false }
        ]
      },
      {
        num: '2',
        label: 'Cek Slot',
        title: 'Pastikan Jadwal Produksi Kreator Sebelum Mengirim Brief.',
        desc: 'Indikator status Open Slot membantu tim campaign menghindari waktu terbuang menghubungi kreator yang jadwal syutingnya sedang penuh.',
        pills: ['Status Real-Time', 'Estimasi Hari Kerja', 'Hemat Waktu Scouting'],
        previewTitle: 'Ketersediaan Jadwal Minggu Ini',
        previewRows: [
          { name: 'Alya Putri', tag: 'Open Slot', price: 'Siap Minggu Ini', active: true },
          { name: 'Clarissa Wijaya', tag: 'Open Slot', price: 'UGC 4 Hari Kerja', active: true },
          { name: 'Dimas Pratama', tag: 'Limited Slot', price: 'Sisa 1 Slot', active: false }
        ]
      },
      {
        num: '3',
        label: 'Negosiasi WA',
        title: 'Diskusi Tarif Dasar & Kebutuhan Ads Langsung di WhatsApp.',
        desc: 'Gunakan Approximate Rate Card sebagai acuan awal, pilih kebutuhan Spark Ads atau Exclusivity, lalu kirim brief terstruktur langsung ke WhatsApp kreator.',
        pills: ['Approximate Rate Card', 'Opsi Spark Ads', 'Direct WhatsApp'],
        previewTitle: 'Ringkasan Penawaran Otomatis',
        previewRows: [
          { name: 'Paket TikTok Dedicated', tag: 'Estimasi Dasar', price: 'Rp 1,5jt – 2,4jt', active: true },
          { name: 'Hak Pakai Spark Ads', tag: 'Add-on Negosiasi', price: '30 Hari', active: false },
          { name: 'Potongan Platform', tag: 'Transaksi Langsung', price: 'Rp 0 (0%)', active: false }
        ]
      },
      {
        num: '4',
        label: 'Deal Terverifikasi',
        title: 'Brankas Privat Kreator yang Terpisah dari CV Publik.',
        desc: 'Kreator mengelola invoice TOP dan analitik agency secara rahasia, lalu memilih sendiri kampanye yang layak tampil di CV publik dengan bukti tautan konten.',
        pills: ['Nominal Privat NDA-Safe', 'Opt-in CV Publik', 'Reminder Invoice TOP'],
        previewTitle: 'Kontrol Privasi Portofolio',
        previewRows: [
          { name: 'Somethinc Campaign', tag: 'Verified Deal', price: 'Tayang di CV', active: true },
          { name: 'Skintific Routine', tag: 'Verified Deal', price: 'Tayang di CV', active: true },
          { name: 'Tokopedia 12.12', tag: 'On Going (NDA)', price: 'Privat / Tersembunyi', active: false }
        ]
      }
    ];

    const activeStepData = workflowSteps[workflowStep];

    return (
      <div className="min-h-screen flex flex-col bg-[#F8F9FB]">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-8">
              <button onClick={() => goTo('PUBLIC_HOME')} className="focus:outline-none">
                <NodusLogo />
              </button>
              <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
                <button onClick={() => goTo('PUBLIC_HOME')} className="text-[#18181B] font-semibold">
                  Katalog Talent
                </button>
                <a href="#cara-kerja" className="hover:text-[#18181B] transition">
                  Cara Kerja
                </a>
              </nav>
            </div>

            <div className="flex items-center gap-3">
              {loggedInCreatorId ? (
                <button
                  onClick={() => goTo('DASHBOARD', { tab: 'DEALS' })}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-[#6836F5] text-white hover:bg-[#5B21B6] transition shadow-sm"
                >
                  <span>Dashboard Saya</span>
                  <Icons.ArrowUpRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={() => goTo('AUTH_LOGIN')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-[#18181B] text-white hover:bg-[#27272A] transition shadow-sm"
                >
                  <span>Masuk Kreator</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <section className="pt-10 pb-8 sm:pt-14 sm:pb-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#18181B] tracking-tight leading-[1.15]">
              Temukan kreator terverifikasi, kelola endorsement tanpa ribet.
            </h1>
            <p className="mt-4 text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Direktori talent terbuka tanpa login untuk Brand & KOL Agency, terhubung langsung dengan workspace pengelolaan deal dan invoice bagi Kreator.
            </p>
          </div>

          <div className="mt-8 max-w-4xl mx-auto">
            <div className="bg-white rounded-3xl sm:rounded-full p-2 border border-slate-200/90 shadow-md flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex items-center px-4 py-2 sm:py-0 sm:border-r border-slate-200">
                <select
                  value={searchPlatform}
                  onChange={e => setSearchPlatform(e.target.value)}
                  className="w-full sm:w-36 text-sm font-semibold text-[#18181B] bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="Semua">Semua Platform</option>
                  <option value="TikTok">TikTok</option>
                  <option value="Instagram">Instagram</option>
                  <option value="YouTube">YouTube</option>
                  <option value="UGC">UGC</option>
                </select>
              </div>

              <div className="flex-1 flex items-center px-4 py-2 sm:py-0">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Cari niche (beauty, tech), kota, atau brand (Somethinc, Bibit)..."
                  className="w-full text-sm sm:text-base text-[#18181B] placeholder-slate-400 bg-transparent focus:outline-none"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-700 p-1">
                    <Icons.X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <a
                href="#katalog"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl sm:rounded-full bg-[#6836F5] hover:bg-[#5B21B6] text-white text-sm font-bold transition shadow-sm flex-shrink-0"
              >
                <Icons.Search className="w-4 h-4" />
                <span>Cari Talent</span>
              </a>
            </div>

            <div className="mt-5 flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {filterChips.map(chip => {
                const active = activeChip === chip;
                return (
                  <button
                    key={chip}
                    onClick={() => setActiveChip(chip)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap border transition ${active
                      ? 'bg-[#18181B] text-white border-[#18181B] shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    {chip === 'Open Slot' ? '● Open Slot' : chip}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4-Column Editorial Creator Catalog Grid */}
        <section id="katalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#18181B]">
              Talent Terverifikasi <span className="text-slate-400 font-semibold text-base ml-1">({filteredCreators.length})</span>
            </h2>
            {shortlistIds.length > 0 && (
              <span className="text-sm font-semibold text-[#6836F5]">
                {shortlistIds.length} tersimpan di Shortlist
              </span>
            )}
          </div>

          {filteredCreators.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
              <p className="text-base font-semibold text-[#18181B]">Tidak ada kreator yang sesuai dengan filter saat ini.</p>
              <button
                onClick={() => { setSearchPlatform('Semua'); setSearchQuery(''); setActiveChip('Semua'); }}
                className="mt-4 px-5 py-2.5 rounded-full bg-[#6836F5] text-white text-sm font-semibold hover:bg-[#5B21B6] transition"
              >
                Reset Pencarian
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredCreators.map(cr => {
                const stats = getCreatorStats(cr);
                const isSaved = shortlistIds.includes(cr.id);
                return (
                  <div
                    key={cr.id}
                    onClick={() => goTo('PUBLIC_CV', { username: cr.username })}
                    className="group relative aspect-[4/5] rounded-3xl overflow-hidden bg-[#18181B] shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer"
                  >
                    <CreatorPhoto className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500" creator={cr} />
                    <div className="absolute inset-0 card-scrim"></div>

                    <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#18181B]/75 backdrop-blur-md text-white text-xs font-semibold">
                      <span>{cr.primaryPlatform}</span>
                      <span className="text-white/60">•</span>
                      <span>{cr.primaryFollowers}</span>
                    </div>

                    <button
                      onClick={e => toggleShortlist(cr.id, e)}
                      title={isSaved ? 'Hapus dari Shortlist' : 'Simpan ke Shortlist Agency'}
                      className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition ${isSaved
                        ? 'bg-[#6836F5] text-white shadow-md'
                        : 'bg-[#18181B]/65 text-white hover:bg-[#18181B]'
                        }`}
                    >
                      <Icons.Bookmark className="w-4 h-4" filled={isSaved} />
                    </button>

                    <div className="absolute bottom-4 inset-x-4 flex items-end justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className={`w-2 h-2 rounded-full ${cr.availabilityStatus === 'OPEN' ? 'bg-emerald-400' : cr.availabilityStatus === 'LIMITED' ? 'bg-amber-400' : 'bg-rose-400'
                            }`}></span>
                          <span className="text-xs text-white/85 font-medium">
                            {cr.availabilityStatus === 'OPEN' ? 'Open Slot' : cr.availabilityStatus === 'LIMITED' ? 'Limited Slot' : 'Booked'}
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-lg leading-snug truncate">
                          {cr.fullName}
                        </h3>
                        <p className="text-xs text-white/75 truncate mt-0.5">
                          {cr.niches.join(', ')} • {cr.location}
                        </p>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className="font-display font-bold text-sm sm:text-base text-white">
                          {formatShortPrice(stats.minPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Interactive Workflow Stepper Section */}
        <section id="cara-kerja" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full">
          <div className="flex justify-center mb-6">
            <div className="inline-flex items-center gap-1.5 p-1.5 rounded-full bg-[#18181B] overflow-x-auto max-w-full no-scrollbar">
              {workflowSteps.map((step, idx) => {
                const isActive = workflowStep === idx;
                return (
                  <button
                    key={step.num}
                    onClick={() => setWorkflowStep(idx)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${isActive
                      ? 'bg-white text-[#18181B] shadow-sm'
                      : 'text-slate-300 hover:text-white'
                      }`}
                  >
                    <span className={`w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold ${isActive ? 'bg-[#6836F5] text-white' : 'bg-[#27272A] text-slate-300'
                      }`}>
                      {step.num}
                    </span>
                    <span>{step.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl bg-[#DDD6FE] p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#18181B] tracking-tight leading-tight">
                {activeStepData.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {activeStepData.desc}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {activeStepData.pills.map(pill => (
                  <span
                    key={pill}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 text-[#18181B] text-xs sm:text-sm font-semibold"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#F472B6]"></span>
                    {pill}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-white rounded-3xl p-6 shadow-lg border border-white/60">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-display font-bold text-base text-[#18181B]">
                    {activeStepData.previewTitle}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#EDE9FE] text-[#5B21B6] text-xs font-semibold">
                    nodus.id
                  </span>
                </div>
                <div className="space-y-2.5">
                  {activeStepData.previewRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8F9FB] border border-slate-100"
                    >
                      <div>
                        <div className="font-semibold text-sm text-[#18181B]">{row.name}</div>
                        <div className="text-xs text-slate-500">{row.tag}</div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${row.active
                        ? 'bg-[#EDE9FE] text-[#6836F5]'
                        : 'bg-slate-200/70 text-slate-700'
                        }`}>
                        {row.price}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Consolidation Banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full">
          <div className="rounded-3xl bg-[#F5F3FF] border border-[#E4DFFF] p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#18181B] tracking-tight leading-tight">
                Ganti 5 aplikasi manual dengan 1 workspace.
              </h2>
              <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                Catat deal endorsement, pantau jatuh tempo invoice TOP, simpan kontak PIC agency, dan perbarui CV publik tanpa berpindah-pindah spreadsheet dan aplikasi catatan.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => goTo('AUTH_LOGIN')}
                  className="px-6 py-3.5 rounded-2xl bg-[#18181B] hover:bg-[#27272A] text-white text-sm font-bold transition shadow-sm"
                >
                  Mulai Gratis sebagai Kreator
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  { name: 'Spreadsheet Deal', status: 'Digantikan Deal Tracker', color: 'bg-emerald-50 text-emerald-700' },
                  { name: 'PDF Rate Card', status: 'Digantikan Approx. Rate', color: 'bg-[#EDE9FE] text-[#6836F5]' },
                  { name: 'Catatan Invoice', status: 'Digantikan TOP Monitor', color: 'bg-amber-50 text-amber-800' },
                  { name: 'Chat PIC Terpisah', status: 'Digantikan 1-Tap WA', color: 'bg-pink-50 text-pink-700' },
                  { name: 'Link-in-Bio Statis', status: 'Digantikan Verified CV', color: 'bg-sky-50 text-sky-700' },
                  { name: 'Rekap Agency Manual', status: 'Digantikan Analytics', color: 'bg-slate-100 text-slate-800' }
                ].map(tool => (
                  <div key={tool.name} className="p-4 rounded-2xl border border-slate-100 bg-[#F8F9FB] flex flex-col justify-between gap-3">
                    <span className="font-display font-bold text-sm text-[#18181B]">{tool.name}</span>
                    <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold ${tool.color}`}>
                      {tool.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Audience Role Cards */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 w-full">
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#18181B] text-center mb-10">
            Dirancang untuk Ekosistem Kolaborasi Nyata
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="rounded-3xl bg-[#FFF5F8] border border-[#FCE7F0] p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="bg-white rounded-2xl p-4 shadow-sm mb-6 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#18181B]">Somethinc</span>
                    <span className="font-bold text-[#6836F5]">Rp 3,4jt</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#18181B]">Wardah</span>
                    <span className="font-bold text-emerald-600">Lunas</span>
                  </div>
                </div>
                <h3 className="font-display text-xl font-extrabold text-[#18181B]">Kreator Nano & Micro</h3>
                <p className="text-sm text-slate-800 mt-2 leading-relaxed">
                  Rapikan jadwal tayang dan tagihan TOP agar tidak ada pembayaran yang terlewat.
                </p>
              </div>
              <button
                onClick={() => goTo('AUTH_LOGIN')}
                className="w-full py-2.5 rounded-full border border-[#18181B] text-sm font-bold text-[#18181B] hover:bg-[#18181B] hover:text-white transition"
              >
                Coba Workspace
              </button>
            </div>

            <div className="rounded-3xl bg-[#F5F3FF] border border-[#E4DFFF] p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="bg-white rounded-2xl p-4 shadow-sm mb-6 space-y-2">
                  <div className="px-3 py-1.5 rounded-xl bg-[#18181B] text-white text-xs font-semibold flex justify-between">
                    <span>Shortlist Beauty</span>
                    <span>3 Talent</span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium">
                    Salin Format WA 1-Klik
                  </div>
                </div>
                <h3 className="font-display text-xl font-extrabold text-[#18181B]">KOL Agency</h3>
                <p className="text-sm text-slate-800 mt-2 leading-relaxed">
                  Susun rekomendasi talent terverifikasi untuk klien dalam hitungan detik tanpa login.
                </p>
              </div>
              <a
                href="#katalog"
                className="w-full py-2.5 rounded-full border border-[#18181B] text-sm font-bold text-[#18181B] hover:bg-[#18181B] hover:text-white transition text-center"
              >
                Cari Talent
              </a>
            </div>

            <div className="rounded-3xl bg-[#F8FAFC] border border-[#E2E8F0] p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="bg-white rounded-2xl p-4 shadow-sm mb-6 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#18181B]">Alya Putri</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">Open Slot</span>
                  </div>
                  <div className="text-xs text-slate-500">4 Verified Brand Deals</div>
                </div>
                <h3 className="font-display text-xl font-extrabold text-[#18181B]">Brand Manager</h3>
                <p className="text-sm text-slate-800 mt-2 leading-relaxed">
                  Validasi riwayat kampanye dan estimasi tarif kreator sebelum memulai diskusi brief.
                </p>
              </div>
              <button
                onClick={() => goTo('PUBLIC_CV', { username: 'alyaputri' })}
                className="w-full py-2.5 rounded-full border border-[#18181B] text-sm font-bold text-[#18181B] hover:bg-[#18181B] hover:text-white transition"
              >
                Lihat Contoh CV
              </button>
            </div>

            <div className="rounded-3xl bg-[#FFFBEB] border border-[#FEF3C7] p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="bg-[#18181B] rounded-2xl p-4 shadow-sm mb-6 text-white">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-300">Paket UGC</span>
                    <span className="text-emerald-400 font-bold">0% Fee</span>
                  </div>
                  <div className="font-display font-bold text-sm">Est. Rp 1,1jt – 1,6jt</div>
                </div>
                <h3 className="font-display text-xl font-extrabold text-[#18181B]">UGC Creator</h3>
                <p className="text-sm text-slate-800 mt-2 leading-relaxed">
                  Tampilkan portofolio video iklan dan tautan bukti konten tanpa potongan komisi.
                </p>
              </div>
              <button
                onClick={() => goTo('AUTH_LOGIN')}
                className="w-full py-2.5 rounded-full border border-[#18181B] text-sm font-bold text-[#18181B] hover:bg-[#18181B] hover:text-white transition"
              >
                Buat CV Publik
              </button>
            </div>
          </div>
        </section>

        {shortlistIds.length > 0 && (
          <div className="fixed bottom-5 inset-x-0 z-40 px-4 pointer-events-none">
            <div className="max-w-4xl mx-auto bg-[#18181B] text-white rounded-full px-5 py-3 shadow-2xl border border-slate-700 pointer-events-auto flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                <span className="px-3 py-1 rounded-full bg-[#6836F5] text-white text-xs font-bold flex-shrink-0">
                  Shortlist ({shortlistIds.length})
                </span>
                {shortlistIds.map(id => {
                  const item = creators.find(c => c.id === id);
                  if (!item) return null;
                  return (
                    <span key={id} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#27272A] text-xs font-medium whitespace-nowrap">
                      {item.fullName}
                      <button onClick={e => toggleShortlist(id, e)} className="text-slate-400 hover:text-white">×</button>
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => setShortlistIds([])}
                  className="px-3 py-1.5 rounded-full text-xs font-medium text-slate-300 hover:text-white"
                >
                  Hapus
                </button>
                <button
                  onClick={() => {
                    copyText(buildShortlistText(), () => {
                      setShortlistModalOpen(true);
                      triggerToast('Daftar Shortlist disalin untuk WhatsApp.');
                    });
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#6836F5] hover:bg-[#5B21B6] text-white text-xs font-bold transition"
                >
                  <Icons.Copy className="w-3.5 h-3.5" />
                  <span>Salin Shortlist WA</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // ZONE 1B: PURE PUBLIC CREATOR CV
  // =========================================================================
  function renderPublicCreatorCV() {
    const cr = creators.find(c => c.username === viewingUsername) || creators[0];
    const stats = getCreatorStats(cr);

    const portfolioItems = [
      ...stats.publicDeals.map(d => ({
        id: d.id,
        brandName: d.brandName,
        verified: true,
        dateLabel: formatDateIndo(d.deadlineDate),
        deliverables: d.deliverables || [],
        note: d.publicNote || '',
        contentUrl: d.contentUrl || ''
      })),
      ...(cr.manualPortfolios || []).map(m => ({
        id: m.id,
        brandName: m.brandName,
        verified: false,
        dateLabel: m.campaignDate,
        deliverables: m.deliverables || [],
        note: m.publicNote || '',
        contentUrl: m.contentUrl || ''
      }))
    ];

    return (
      <div className="min-h-screen bg-[#F8F9FB] flex flex-col">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <button
              onClick={() => goTo('PUBLIC_HOME')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#6836F5] transition"
            >
              <Icons.ArrowLeft className="w-4 h-4" />
              <span>Katalog Talent</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                onClick={() => copyText(`[https://nodus.id/c/$](https://nodus.id/c/$){cr.username}`, () => triggerToast(`Tautan nodus.id/c/${cr.username} disalin.`))}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-[#18181B] transition"
              >
                <Icons.Copy className="w-3.5 h-3.5" />
                <span>Bagikan CV</span>
              </button>
              <button onClick={() => goTo('PUBLIC_HOME')}>
                <NodusLogo size="sm" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
          <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="w-24 h-24 rounded-3xl overflow-hidden bg-slate-100 flex-shrink-0 shadow-sm">
                  <CreatorPhoto className="w-full h-full object-cover" creator={cr} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">{cr.fullName}</h1>
                    <AvailabilityBadge availableDate={cr.availableDate} status={cr.availabilityStatus} />
                  </div>
                  <p className="text-sm text-slate-500 mt-1">@{cr.username} • {cr.location}</p>
                  <p className="text-sm sm:text-base font-medium text-slate-800 mt-2">{cr.tagline}</p>
                </div>
              </div>

              <button
                onClick={() => setNegotiationModal({ open: true, creatorId: cr.id, packageId: null })}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#6836F5] hover:bg-[#5B21B6] text-white text-sm font-bold shadow-sm transition flex-shrink-0"
              >
                <Icons.MessageCircle className="w-4 h-4" />
                <span>Tanya Slot & Negosiasi via WA</span>
              </button>
            </div>

            <p className="mt-6 pt-6 border-t border-slate-100 text-sm sm:text-base text-slate-600 leading-relaxed">
              {cr.bio}
            </p>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-[#F8F9FB]">
                <span className="text-xs font-medium text-slate-500">TikTok</span>
                <div className="font-display text-xl font-extrabold text-[#18181B] mt-0.5">{formatFollowers(cr.tiktokFollowers)}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8F9FB]">
                <span className="text-xs font-medium text-slate-500">Instagram</span>
                <div className="font-display text-xl font-extrabold text-[#18181B] mt-0.5">{formatFollowers(cr.igFollowers)}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8F9FB]">
                <span className="text-xs font-medium text-slate-500">YouTube</span>
                <div className="font-display text-xl font-extrabold text-[#18181B] mt-0.5">{formatFollowers(cr.youtubeSubs)}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#EDE9FE]">
                <span className="text-xs font-semibold text-[#5B21B6]">Verified Deals</span>
                <div className="font-display text-xl font-extrabold text-[#6836F5] mt-0.5">{stats.totalVerified} Kampanye</div>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
            <div className="mb-4">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#18181B]">
                Approximate Rate Card (Estimasi Tarif Dasar)
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Tarif di bawah merupakan estimasi dasar. Harga final menyesuaikan brief, hak pakai iklan (Spark Ads / Whitelisting), dan eksklusivitas.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              {cr.packages.map(pkg => (
                <div key={pkg.id} className="rounded-2xl border border-slate-200 p-5 flex flex-col justify-between bg-[#F8F9FB]/60 hover:border-[#6836F5] transition">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#EDE9FE] text-[#5B21B6]">
                        {pkg.platform}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        Est. {pkg.deliveryDays} hari kerja
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base sm:text-lg text-[#18181B]">{pkg.title}</h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{pkg.description}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-200/70">
                    <div className="text-xs font-medium text-slate-500">Estimasi Tarif</div>
                    <div className="font-display text-lg font-extrabold text-[#18181B] mt-0.5">
                      {formatRupiah(pkg.minPrice)} – {formatRupiah(pkg.maxPrice)}
                    </div>
                    <button
                      onClick={() => setNegotiationModal({ open: true, creatorId: cr.id, packageId: pkg.id })}
                      className="mt-3.5 w-full py-2.5 px-4 rounded-xl bg-[#18181B] hover:bg-[#6836F5] text-white text-sm font-semibold transition"
                    >
                      Tanya Slot & Negosiasi via WA
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#18181B]">
                Riwayat Kerja Sama Brand
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Portofolio terkurasi yang disetujui kreator (nilai kontrak dirahasiakan sesuai NDA).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {portfolioItems.map(item => (
                <div key={item.id} className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display font-bold text-base text-[#18181B]">{item.brandName}</h3>
                        <span className="text-xs text-slate-500">{item.dateLabel}</span>
                      </div>
                      {item.verified && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Icons.Check className="w-3.5 h-3.5" />
                          Verified Deal
                        </span>
                      )}
                    </div>

                    {item.deliverables.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {item.deliverables.map(del => (
                          <span key={del} className="px-2.5 py-1 rounded-lg text-xs bg-slate-100 text-slate-700 font-medium">
                            {del}
                          </span>
                        ))}
                      </div>
                    )}

                    {item.note && (
                      <p className="mt-3 text-xs sm:text-sm text-slate-600 bg-[#F8F9FB] px-3.5 py-2.5 rounded-xl">
                        “{item.note}”
                      </p>
                    )}
                  </div>

                  {item.contentUrl && (
                    <div className="pt-2 border-t border-slate-100 flex justify-end">
                      <a
                        href={item.contentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#6836F5] hover:text-[#5B21B6]"
                      >
                        <span>Lihat Konten</span>
                        <Icons.ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  // =========================================================================
  // ZONE 2: CREATOR AUTH
  // =========================================================================
  async function handleCreatorLogin(email, password) {
    try {
      const { creator, deals: privateDeals } = await signInCreator(email, password);
      setLoggedInCreatorId(creator.id);
      setCreators(prev => prev.map(c => (c.id === creator.id ? creator : c)));
      setDeals(privateDeals);
      if (privateDeals[0]) setSelectedDealId(privateDeals[0].id);
      triggerToast(`Masuk sebagai ${creator.fullName} (@${creator.username})`);
      goTo('DASHBOARD', { tab: 'DEALS' });
    } catch (err) {
      // Fallback jika user demo belum terdaftar di Supabase Auth
      if (email === 'alya@nodus.id') {
        const fallbackCreator = creators.find(c => c.username === 'alyaputri') || creators[0];
        setLoggedInCreatorId(fallbackCreator.id);
        triggerToast(`Mode Demo Lokal: Masuk sebagai ${fallbackCreator.fullName}`);
        goTo('DASHBOARD', { tab: 'DEALS' });
      } else {
        triggerToast('Gagal login: ' + err.message);
      }
    }
  }

  function renderAuthLogin() {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex flex-col justify-between">
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button onClick={() => goTo('PUBLIC_HOME')}>
            <NodusLogo />
          </button>
          <button onClick={() => goTo('PUBLIC_HOME')} className="text-sm font-semibold text-slate-600 hover:text-[#18181B]">
            ← Kembali ke Beranda
          </button>
        </div>

        <div className="max-w-md w-full mx-auto px-4 py-8">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <h1 className="font-display text-2xl font-extrabold text-[#18181B]">Masuk Workspace Kreator</h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Kelola deal endorsement, pantau jatuh tempo invoice TOP, dan atur CV publik Anda.
            </p>

            <div className="mt-6">
              <button
                onClick={() => handleCreatorLogin('alya@nodus.id', 'nodus123456')}
                className="w-full p-4 rounded-2xl border-2 border-[#6836F5] bg-[#EDE9FE]/50 hover:bg-[#EDE9FE] text-left flex items-center justify-between transition group"
              >
                <div className="flex items-center gap-3.5">
                  <CreatorPhoto className="w-12 h-12 rounded-2xl object-cover" creator={creators[0]} />
                  <div>
                    <div className="font-display font-bold text-base text-[#18181B]">Alya Putri</div>
                    <div className="text-xs text-slate-600">@alyaputri • Demo Instan 1-Klik</div>
                  </div>
                </div>
                <span className="text-sm font-bold text-[#6836F5] group-hover:translate-x-0.5 transition">
                  Masuk →
                </span>
              </button>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                const fd = new FormData(e.target);
                handleCreatorLogin(fd.get('email'), fd.get('password'));
              }}
              className="mt-6 pt-6 border-t border-slate-100 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Kreator</label>
                <input name="email" type="email" defaultValue="alya@nodus.id" required className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#6836F5]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kata Sandi</label>
                <input name="password" type="password" defaultValue="nodus123456" required className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#6836F5]" />
              </div>
              <button type="submit" className="w-full py-3.5 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white text-sm font-bold transition">
                Masuk ke Dashboard
              </button>
            </form>
          </div>

          <div className="mt-5 p-4 rounded-2xl bg-[#EDE9FE] text-center">
            <button
              onClick={() => goTo('PUBLIC_HOME')}
              className="text-sm font-bold text-[#5B21B6] hover:text-[#6836F5] transition"
            >
              Dari Brand / Agency? Langsung jelajahi katalog tanpa login →
            </button>
          </div>
        </div>

        <div className="py-4 text-center text-xs text-slate-400">
          nodus.id • Sistem Operasi Konten Kreator
        </div>
      </div>
    );
  }

  // =========================================================================
  // ZONE 3: PRIVATE CREATOR DASHBOARD
  // =========================================================================
  function renderCreatorDashboard() {
    const cr = creators.find(c => c.id === loggedInCreatorId) || creators[0];
    const myDeals = deals.filter(d => d.creatorId === cr.id);

    const pendingDeals = myDeals.filter(d => d.status === 'TUNGGU_CAIR');
    const paidDeals = myDeals.filter(d => d.status === 'LUNAS');
    const totalPendingAmount = pendingDeals.reduce((sum, d) => sum + d.amount, 0);
    const totalPaidAmount = paidDeals.reduce((sum, d) => sum + d.amount, 0);

    const filteredMyDeals = dealFilterStatus === 'ALL'
      ? myDeals
      : myDeals.filter(d => d.status === dealFilterStatus);

    const activeDeal = myDeals.find(d => d.id === selectedDealId) || filteredMyDeals[0] || myDeals[0];

    const agencySummary = {};
    myDeals.filter(d => d.sourceType === 'AGENCY' && d.agencyName).forEach(d => {
      if (!agencySummary[d.agencyName]) {
        agencySummary[d.agencyName] = { name: d.agencyName, count: 0, total: 0, picName: d.picName, picWhatsapp: d.picWhatsapp };
      }
      agencySummary[d.agencyName].count += 1;
      agencySummary[d.agencyName].total += d.amount;
    });
    const topAgencies = Object.values(agencySummary).sort((a, b) => b.total - a.total);

    function buildPaymentReminder(deal) {
      const overdue = getDaysOverdue(deal.paymentDueDate);
      return [
        `Halo ${deal.picName}, semoga sehat selalu.`,
        ``,
        `Saya *${cr.fullName}*, izin follow-up terkait pencairan invoice kerja sama *${deal.brandName}* (${deal.campaignTitle}):`,
        `• Deliverables: ${(deal.deliverables || []).join(', ')}`,
        `• Tanggal Tayang: ${formatDateIndo(deal.deadlineDate)}`,
        `• Jatuh Tempo TOP: ${formatDateIndo(deal.paymentDueDate)}${overdue > 0 ? ` (lewat ${overdue} hari)` : ''}`,
        `• Nominal Tagihan: *${formatRupiah(deal.amount)}*`,
        ``,
        `Mohon info estimasi tanggal transfernya ya Kak. Terima kasih!`
      ].join('\n');
    }

    async function advanceDealStatus(dealId) {
      const order = ['PITCHING', 'ON_GOING', 'TUNGGU_CAIR', 'LUNAS'];
      const target = deals.find(d => d.id === dealId);
      if (!target) return;
      const nextStatus = order[(order.indexOf(target.status) + 1) % order.length];

      try {
        const updated = await updateDealInDb(dealId, { status: nextStatus });
        setDeals(prev => prev.map(d => (d.id === dealId ? updated : d)));
        triggerToast(`Status deal diperbarui ke ${nextStatus}`);
      } catch (err) {
        triggerToast('Gagal update status: ' + err.message);
      }
    }

    async function togglePublicCvOptIn(dealId) {
      const target = deals.find(d => d.id === dealId);
      if (!target) return;
      const nextVal = !target.isPublicCv;

      try {
        const updated = await updateDealInDb(dealId, { isPublicCv: nextVal });
        setDeals(prev => prev.map(d => (d.id === dealId ? updated : d)));
        triggerToast(nextVal ? 'Ditampilkan di CV Publik (nominal tetap tersembunyi)' : 'Disembunyikan dari CV Publik');
      } catch (err) {
        triggerToast('Gagal update CV: ' + err.message);
      }
    }

    return (
      <div className="min-h-screen bg-[#F8F9FB] text-[#18181B] pb-12">
        <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button onClick={() => goTo('PUBLIC_HOME')}>
              <NodusLogo />
            </button>

            <div className="order-3 lg:order-2 w-full lg:w-auto flex justify-center">
              <nav className="inline-flex items-center gap-1 p-1.5 rounded-full bg-[#18181B] shadow-sm overflow-x-auto max-w-full no-scrollbar">
                {[
                  { id: 'DEALS', label: 'Deal Tracker' },
                  { id: 'CV_EDITOR', label: 'CV & Rate Card' },
                  { id: 'ANALYTICS', label: 'Agency Analytics' }
                ].map(tab => {
                  const active = dashboardTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setDashboardTab(tab.id)}
                      className={`px-5 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${active
                        ? 'bg-[#6836F5] text-white shadow-sm'
                        : 'text-slate-300 hover:text-white'
                        }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="order-2 lg:order-3 flex items-center gap-2.5 sm:gap-3">
              <button
                onClick={() => goTo('PUBLIC_CV', { username: cr.username })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200 hover:border-[#6836F5] text-xs sm:text-sm font-semibold text-[#18181B] transition"
              >
                <span>Lihat Live CV</span>
                <Icons.ArrowUpRight className="w-3.5 h-3.5 text-[#6836F5]" />
              </button>

              <button
                onClick={() => setAddDealModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6836F5] hover:bg-[#5B21B6] text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <Icons.Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Catat Deal Baru</span>
                <span className="sm:hidden">Deal</span>
              </button>

              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                  localStorage.removeItem('nodus_logged_in_id');
                  localStorage.setItem('nodus_active_route', 'PUBLIC_HOME');
                  setLoggedInCreatorId(null);
                  try {
                    const publicDeals = await fetchPublicVerifiedDeals();
                    setDeals(publicDeals);
                  } catch { }
                  triggerToast('Berhasil keluar dari workspace.');
                  goTo('PUBLIC_HOME');
                }}
                title="Keluar Workspace"
                className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-sm hover:ring-2 hover:ring-[#6836F5] transition"
              >
                <CreatorPhoto className="w-full h-full object-cover" creator={cr} />
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {dashboardTab === 'DEALS' && (
            <>
              <div className="pt-2">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">Deal Tracker</h1>
                <p className="text-sm text-slate-500">Kelola jadwal tayang, invoice TOP, dan visibilitas CV dalam satu tampilan.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">Menunggu Cair (TOP)</span>
                    <span className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
                      <Icons.Clock className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="font-display text-2xl font-extrabold text-[#18181B]">
                      {formatRupiah(totalPendingAmount)}
                    </div>
                    <p className="text-xs text-rose-600 font-semibold mt-1">
                      {pendingDeals.length} invoice perlu follow-up
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">Deal Bulan Ini</span>
                    <span className="text-xs font-bold text-[#6836F5] bg-[#EDE9FE] px-2.5 py-0.5 rounded-full">
                      {myDeals.length} Kampanye
                    </span>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="font-display text-2xl font-extrabold text-[#18181B]">
                      {formatRupiah(myDeals.reduce((s, d) => s + d.amount, 0))}
                    </div>
                    <div className="flex items-end gap-1.5 h-10">
                      {[35, 55, 45, 75, 65, 100].map((h, i) => (
                        <div
                          key={i}
                          style={{ height: `${h}%` }}
                          className={`w-2 rounded-full ${i === 5 ? 'bg-[#6836F5]' : 'bg-[#DDD6FE]'}`}
                        ></div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">Rata-rata Cair</span>
                    <span className="w-8 h-8 rounded-full bg-[#EDE9FE] text-[#6836F5] flex items-center justify-center">
                      <Icons.TrendingUp className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <div className="font-display text-2xl font-extrabold text-[#18181B]">18 hari</div>
                      <span className="text-xs text-emerald-600 font-semibold">Lebih cepat 4 hari</span>
                    </div>
                    <svg viewBox="0 0 80 32" className="w-20 h-8 overflow-visible">
                      <path
                        d="M2 26 L18 22 L34 24 L50 14 L64 16 L78 5"
                        fill="none"
                        stroke="#6836F5"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="78" cy="5" r="3.5" fill="#6836F5" />
                    </svg>
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">Pendapatan Lunas</span>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      Cair
                    </span>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="font-display text-2xl font-extrabold text-[#18181B]">
                      {formatRupiah(totalPaidAmount)}
                    </div>
                    {pendingDeals[0] && (
                      <button
                        onClick={() => copyText(buildPaymentReminder(pendingDeals[0]), () => triggerToast('Template penagih WA disalin.'))}
                        className="px-3 py-1.5 rounded-full bg-[#18181B] hover:bg-[#6836F5] text-white text-xs font-semibold transition flex-shrink-0"
                      >
                        Salin Tagihan WA
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
                {[
                  { key: 'ALL', label: `Semua (${myDeals.length})` },
                  { key: 'TUNGGU_CAIR', label: `Tunggu Cair (${pendingDeals.length})` },
                  { key: 'ON_GOING', label: `On Going (${myDeals.filter(d => d.status === 'ON_GOING').length})` },
                  { key: 'LUNAS', label: `Lunas (${paidDeals.length})` }
                ].map(f => (
                  <button
                    key={f.key}
                    onClick={() => setDealFilterStatus(f.key)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${dealFilterStatus === f.key
                      ? 'bg-[#18181B] text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="rounded-3xl bg-[#18181B] p-4 sm:p-6 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between px-2 pt-1">
                    <h2 className="font-display font-bold text-base sm:text-lg text-white">Daftar Kampanye</h2>
                    <span className="text-xs text-slate-400">{filteredMyDeals.length} deal</span>
                  </div>

                  <div className="space-y-2.5">
                    {filteredMyDeals.map(deal => {
                      const isSelected = activeDeal && activeDeal.id === deal.id;
                      const statusText = {
                        PITCHING: 'Pitching',
                        ON_GOING: 'On Going',
                        TUNGGU_CAIR: 'Tunggu Cair',
                        LUNAS: 'Lunas'
                      }[deal.status];

                      return (
                        <div
                          key={deal.id}
                          onClick={() => setSelectedDealId(deal.id)}
                          className={`p-4 rounded-2xl cursor-pointer transition flex items-center justify-between gap-3 ${isSelected
                            ? 'bg-[#6836F5] text-white shadow-md'
                            : 'bg-[#27272A] hover:bg-[#323236] text-white'
                            }`}
                        >
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm sm:text-base truncate">
                              {deal.brandName}
                            </div>
                            <div className={`text-xs mt-0.5 truncate ${isSelected ? 'text-white/80' : 'text-slate-400'}`}>
                              TOP: {formatDateIndo(deal.paymentDueDate)}
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 flex-shrink-0">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${isSelected
                              ? 'bg-white text-[#18181B]'
                              : deal.status === 'LUNAS'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : deal.status === 'TUNGGU_CAIR'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-white/10 text-slate-200'
                              }`}>
                              {statusText}
                            </span>
                            <span className="font-display font-bold text-sm">
                              {formatRupiah(deal.amount)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {activeDeal && (
                  <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 text-[#18181B] flex flex-col justify-between gap-6">
                    <div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-6 border-b border-slate-200">
                        <div>
                          <span className="text-xs text-slate-500 font-medium">Brand & Kampanye</span>
                          <div className="font-display text-xl sm:text-2xl font-extrabold text-[#18181B] mt-0.5">
                            {activeDeal.brandName}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">{activeDeal.campaignTitle}</div>
                        </div>

                        <div>
                          <span className="text-xs text-slate-500 font-medium">Sumber Kerja Sama</span>
                          <div className="font-display text-base sm:text-lg font-bold text-[#18181B] mt-1">
                            {activeDeal.sourceType === 'AGENCY' ? activeDeal.agencyName : 'Direct Brand'}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {(activeDeal.deliverables || []).join(' • ')}
                          </div>
                        </div>

                        <div>
                          <span className="text-xs text-slate-500 font-medium">Kontak PIC</span>
                          <div className="font-display text-base font-bold text-[#18181B] mt-1">{activeDeal.picName}</div>
                          <a
                            href={`[https://wa.me/$](https://wa.me/$){activeDeal.picWhatsapp}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#6836F5] hover:underline mt-0.5"
                          >
                            <span>Chat WhatsApp PIC</span>
                            <Icons.ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-6">
                        <div className="rounded-2xl bg-[#F5F3FF] p-4 border border-[#E4DFFF]">
                          <div className="flex items-center justify-between text-xs text-slate-600">
                            <span>Nominal Privat</span>
                            <Icons.Lock className="w-3.5 h-3.5 text-[#6836F5]" />
                          </div>
                          <div className="font-display text-lg sm:text-xl font-extrabold text-[#6836F5] mt-2">
                            {formatRupiah(activeDeal.amount)}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">NDA-Safe (Tersembunyi)</div>
                        </div>

                        <div className="rounded-2xl bg-[#F8F9FB] p-4 border border-slate-200/80">
                          <div className="text-xs text-slate-500">Deadline Tayang</div>
                          <div className="font-display text-lg sm:text-xl font-extrabold text-[#18181B] mt-2">
                            {formatDateIndo(activeDeal.deadlineDate)}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">Jadwal Publikasi Konten</div>
                        </div>

                        <div className="rounded-2xl bg-[#F8F9FB] p-4 border border-slate-200/80">
                          <div className="text-xs text-slate-500">Jatuh Tempo TOP</div>
                          <div className="font-display text-lg sm:text-xl font-extrabold text-[#18181B] mt-2">
                            {formatDateIndo(activeDeal.paymentDueDate)}
                          </div>
                          <div className="text-xs text-rose-600 font-semibold mt-1">
                            {getDaysOverdue(activeDeal.paymentDueDate) > 0 && activeDeal.status !== 'LUNAS'
                              ? `Lewat ${getDaysOverdue(activeDeal.paymentDueDate)} hari`
                              : 'Sesuai jadwal TOP'}
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 rounded-2xl bg-[#F8F9FB] border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-bold text-[#18181B]">Visibilitas di CV Publik (/c/{cr.username})</div>
                          <p className="text-xs text-slate-600">
                            Hanya nama brand yang tampil. Nominal dan agency tidak pernah dipublikasikan.
                          </p>
                        </div>
                        <button
                          onClick={() => togglePublicCvOptIn(activeDeal.id)}
                          className={`px-4 py-2 rounded-full text-xs font-bold transition flex-shrink-0 ${activeDeal.isPublicCv
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                            }`}
                        >
                          {activeDeal.isPublicCv ? '✓ Tampil di CV Publik' : 'Sembunyikan (Privat)'}
                        </button>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <button
                        onClick={() => copyText(buildPaymentReminder(activeDeal), () => triggerToast('Template penagih invoice WA berhasil disalin.'))}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-300 hover:bg-slate-50 text-[#18181B] text-xs sm:text-sm font-semibold transition"
                      >
                        <Icons.Copy className="w-4 h-4" />
                        <span>Salin WA Payment Reminder</span>
                      </button>

                      <button
                        onClick={() => advanceDealStatus(activeDeal.id)}
                        className="px-6 py-2.5 rounded-full bg-[#6836F5] hover:bg-[#5B21B6] text-white text-xs sm:text-sm font-extrabold shadow-sm transition"
                      >
                        Ubah Status ({activeDeal.status.replace('_', ' ')}) →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {dashboardTab === 'CV_EDITOR' && (
            <div className="space-y-6 pt-2">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">CV Publik & Approximate Rate Card</h1>
                <p className="text-sm text-slate-500">Atur status slot, estimasi tarif dasar, dan portofolio yang boleh diakses publik.</p>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="font-display font-bold text-lg text-[#18181B]">Status Ketersediaan Slot</h2>
                  <AvailabilityBadge availableDate="{cr.availableDate}" status="{cr.availabilityStatus}" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { key: 'OPEN', title: 'Open Slot', desc: 'Siap menerima brief dan jadwal syuting minggu ini.' },
                    { key: 'LIMITED', title: 'Limited Slot', desc: 'Sisa 1–2 slot produksi tersisa untuk periode ini.' },
                    { key: 'BOOKED', title: 'Fully Booked', desc: 'Jadwal penuh sementara hingga tanggal tertentu.' }
                  ].map(opt => {
                    const active = cr.availabilityStatus === opt.key;
                    return (
                      <button
                        key={opt.key}
                        onClick={() => handleUpdateCreatorProfile({ availabilityStatus: opt.key })}
                        className={`p-4 rounded-2xl border-2 text-left transition ${active ? 'border-[#6836F5] bg-[#EDE9FE]/50' : 'border-slate-200 hover:border-slate-300'
                          }`}
                      >
                        <div className="font-display font-bold text-base text-[#18181B]">{opt.title}</div>
                        <p className="text-xs text-slate-600 mt-1">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-display font-bold text-lg text-[#18181B]">Paket Approximate Rate Card</h2>
                    <p className="text-xs sm:text-sm text-slate-500">Gunakan rentang estimasi agar negosiasi Spark Ads dan revisi tetap fleksibel.</p>
                  </div>
                  <button
                    onClick={() => setAddPackageModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#6836F5] hover:bg-[#5B21B6] text-white text-xs sm:text-sm font-bold transition"
                  >
                    <Icons.Plus className="w-4 h-4" />
                    <span>Tambah Paket</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {cr.packages.map(pkg => (
                    <div key={pkg.id} className="p-5 rounded-2xl border border-slate-200 bg-[#F8F9FB] flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#EDE9FE] text-[#5B21B6]">{pkg.platform}</span>
                          <button
                            onClick={() => handleDeletePackage(pkg.id)}
                            className="text-xs font-semibold text-rose-600 hover:underline"
                          >
                            Hapus
                          </button>
                        </div>
                        <h3 className="font-display font-bold text-base text-[#18181B] mt-3">{pkg.title}</h3>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{pkg.description}</p>
                      </div>
                      <div className="pt-3 border-t border-slate-200/80">
                        <div className="font-display font-extrabold text-sm text-[#18181B]">
                          {formatRupiah(pkg.minPrice)} – {formatRupiah(pkg.maxPrice)}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">Est. {pkg.deliveryDays} hari kerja</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                <div className="mb-5">
                  <h2 className="font-display font-bold text-lg text-[#18181B]">Kurasi Portofolio & Campaign Proof Link</h2>
                  <p className="text-xs sm:text-sm text-slate-500">Pilih deal yang sudah rilis untuk tampil di /c/{cr.username} dan lampirkan tautan kontennya.</p>
                </div>

                <div className="space-y-3">
                  {myDeals.map(deal => (
                    <div key={deal.id} className="p-4 rounded-2xl border border-slate-200 bg-[#F8F9FB] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="font-display font-bold text-base text-[#18181B]">{deal.brandName}</span>
                          <span className="text-xs text-slate-500 ml-2">({deal.campaignTitle})</span>
                        </div>
                        <button
                          onClick={() => togglePublicCvOptIn(deal.id)}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${deal.isPublicCv
                            ? 'bg-[#6836F5] text-white'
                            : 'bg-white border border-slate-300 text-slate-700'
                            }`}
                        >
                          {deal.isPublicCv ? '✓ Tayang di CV Publik' : 'Sembunyikan (NDA)'}
                        </button>
                      </div>

                      {deal.isPublicCv && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          <input
                            type="text"
                            defaultValue={deal.publicNote}
                            onBlur={async e => {
                              const val = e.target.value;
                              if (val === deal.publicNote) return;
                              try {
                                const updated = await updateDealInDb(deal.id, { publicNote: val });
                                setDeals(prev => prev.map(d => (d.id === deal.id ? updated : d)));
                                triggerToast('Catatan hasil kampanye disimpan.');
                              } catch (err) {
                                triggerToast('Gagal menyimpan catatan: ' + err.message);
                              }
                            }}
                            placeholder="Catatan hasil (mis: 450K organic views)"
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                          />
                          <input
                            type="url"
                            defaultValue={deal.contentUrl}
                            onBlur={async e => {
                              const val = e.target.value;
                              if (val === deal.contentUrl) return;
                              try {
                                const updated = await updateDealInDb(deal.id, { contentUrl: val });
                                setDeals(prev => prev.map(d => (d.id === deal.id ? updated : d)));
                                triggerToast('Tautan bukti konten disimpan.');
                              } catch (err) {
                                triggerToast('Gagal menyimpan tautan: ' + err.message);
                              }
                            }}
                            placeholder="Campaign Proof Link ([https://tiktok.com/](https://tiktok.com/)...)"
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {dashboardTab === 'ANALYTICS' && (
            <div className="space-y-6 pt-2">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">Agency Analytics</h1>
                <p className="text-sm text-slate-500">Identifikasi agency partner paling loyal untuk follow-up saat slot produksi tersedia.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {topAgencies.map((ag, index) => (
                  <div key={ag.name} className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-[#6836F5] text-white font-display font-extrabold text-lg flex items-center justify-center flex-shrink-0">
                        #{index + 1}
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-lg text-[#18181B]">{ag.name}</h3>
                        <p className="text-sm text-slate-600">{ag.count} Kampanye • {formatRupiah(ag.total)}</p>
                        <p className="text-xs text-slate-400 mt-0.5">PIC: {ag.picName}</p>
                      </div>
                    </div>

                    <a
                      href={`[https://wa.me/$](https://wa.me/$){ag.picWhatsapp}?text=${encodeURIComponent(`Halo ${ag.picName}, saya ${cr.fullName}. Mau info kalau slot konten saya minggu ini tersedia ya kalau ada brief baru dari ${ag.name}!`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-full bg-[#18181B] hover:bg-[#6836F5] text-white text-xs font-bold transition flex-shrink-0"
                    >
                      Sapa PIC ↗
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  // =========================================================================
  // MODALS (WHATSAPP NEGOTIATION, SHORTLIST COPY, ADD DEAL, ADD PACKAGE)
  // =========================================================================
  function NegotiationModal() {
    const [brandName, setBrandName] = useState('');
    const [selectedPkgId, setSelectedPkgId] = useState(negotiationModal.packageId || '');
    const [sparkAds, setSparkAds] = useState(false);
    const [exclusivity, setExclusivity] = useState(false);
    const [revision, setRevision] = useState(false);
    const [briefText, setBriefText] = useState('');

    if (!negotiationModal.open) return null;
    const cr = creators.find(c => c.id === negotiationModal.creatorId);
    if (!cr) return null;
    const pkg = cr.packages.find(p => p.id === selectedPkgId);

    const addons = [];
    if (sparkAds) addons.push('Spark Ads / Whitelisting');
    if (exclusivity) addons.push('Exclusivity Kategori');
    if (revision) addons.push('Revisi Konsep Tambahan');

    const message = [
      `Halo Kak *${cr.fullName}*, saya menemukan profil & CV terverifikasi Kakak di *nodus.id*.`,
      ``,
      `• *Brand / Agency:* ${brandName || '[Nama Brand/Agency]'}`,
      `• *Paket Estimasi:* ${pkg ? `${pkg.title} (${formatRupiah(pkg.minPrice)} – ${formatRupiah(pkg.maxPrice)})` : 'Diskusi Custom Campaign'}`,
      `• *Kebutuhan Tambahan:* ${addons.length ? addons.join(', ') : 'Standar sesuai paket dasar'}`,
      `• *Brief Singkat:* ${briefText || '[Rencana tayang bulan ini]'}`,
      ``,
      `Apakah slot Kakak tersedia dan boleh kita diskusikan penawaran finalnya?`
    ].join('\n');

    return (
      <div className="fixed inset-0 z-50 bg-[#18181B]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={() => setNegotiationModal({ open: false, creatorId: null, packageId: null })}>
        <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8" onClick={e => e.stopPropagation()}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-extrabold text-[#18181B]">Tanya Slot & Negosiasi via WA</h3>
              <p className="text-xs text-slate-500 mt-0.5">Terhubung langsung ke {cr.fullName} (0% komisi platform)</p>
            </div>
            <button onClick={() => setNegotiationModal({ open: false, creatorId: null, packageId: null })} className="p-1.5 rounded-full hover:bg-slate-100">
              <Icons.X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Brand atau KOL Agency</label>
              <input
                type="text"
                value={brandName}
                onChange={e => setBrandName(e.target.value)}
                placeholder="Contoh: Nusantaratalent Agency"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#6836F5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Paket Approximate Rate</label>
              <select
                value={selectedPkgId}
                onChange={e => setSelectedPkgId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#6836F5]"
              >
                <option value="">Diskusi Custom Campaign</option>
                {cr.packages.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({formatShortPrice(p.minPrice)}–{formatShortPrice(p.maxPrice)})
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F8F9FB] border border-slate-200/80 space-y-2">
              <div className="text-xs font-semibold text-slate-700">Kebutuhan Tambahan (Mempengaruhi Tarif Final)</div>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={sparkAds} onChange={e => setSparkAds(e.target.checked)} className="rounded text-[#6836F5]" />
                <span>Spark Ads / Whitelisting</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={exclusivity} onChange={e => setExclusivity(e.target.checked)} className="rounded text-[#6836F5]" />
                <span>Exclusivity Kategori Produk</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={revision} onChange={e => setRevision(e.target.checked)} className="rounded text-[#6836F5]" />
                <span>Revisi Konsep Tambahan</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ringkasan Brief / Target Tayang</label>
              <input
                type="text"
                value={briefText}
                onChange={e => setBriefText(e.target.value)}
                placeholder="Contoh: Peluncuran produk minggu ke-3 bulan ini"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#6836F5]"
              />
            </div>

            <textarea
              readOnly
              rows="5"
              value={message}
              className="w-full p-3 rounded-xl bg-[#F8F9FB] border border-slate-200 text-xs text-slate-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row justify-end gap-2.5 pt-2">
            <button
              onClick={() => copyText(message, () => triggerToast('Pesan penawaran disalin.'))}
              className="px-4 py-2.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Salin Teks
            </button>
            <a
              href={`[https://wa.me/$](https://wa.me/$){cr.publicWhatsapp}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#6836F5] hover:bg-[#5B21B6] text-white text-xs font-bold transition"
            >
              <span>Lanjut ke WhatsApp</span>
              <Icons.ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  function ShortlistModal() {
    if (!shortlistModalOpen) return null;
    const text = buildShortlistText();
    return (
      <div className="fixed inset-0 z-50 bg-[#18181B]/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShortlistModalOpen(false)}>
        <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#18181B]">Shortlist Siap Tempel di WhatsApp</h3>
            <button onClick={() => setShortlistModalOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100">
              <Icons.X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600">Teks sudah otomatis disalin. Tinggal paste di grup WhatsApp klien Anda.</p>
          <textarea readOnly rows="9" value={text} className="w-full p-3.5 rounded-2xl bg-[#F8F9FB] border border-slate-200 text-xs text-slate-800 focus:outline-none" />
          <div className="flex justify-end gap-2">
            <button onClick={() => setShortlistModalOpen(false)} className="px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Tutup</button>
            <button
              onClick={() => copyText(text, () => triggerToast('Teks disalin ulang.'))}
              className="px-5 py-2 rounded-full bg-[#6836F5] text-white text-xs font-bold"
            >
              Salin Ulang
            </button>
          </div>
        </div>
      </div>
    );
  }

  function AddDealModal() {
    if (!addDealModalOpen) return null;
    const cr = creators.find(c => c.id === loggedInCreatorId) || creators[0];

    async function handleSubmit(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const newDeal = {
        id: 'dl-' + Date.now(),
        creatorId: cr.id,
        brandName: fd.get('brandName'),
        campaignTitle: fd.get('campaignTitle'),
        sourceType: fd.get('sourceType'),
        agencyName: fd.get('sourceType') === 'AGENCY' ? (fd.get('agencyName') || 'Agency Partner') : '',
        amount: Number(fd.get('amount')) || 0,
        deadlineDate: fd.get('deadlineDate'),
        paymentDueDate: fd.get('paymentDueDate'),
        status: 'ON_GOING',
        deliverables: (fd.get('deliverables') || '1x TikTok').split(',').map(s => s.trim()).filter(Boolean),
        picName: fd.get('picName') || 'PIC Brand',
        picWhatsapp: fd.get('picWhatsapp') || '628120000000',
        isPublicCv: false,
        contentUrl: '',
        publicNote: ''
      };
      try {
        const savedDeal = await createDealInDb(loggedInCreatorId, newDeal);
        setDeals(prev => [savedDeal, ...prev]);
        setSelectedDealId(savedDeal.id);
        setAddDealModalOpen(false);
        triggerToast(`Deal ${savedDeal.brandName} ditambahkan ke brankas privat.`);
      } catch (err) {
        triggerToast('Gagal menyimpan deal: ' + err.message);
      }
    }

    return (
      <div className="fixed inset-0 z-50 bg-[#18181B]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={() => setAddDealModalOpen(false)}>
        <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-extrabold text-[#18181B]">Catat Deal Baru</h3>
              <p className="text-xs text-slate-500">Data bersifat privat dan tersembunyi dari CV Publik secara default.</p>
            </div>
            <button onClick={() => setAddDealModalOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100">
              <Icons.X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Brand</label>
                <input name="brandName" required placeholder="Contoh: Avoskin" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Kampanye</label>
                <input name="campaignTitle" required placeholder="Contoh: Serum Launch" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sumber Deal</label>
                <select name="sourceType" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
                  <option value="AGENCY">Via KOL Agency</option>
                  <option value="DIRECT">Direct Brand</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Agency (jika ada)</label>
                <input name="agencyName" placeholder="Nusantaratalent Agency" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nominal (Rp)</label>
                <input name="amount" type="number" required placeholder="2500000" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deadline Tayang</label>
                <input name="deadlineDate" type="date" defaultValue="2026-12-20" required className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jatuh Tempo TOP</label>
                <input name="paymentDueDate" type="date" defaultValue="2027-01-20" required className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Deliverables</label>
              <input name="deliverables" placeholder="1x TikTok Dedicated, 1x IG Story" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama PIC</label>
                <input name="picName" placeholder="Kak Sari" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp PIC</label>
                <input name="picWhatsapp" placeholder="628123456789" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddDealModalOpen(false)} className="px-4 py-2.5 rounded-full text-xs font-semibold text-slate-600">Batal</button>
              <button type="submit" className="px-5 py-2.5 rounded-full bg-[#6836F5] text-white text-xs font-bold">Simpan Deal</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  function AddPackageModal() {
    if (!addPackageModalOpen) return null;

    async function handleAddPackage(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const newPkg = {
        title: fd.get('title'),
        platform: fd.get('platform'),
        deliveryDays: Number(fd.get('deliveryDays')) || 5,
        minPrice: Number(fd.get('minPrice')) || 1500000,
        maxPrice: Number(fd.get('maxPrice')) || 2200000,
        description: fd.get('description')
      };
      await savePackageToDb(newPkg);
      setAddPackageModalOpen(false);
    }

    return (
      <div className="fixed inset-0 z-50 bg-[#18181B]/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAddPackageModalOpen(false)}>
        <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#18181B]">Tambah Paket Estimasi Tarif</h3>
            <button onClick={() => setAddPackageModalOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100">
              <Icons.X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleAddPackage} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Paket</label>
              <input name="title" required placeholder="Contoh: TikTok Dedicated Review (60s)" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Platform</label>
                <select name="platform" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
                  <option value="TikTok">TikTok</option>
                  <option value="Instagram">Instagram</option>
                  <option value="YouTube">YouTube</option>
                  <option value="UGC">UGC</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Est. Hari Kerja</label>
                <input name="deliveryDays" type="number" defaultValue="5" required className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estimasi Min (Rp)</label>
                <input name="minPrice" type="number" required placeholder="1500000" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estimasi Max (Rp)</label>
                <input name="maxPrice" type="number" required placeholder="2200000" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cakupan Deliverables</label>
              <textarea name="description" rows="2" required placeholder="Riset konsep, syuting HD, editing, dan 1x revisi." className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddPackageModalOpen(false)} className="px-4 py-2 rounded-full text-xs font-semibold text-slate-600">Batal</button>
              <button type="submit" className="px-5 py-2 rounded-full bg-[#6836F5] text-white text-xs font-bold">Simpan Paket</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      {toastMsg && (
        <div className="fixed top-5 right-5 z-[100] bg-[#18181B] text-white px-4 py-3 rounded-2xl shadow-xl text-sm font-medium flex items-center gap-2.5 border border-slate-700">
          <span className="w-2 h-2 rounded-full bg-[#6836F5]"></span>
          <span>{toastMsg}</span>
        </div>
      )}

      {route === 'PUBLIC_CV' && renderPublicCreatorCV()}
      {route === 'AUTH_LOGIN' && renderAuthLogin()}
      {route === 'DASHBOARD' && renderCreatorDashboard()}
      {route === 'PUBLIC_HOME' && renderPublicHome()}

      <NegotiationModal />
      <ShortlistModal />
      <AddDealModal />
      <AddPackageModal />
    </>
  );
}