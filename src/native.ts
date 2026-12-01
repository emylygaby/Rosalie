import { Capacitor } from '@capacitor/core';

let initialization: Promise<void> | undefined;
export function initializeNative() { return initialization ??= setupNative(); }
async function setupNative() {
  if (!Capacitor.isNativePlatform()) return;
  const { App } = await import('@capacitor/app');
  await App.addListener('appStateChange', ({ isActive }) => {
    window.dispatchEvent(new Event(isActive ? 'rosalie:resume' : 'rosalie:lock-sensitive'));
  });
  // Exportações temporárias não são backup. O cache é restrito à aplicação.
  const { Filesystem, Directory } = await import('@capacitor/filesystem');
  try { await Filesystem.rmdir({ path: 'exports', directory: Directory.Cache, recursive: true }); } catch { /* Sem exportação anterior. */ }
}

export async function shareNativeFile(filename: string, blob: Blob) {
  await initializeNative();
  if (blob.size > 8 * 1024 * 1024) throw new Error('A exportação excede 8 MB. Reduza as imagens antes de exportar.');
  if (!['application/json','image/png','image/jpeg','image/webp'].includes(blob.type)) throw new Error('Tipo de exportação não permitido.');
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const name = filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100) || 'rosalie-dados.json';
  const path = `exports/${crypto.randomUUID()}-${name}`;
  const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = () => reject(new Error('Não foi possível preparar o arquivo.')); reader.readAsDataURL(blob); });
  const file = await Filesystem.writeFile({ path, data, directory: Directory.Cache, recursive: true });
  try { await Share.share({ title: 'Exportar do Rosalie', files: [file.uri], dialogTitle: 'Salvar ou compartilhar o arquivo' }); }
  finally { window.setTimeout(() => { void Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => {}); }, 5 * 60 * 1000); }
}

export function isNativeMobile() { return Capacitor.isNativePlatform(); }
