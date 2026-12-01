import type { CapacitorConfig } from '@capacitor/cli';
import config from './deployment/app-config.json';

const nativeConfig: CapacitorConfig = {
  appId: config.appId,
  appName: config.appName,
  webDir: 'dist-native',
  server: { androidScheme: 'https', cleartext: false },
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false },
  ios: { contentInset: 'automatic', preferredContentMode: 'mobile' },
};
export default nativeConfig;
