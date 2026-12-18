# Jamia Madrasa (জামিয়া মাদ্রাসা) — Design System Specification

> **Phase 0 Locked Specification.** All future pages, portals, and components must strictly consume these exact colors, typography variables, geometric motifs, and layout tokens. Zero deviation allowed.

---

## 1. Brand Identity
- **Bangla Name:** জামিয়া মাদ্রাসা
- **English Name:** JAMIA MADRASA
- **Bangla Tagline:** ঐতিহ্যবাহী দ্বীনি শিক্ষাপ্রতিষ্ঠান • বাংলাদেশ
- **Official Email:** `info@jamiamadrasa.edu.bd`
- **Helpline:** `+880 1712-345678`

---

## 2. Exact Color Palette Tokens

| Token Name | Hex | Role & Usage |
|---|---|---|
| `emerald-primary` | `#0B4631` | Top utility bar, hero/page banners, primary buttons, active nav underline, footer background |
| `emerald-deep` | `#073323` | Hover states, dark admin sidebar, banner gradient deep end, footer bottom bar |
| `gold-accent` | `#C59B38` | Donate CTA, offline PDF button, Shariah badges, ornamental dividers, footer top border |
| `gold-hover` | `#B0882C` | Hover state for gold CTAs |
| `canvas-cream` | `#F8F7F2` | Global page background canvas |
| `surface-white` | `#FFFFFF` | Cards, sticky navbar, modal & form surfaces |
| `border-subtle` | `#E5E7EB` | Card borders, input borders, horizontal rules |
| `emerald-tint` | `#EAF4EF` | Active pills, soft info boxes, admissions open badges |
| `gold-tint` | `#FDF8E8` | Shariah tags, higher-education badges, pending badges |
| `text-primary` | `#1F2937` | Headings, body copy, table data |
| `text-muted` | `#4B5563` | Subtitles, metadata, captions, secondary links |

---

## 3. Typography (`next/font/google` with `display: 'swap'`)

| Role | Font Family | Weights | CSS Variable / Utility |
|---|---|---|---|
| Bangla & Primary UI | `Hind Siliguri` | 400, 500, 600, 700 | `--font-hind-siliguri` (`font-sans` default) |
| English Hero & Banner Headings | `Playfair Display` | 500, 600, 700 | `--font-playfair` (`font-serif`) |
| English UI, Numbers & Tables | `Inter` | 400, 500, 600, 700 | `--font-inter` (`font-ui` / `tabular-nums`) |
| Arabic Kitab Hawala / Citations | `Amiri` | 400, 700 | `--font-amiri` (`.font-arabic` with strict `dir="rtl"`) |

---

## 4. Visual Motifs & Component Geometry
- **Islamic Geometric Pattern Overlay:** Subtle tiled 8-point star line pattern SVG overlay (`opacity: 0.06` to `0.10`) on deep emerald banners and card corner watermarks.
- **Mosque Arch Silhouettes:** Calm pointed mihrab arch outlines in muted gold (`#C59B38` at ~25% opacity) framing serene mosque dome & minaret silhouettes on the left and right edges of `<PageBanner />`.
- **Gold Ornamental Divider:** Thin `#C59B38` lines flanking a centered geometric diamond/arabesque mark under section headings and at the top of `<GlobalFooter />`.
- **Border Radius & Elevation:**
  - Cards: `rounded-xl` (`12px`) with `border border-[#E5E7EB]` and `shadow-sm`
  - Form Inputs & Standard Buttons: `rounded-lg` (`8px`)
  - Header/Banner CTA Pills & Status Badges: `rounded-full`
- **Layout Shell:**
  - `<TopUtilityBar />`: Deep emerald (`#0B4631`) strip with Hijri + Gregorian date left; helpline, email, language switcher (`বাংলা | English | العربية`), and `লগইন | Login` right.
  - `<MainNavbar />`: Sticky white bar (`#FFFFFF`) with custom crescent + open book emblem, 9 nav links with active `#0B4631` underline, dual CTA pills (`Apply for Admission` outlined + `Donate to Lillah Fund` gold filled), and `< 1024px` slide-over drawer.
  - `<PageBanner />`: Deep emerald gradient with geometric SVG overlay, mosque arches, breadcrumb trail, Serif English title, and Bangla subtitle.
  - `<GlobalFooter />`: Deep emerald (`#0B4631`) 4-column footer with `#C59B38` top accent line, official Islamic Bank & Al-Arafah Bank accounts, bKash/Nagad merchant info, and Govt Reg copyright strip.
