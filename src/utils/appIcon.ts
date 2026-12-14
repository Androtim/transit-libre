import { AppIconId } from '../types/transit';

export interface AppIconConfig {
  id: AppIconId;
  label: string;
  bgCss: string;
  bgSvg: string;
  fg: string;
}

export const APP_ICON_CONFIGS: AppIconConfig[] = [
  { id: 'classic', label: 'Classique', bgCss: '#44B65B', bgSvg: '#44B65B', fg: '#FFFFFF' },
  { id: 'dark', label: 'Sombre', bgCss: '#111827', bgSvg: '#111827', fg: '#44B65B' },
  { id: 'neon', label: 'Néon', bgCss: '#0EA5E9', bgSvg: '#0EA5E9', fg: '#FFFFFF' },
  { id: 'retro', label: 'Rétro', bgCss: '#F59E0B', bgSvg: '#F59E0B', fg: '#111827' },
  {
    id: 'pride',
    label: 'Prisme',
    bgCss: 'linear-gradient(135deg,#ec4899,#8b5cf6,#06b6d4)',
    bgSvg: '#8B5CF6',
    fg: '#FFFFFF'
  },
  { id: 'minimal', label: 'Épuré', bgCss: '#E5E7EB', bgSvg: '#E5E7EB', fg: '#111827' }
];

export function buildAppIconSvgDataUri(iconId: AppIconId): string {
  const cfg = APP_ICON_CONFIGS.find((c) => c.id === iconId) ?? APP_ICON_CONFIGS[0];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${cfg.bgSvg}"/><path d="M148 352 C148 256, 364 256, 364 160" fill="none" stroke="${cfg.fg}" stroke-width="52" stroke-linecap="round"/><circle cx="148" cy="352" r="44" fill="${cfg.fg}"/><circle cx="148" cy="352" r="20" fill="${cfg.bgSvg}"/><circle cx="364" cy="160" r="44" fill="${cfg.fg}"/><circle cx="364" cy="160" r="20" fill="${cfg.bgSvg}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function applyAppIconToDocument(iconId: AppIconId): void {
  if (typeof document === 'undefined') return;
  const cfg = APP_ICON_CONFIGS.find((c) => c.id === iconId) ?? APP_ICON_CONFIGS[0];
  const dataUri = buildAppIconSvgDataUri(iconId);

  const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (iconLink) iconLink.href = dataUri;

  const appleLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (appleLink) appleLink.href = dataUri;

  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = cfg.bgSvg;
}
