import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.arithmeticrush.app',
  appName: 'Arithmetic Rush',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#090b10',
      showSpinner: false
    }
  }
};

export default config;
