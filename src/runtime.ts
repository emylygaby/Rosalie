export const productionMode = import.meta.env.VITE_APP_ENV === 'production';
export const demoEnabled = !productionMode && import.meta.env.VITE_ENABLE_DEMO !== 'false';

// Esta checagem evita abrir a interface instalada como site por engano.
// A autorização dos dados continua sendo feita no servidor, por Auth e RLS.
export function appRuntimeAllowed(platform: string) {
  return !productionMode || (import.meta.env.VITE_RUNTIME_TARGET === 'android' && platform === 'android');
}
