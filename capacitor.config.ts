import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.tvpato.app",
  appName: "TV Pato",
  webDir: "capacitor-web",
  backgroundColor: "#060911",
  server: {
    url: "https://patotvvv-lyart.vercel.app",
    cleartext: true,
    androidScheme: "https",
    allowNavigation: [
      "patotvvv-lyart.vercel.app",
      "*.vercel.app",
      "*.youtube.com",
      "*.youtu.be",
      "*.googlevideo.com",
    ],
  },
  android: {
    allowMixedContent: true,
    backgroundColor: "#060911",
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
