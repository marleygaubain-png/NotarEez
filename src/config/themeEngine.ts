import { siteConfig } from './siteConfig';

function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  if (full.length !== 6) return '181, 139, 46';
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return '181, 139, 46';
  return `${r}, ${g}, ${b}`;
}

export function applySiteThemeAndMetadata(isOwnerRoute = false): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { colors, fonts, borderRadius, effects } = siteConfig.theme;

  const vars: Record<string, string> = {
    '--theme-primary': colors.primary,
    '--theme-primary-hover': colors.primaryHover,
    '--theme-primary-light': colors.primaryLight,
    '--theme-primary-rgb': hexToRgbTriplet(colors.primary),
    '--theme-secondary': colors.secondary,
    '--theme-secondary-hover': colors.secondaryHover,
    '--theme-secondary-light': colors.secondaryLight,
    '--theme-secondary-rgb': hexToRgbTriplet(colors.secondary),
    '--theme-accent': colors.accent,
    '--theme-background': colors.background,
    '--theme-surface': colors.surface,
    '--theme-surface-muted': colors.surfaceMuted,
    '--theme-text-primary': colors.textPrimary,
    '--theme-text-secondary': colors.textSecondary,
    '--theme-text-on-primary': colors.textOnPrimary,
    '--theme-text-on-secondary': colors.textOnSecondary,
    '--theme-border': colors.border,
    '--theme-border-strong': colors.borderStrong,
    '--theme-success': colors.success,
    '--theme-success-surface': colors.successSurface,
    '--theme-success-border': colors.successBorder,
    '--theme-warning': colors.warning,
    '--theme-warning-surface': colors.warningSurface,
    '--theme-warning-border': colors.warningBorder,
    '--theme-error': colors.error,
    '--theme-error-surface': colors.errorSurface,
    '--theme-error-border': colors.errorBorder,
    '--theme-info': colors.info,
    '--theme-info-surface': colors.infoSurface,
    '--theme-info-border': colors.infoBorder,
    '--theme-font-heading': fonts.heading,
    '--theme-font-condensed': fonts.condensed,
    '--theme-font-body': fonts.body,
    '--theme-font-mono': fonts.mono,
    '--theme-radius-button': borderRadius.button,
    '--theme-radius-card': borderRadius.card,
    '--theme-radius-input': borderRadius.input,
  };

  Object.entries(vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });

  root.setAttribute('data-theme-3d', effects.enableMetallic3D ? 'true' : 'false');
  root.setAttribute('data-theme-glow', effects.enableGlowEffects ? 'true' : 'false');

  document.title = isOwnerRoute
    ? `${siteConfig.brand.name} — Owner Portal`
    : siteConfig.seo.title;
}
