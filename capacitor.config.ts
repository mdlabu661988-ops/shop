import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.deshishop.manager',
  appName: 'Shop Management System',
  webDir: 'dist',
  server: {
    url: process.env.CAPACITOR_SERVER_URL || 'https://ais-dev-mgwrycx2wgkzd3mvfxwi3j-6988355982.asia-southeast1.run.app',
    androidScheme: 'https',
    errorPath: 'offline.html',
    allowNavigation: [
      'ais-dev-mgwrycx2wgkzd3mvfxwi3j-6988355982.asia-southeast1.run.app',
      'ais-pre-mgwrycx2wgkzd3mvfxwi3j-6988355982.asia-southeast1.run.app',
      '*.asia-southeast1.run.app',
      'aistudio.google.com',
      'accounts.google.com',
      '*.google.com',
      '*.gstatic.com',
      '*.googleusercontent.com'
    ]
  }
};

export default config;
