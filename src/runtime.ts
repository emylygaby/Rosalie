import config from '../deployment/app-config.json';

export const productionMode = import.meta.env.VITE_APP_ENV === 'production';
export const demoEnabled = import.meta.env.VITE_ENABLE_DEMO === 'true' || (!productionMode && import.meta.env.VITE_ENABLE_DEMO !== 'false');
export const publicAppUrl = (import.meta.env.VITE_PUBLIC_APP_URL || config.publicUrl).replace(/\/$/, '');
export function authRedirect(path: '/login' | '/redefinir-senha') {
  const base = productionMode || import.meta.env.VITE_RUNTIME_TARGET === 'native' ? publicAppUrl : window.location.origin;
  return new URL(path, base).href;
}
