/**
 * Capacitor 7 原生独立移动端配置文件（Android APK / iOS IPA）
 *
 * 默认模式（100% 独立离线手机 App）：
 * - 直接打包 `npm run build:mobile` 生成的完整静态应用与内置真题/申论/岗位离线包（webDir: "out"）
 * - 零电脑、零服务器，飞行模式也能完整刷题、3D星河、FSRS、申论四维批改与智能选岗
 * - 启用 CapacitorHttp 原生网络通道，在手机内一键联网同步 15 万+ 全国岗位库或调用 BYOK 大模型零跨域障碍
 */

interface CapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  backgroundColor?: string;
  server?: {
    url?: string;
    cleartext?: boolean;
    androidScheme?: "http" | "https";
    iosScheme?: string;
    allowNavigation?: string[];
  };
  android?: {
    allowMixedContent?: boolean;
    backgroundColor?: string;
    captureInput?: boolean;
    webContentsDebuggingEnabled?: boolean;
    adjustMarginsForEdgeToEdge?: "auto" | "force" | "disable";
  };
  ios?: {
    contentInset?: "automatic" | "scrollableAxes" | "never" | "always";
    scrollEnabled?: boolean;
    preferredContentMode?: "recommended" | "mobile" | "desktop";
    backgroundColor?: string;
    limitsNavigationsToAppBoundDomains?: boolean;
  };
  plugins?: {
    CapacitorHttp?: {
      enabled?: boolean;
    };
    StatusBar?: {
      overlaysWebView?: boolean;
      style?: "DARK" | "LIGHT" | "DEFAULT";
      backgroundColor?: string;
    };
    SplashScreen?: {
      launchShowDuration?: number;
      launchAutoHide?: boolean;
      backgroundColor?: string;
      androidScaleType?: string;
      showSpinner?: boolean;
      splashFullScreen?: boolean;
      splashImmersive?: boolean;
    };
  };
}

const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: "com.gongkaobrain.app",
  appName: "考公智脑",
  webDir: "out",
  backgroundColor: "#F7F5F0",
  server: {
    cleartext: true,
    androidScheme: "https",
    allowNavigation: ["*"],
    ...(serverUrl ? { url: serverUrl } : {}),
  },
  android: {
    allowMixedContent: true,
    backgroundColor: "#F7F5F0",
    captureInput: true,
    webContentsDebuggingEnabled: false,
    adjustMarginsForEdgeToEdge: "disable",
  },
  ios: {
    contentInset: "never",
    scrollEnabled: true,
    preferredContentMode: "mobile",
    backgroundColor: "#F7F5F0",
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    StatusBar: {
      overlaysWebView: true,
      style: "LIGHT",
      backgroundColor: "#F7F5F0",
    },
    SplashScreen: {
      launchShowDuration: 600,
      launchAutoHide: true,
      backgroundColor: "#F7F5F0",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
  },
};

export default config;
