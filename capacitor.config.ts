import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.capesmaths.briques',
  appName: 'Briques CAPES Maths',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
