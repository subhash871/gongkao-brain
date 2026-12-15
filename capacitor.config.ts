/**
 * Capacitor 7 原生移动端配置文件（Android / iOS）
 *
 * 使用说明：
 * - 默认打包内置轻量连接壳 `mobile/shell`（首次打开引导配置局域网或云端考公智脑服务地址，随后自动毫秒直连）
 * - 如需将固定自部署/局域网地址编译进原生壳，可在执行 `npx cap sync` 前设置环境变量：
 *     CAPACITOR_SERVER_URL=https://your-gongkao-server.example.com
 *   或局域网调试：
 *     CAPACITOR_SERVER_URL=http://192.168.1.100:3000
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
  };
  ios?: {
    contentInset?: "automatic" | "scrollableAxes" | "never" | "always";
    scrollEnabled?: boolean;
    preferredContentMode?: "recommended" | "mobile" | "desktop";
    backgroundColor?: string;
    limitsNavigationsToAppBoundDomains?: boolean;
  };
  plugins?: {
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
  webDir: "mobile/shell",
  backgroundColor: "#F7F5F0",
  server: {
    // 允许连接家庭/宿舍局域网 HTTP 服务端（如 http://192.168.x.x:3000）
    cleartext: true,
    androidScheme: "http",
    allowNavigation: ["*"],
    ...(serverUrl ? { url: serverUrl } : {}),
  },
  android: {
    allowMixedContent: true,
    backgroundColor: "#F7F5F0",
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  ios: {
    contentInset: "automatic",
    scrollEnabled: true,
    preferredContentMode: "mobile",
    backgroundColor: "#F7F5F0",
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: "DARK",
      backgroundColor: "#1B3B6F",
    },
    SplashScreen: {
      launchShowDuration: 1000,
      launchAutoHide: true,
      backgroundColor: "#1B3B6F",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
  },
};

export default config;
