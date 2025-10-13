// app.config.js

export default {
  name: "mobile",
  slug: "4kilogibigubae",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/image.png",
  scheme: "mobile",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  splash: {
    image: "./assets/images/image.png",
    resizeMode: "contain",
    backgroundColor: "#ffffff"
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.4kilogg.4kilogibigubae"
  },
  android: {
    // *** MODIFIED TO USE EAS SECRET/FALLBACK ***
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
    // *******************************************
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#ffffff"
    },
    edgeToEdgeEnabled: true,
    package: "com.gibigubae.mobile_app"
  },
  web: {
    bundler: "metro",
    output: "static",
    favicon: "./assets/images/favicon.png"
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    [
      "expo-notifications",
      {
        icon: "./assets/images/icon.png",
        color: "#ffffff",
        sounds: [],
        mode: "production"
      }
    ]
  ],
  experiments: {
    typedRoutes: true
  },
  extra: {
    router: {},
    eas: {
      projectId: "f7a6f87f-bd89-4f71-9924-92e937189f6f"
    }
  },
  owner: "4kilogg"
};