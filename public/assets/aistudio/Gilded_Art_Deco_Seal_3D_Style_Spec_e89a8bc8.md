# Notareez — Gilded Art Deco & 3D Brass Seal Design System

Use this document as a reference file or attach it directly into **Google AI Studio** alongside your 3D Notareez crest PNG to apply an executive, high-trust **18k Champagne Gold, Art Deco Filigree, and Embossed Legal Parchment** aesthetic across your website UI and brand assets.

---

## 1. AI Studio System Prompt (For Matching Icons, Seals & Dividers)
Copy and paste this prompt block into AI Studio whenever you want to generate matching 3D service icons (e.g., certified stamp, legal scroll, mobile notary briefcase, apostille ribbon, inkwell, loan signing key, verified shield):

> **Style Directive (`@notareez_gilded_seal_3d`):**
> Render the subject as an intricate, high-relief 3D gilded brass and 18k champagne-gold notary medallion or executive desktop artifact isolated on a clean solid or transparent background. Combine Art Deco geometric linework (sunburst triangles, concentric beaded rings, fine wire filigree) with classical Victorian flourishes and sculptural realism.
> - **Metalwork & Finish:** Precision-cast satin-brushed 18k champagne gold (`#C8A45D`) transitioning into polished yellow-gold specular edges (`#F7E3A8`) and deep antique bronze recesses (`#634A1E`).
> - **Sculptural Details:** Crisp beveled serifs, finely engraved feather/scroll textures, lathe-turned solid brass curvature (matching a traditional notary wax-seal stamp), and raised micro-beading.
> - **Lighting:** Soft overhead museum/jewelry-case studio lighting with warm golden specular glints on apex corners, subtle ambient occlusion between filigree wires, dignified luxury legal and executive heritage tone.

---

## 2. Color Palette & Hex Tokens

Because delicate 3D champagne gold shines best against either **Crisp Legal Ivory/Parchment** (daytime executive clarity) or **Deep Obsidian/Midnight Ink** (luxury prestige headers, footers, and hero sections), this system pairs both seamlessly:

| Role | Name | Hex | RGB | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Gold** | Champagne Brass | `#C8A45D` | `rgb(200, 164, 93)` | Primary gold borders, Art Deco dividers, icon accents, active states |
| **Gold Specular** | 18k Sunburst Glint | `#F5E2AC` | `rgb(245, 226, 172)` | Top bevel highlights, metallic gradient peaks, foil shimmer |
| **Gold Shadow** | Antique Bronze | `#755928` | `rgb(117, 89, 40)` | 3D bottom lip extrusion, engraved text shadows, dark gold borders |
| **Luxury Dark Base** | Midnight Notary Ink | `#11161F` | `rgb(17, 22, 31)` | Hero backdrop, executive navbar/footer, high-contrast luxury sections (makes the gold emblem glow!) |
| **Dark Card Surface** | Smoked Slate Velvet | `#1A2230` | `rgb(26, 34, 48)` | Dark-mode feature cards framed with fine Art Deco gold hairlines |
| **Light Base** | Legal Vellum Ivory | `#FAF8F3` | `rgb(250, 248, 243)` | Main readable content background, booking forms, certificate panels |
| **Light Card Surface** | Crisp Cotton Bond | `#FFFFFF` | `rgb(255, 255, 255)` | Elevated document-style service cards with embossed gold double-borders |
| **Body Ink** | Charcoal Fountain Ink | `#1E242B` | `rgb(30, 36, 43)` | Primary body copy and legal disclaimers on light vellum backgrounds |

---

## 3. Typography Pairing Recommendations
To echo the custom Victorian-meets-Art-Deco `"NE"` monogram and classical notary heritage in your logo, instruct AI Studio to load these Google Fonts:
* **Display / Brand Headings:** `'Cinzel'` or `'Cormorant Garamond'` (`600` SemiBold / `700` Bold) — evokes engraved Roman legal stone and gilded certificate titles.
* **Art Deco Subheadings, Badges & Eyebrows:** `' Marcellus'` or `'Josefin Sans'` (`600`, uppercase, wide letter-spacing `0.16em`) — mirrors the geometric sunburst symmetry of the outer ring.
* **Body Copy, Pricing & Booking Inputs:** `'Plus Jakarta Sans'` or `'Inter'` (`400` / `500`) — keeps forms, scheduling slots, and legal document requirements effortless to read on mobile.

---

## 4. Website UI & CSS Implementation Tokens
Include these CSS tokens and component classes so AI Studio can recreate the **3D gilded foil buttons, double-ring Art Deco card frames, and embossed paper depth**:

```css
:root {
  /* Metallic Gold Spectrum */
  --gold-glint: #FFF3CC;
  --gold-light: #EAD196;
  --gold-core: #C8A45D;
  --gold-mid: #A8833E;
  --gold-deep: #6E521F;

  /* Executive Surfaces */
  --bg-vellum: #FAF8F3;
  --surface-bond: #FFFFFF;
  --ink-midnight: #11161F;
  --ink-velvet: #1A2230;
  --text-charcoal: #1E242B;
  --text-muted: #5C6470;
  --text-ivory: #F7F4EC;

  /* 3D 18k Brushed Gold Gradients */
  --gradient-gilded-gold: linear-gradient(
    135deg,
    #F7E5B4 0%,
    #CFA95E 28%,
    #9C7834 52%,
    #E8CE8E 78%,
    #B08B42 100%
  );

  --gradient-gold-button: linear-gradient(
    180deg,
    #F5E1A9 0%,
    #CFA85C 22%,
    #B38B40 80%,
    #7D5E24 100%
  );

  --gradient-midnight-hero: radial-gradient(
    circle at 50% 25%,
    #222D40 0%,
    #11161F 70%,
    #0A0D14 100%
  );

  /* Embossed Seals & Gilded Shadows */
  --shadow-gilded-card:
    0 14px 34px rgba(17, 22, 31, 0.08),
    0 2px 6px rgba(110, 82, 31, 0.08),
    inset 0 0 0 1px rgba(200, 164, 93, 0.35);

  --shadow-gold-cta:
    inset 0 1px 2px rgba(255, 250, 230, 0.85),
    inset 0 -2px 3px rgba(74, 53, 14, 0.55),
    0 6px 18px rgba(168, 131, 62, 0.35),
    0 2px 4px rgba(0, 0, 0, 0.2);

  --glow-gold-emblem:
    drop-shadow(0 10px 24px rgba(0, 0, 0, 0.45))
    drop-shadow(0 0 18px rgba(200, 164, 93, 0.22));
}

/* Art Deco Double-Filigree Certificate Card (Light Vellum Mode) */
.card-notary-gilded {
  background: var(--surface-bond);
  border-radius: 12px;
  padding: 28px;
  position: relative;
  border: 1px solid rgba(200, 164, 93, 0.55);
  box-shadow: var(--shadow-gilded-card);
}

/* Inner Art Deco Hairline Frame (Echoes Concentric Seal Rings) */
.card-notary-gilded::after {
  content: "";
  position: absolute;
  inset: 6px;
  border: 1px solid rgba(200, 164, 93, 0.25);
  border-radius: 8px;
  pointer-events: none;
}

/* Dark Luxury Executive Card (For Hero / Featured Services) */
.card-midnight-gilded {
  background: linear-gradient(160deg, #1E2738 0%, #121823 100%);
  color: var(--text-ivory);
  border-radius: 12px;
  padding: 28px;
  border: 1px solid rgba(234, 209, 150, 0.4);
  box-shadow:
    inset 0 1px 1px rgba(255, 243, 204, 0.2),
    0 16px 36px rgba(0, 0, 0, 0.5);
}

/* 3D Cast Brass / 18k Gold CTA Button */
.btn-gilded-gold {
  background: var(--gradient-gold-button);
  color: #1A1408;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  padding: 14px 30px;
  border-radius: 6px; /* Crisp architectural Art Deco corners */
  border: 1px solid #F7E5B4;
  box-shadow: var(--shadow-gold-cta);
  text-shadow: 0 1px 0 rgba(255, 245, 214, 0.55);
  transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease;
  cursor: pointer;
}

.btn-gilded-gold:hover {
  transform: translateY(-2px);
  filter: brightness(1.06);
  box-shadow:
    inset 0 1px 3px rgba(255, 252, 240, 0.95),
    inset 0 -2px 3px rgba(74, 53, 14, 0.55),
    0 10px 24px rgba(200, 164, 93, 0.5);
}

/* Metallic Foil Gradient Heading Text (Best on Midnight Ink Backgrounds) */
.heading-gold-foil {
  background: var(--gradient-gilded-gold);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  font-family: 'Cinzel', Georgia, serif;
  letter-spacing: 0.05em;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.35));
}

/* Art Deco Geometric Sunburst Divider */
.divider-art-deco {
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(200, 164, 93, 0.25) 20%,
    #EAD196 50%,
    rgba(200, 164, 93, 0.25) 80%,
    transparent 100%
  );
  position: relative;
  margin: 2rem 0;
}
```

---

## 5. Ready-to-Paste AI Studio Guardrail Prompt
When you attach `notareez_gilded_seal_spec.md` and the **Notareez 3D Gold Medallion PNG** in Google AI Studio, paste this exact prompt before hitting Enter so your logic stays 100% safe:

> *"Apply the luxury design system in the attached `notareez_gilded_seal_spec.md` file across the Notareez website and integrate the new 3D gold medallion logo into the navbar, hero section, and footer.*
> 1. *Use the Midnight Notary Ink (`#11161F`) radial backdrop for the hero and navigation header so the 3D 18k champagne-gold filigree medallion stands out with rich metallic contrast, paired with crisp Legal Vellum Ivory (`#FAF8F3`) and double-bordered certificate cards (`#FFFFFF`) for readable content, service tiers, and booking sections.*
> 2. *Style primary CTAs (e.g., 'Book a Notary', 'Schedule Loan Signing', 'Verify / Contact') as 3D brushed champagne-gold buttons (`.btn-gilded-gold`), and apply `Cinzel` / `Cormorant Garamond` display headings with subtle Art Deco geometric hairline dividers.*
> 3. *CRITICAL GUARDRAIL: Only refactor visual theming, CSS/Tailwind styles, typography, and decorative UI polish—do NOT modify, remove, or break any existing appointment scheduling, forms, document workflows, routing, or state logic."*