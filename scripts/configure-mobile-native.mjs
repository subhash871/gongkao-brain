#!/usr/bin/env node
/**
 * 考公智脑 · 原生移动端工程深度定制脚本（Android / iOS）
 *
 * 在 `npx cap add <platform> && npx cap sync <platform>` 之后执行：
 * - Android:
 *   1. 彻底禁用 WebView 原生弹性越界拉伸（OVER_SCROLL_NEVER），根治上拉下翻露白边；
 *   2. 启用真正全屏 Edge-to-Edge（transparent StatusBar + NavigationBar，禁用系统对比度遮罩，适配挖孔/刘海屏）；
 *   3. 实时将真实系统栏与挖孔安全区 Insets 注入 CSS `--native-safe-*` 变量，既零白边又不遮挡顶底栏；
 *   4. 暴露 `__GONGKAO_NATIVE_UI__` 桥接，浅色纸感 (#F7F5F0) 与深夜作战 (#0E1116) 毫秒级同步原生窗口/WebView/系统栏图标色；
 *   5. 配置昼夜 colors/styles、明文网络权限与品牌图标。
 * - iOS:
 *   1. 使用自定义 `GongKaoBridgeViewController` 彻底关闭 WKWebView 弹性回弹与自动安全区留白（contentInsetAdjustmentBehavior = .never）；
 *   2. 注入 `gongkaoNativeTheme` WKScriptMessageHandler，实时同步原生 Window/WebView/ScrollView 底色与状态栏图标色；
 *   3. 配置 ATS、本地网络描述、LaunchScreen 与 AppIcon。
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const target = (process.argv[2] || process.env.CAPACITOR_PLATFORM_NAME || "all").toLowerCase();

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function findFiles(dir, matcher, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findFiles(full, matcher, results);
    } else if (matcher(full, entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function configureAndroid() {
  const androidRoot = path.join(ROOT, "android");
  if (!fs.existsSync(androidRoot)) {
    throw new Error("android/ directory not found. Run `npx cap add android` first.");
  }

  // 1. AndroidManifest.xml: cleartext + adjustResize
  const manifestPath = path.join(androidRoot, "app/src/main/AndroidManifest.xml");
  if (fs.existsSync(manifestPath)) {
    let txt = fs.readFileSync(manifestPath, "utf8");
    if (!txt.includes("android:usesCleartextTraffic")) {
      txt = txt.replace("<application", '<application\n        android:usesCleartextTraffic="true"');
    }
    if (!txt.includes("android:windowSoftInputMode")) {
      txt = txt.replace(
        'android:name=".MainActivity"',
        'android:name=".MainActivity"\n            android:windowSoftInputMode="adjustResize"'
      );
    }
    fs.writeFileSync(manifestPath, txt, "utf8");
  }

  // 2. Brand icons
  const resDir = path.join(androidRoot, "app/src/main/res");
  const iconSrc = path.join(ROOT, "public/icons/icon-512.png");
  if (fs.existsSync(iconSrc) && fs.existsSync(resDir)) {
    const mipmapIcons = findFiles(
      resDir,
      (full, name) => /mipmap-/.test(full) && /^ic_launcher.*\.png$/.test(name)
    );
    for (const iconTarget of mipmapIcons) {
      fs.copyFileSync(iconSrc, iconTarget);
    }
    const bgXml = path.join(resDir, "values/ic_launcher_background.xml");
    if (fs.existsSync(bgXml)) {
      fs.writeFileSync(
        bgXml,
        '<?xml version="1.0" encoding="utf-8"?>\n' +
          "<resources>\n" +
          '    <color name="ic_launcher_background">#0F5C5C</color>\n' +
          "</resources>\n",
        "utf8"
      );
    }
  }

  // 3. Day & Night canvas colors + styles (eliminates white window flash & edge-to-edge white bars)
  const valuesDir = path.join(resDir, "values");
  const valuesNightDir = path.join(resDir, "values-night");
  ensureDir(valuesDir);
  ensureDir(valuesNightDir);

  fs.writeFileSync(
    path.join(valuesDir, "colors.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#0F5C5C</color>
    <color name="colorPrimaryDark">#0B4444</color>
    <color name="colorAccent">#0F5C5C</color>
    <color name="app_canvas_bg">#F7F5F0</color>
</resources>
`,
    "utf8"
  );

  fs.writeFileSync(
    path.join(valuesNightDir, "colors.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#79BDB0</color>
    <color name="colorPrimaryDark">#0E1116</color>
    <color name="colorAccent">#79BDB0</color>
    <color name="app_canvas_bg">#0E1116</color>
</resources>
`,
    "utf8"
  );

  fs.writeFileSync(
    path.join(valuesDir, "styles.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
        <item name="android:windowBackground">@color/app_canvas_bg</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/app_canvas_bg</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:windowBackground">@color/app_canvas_bg</item>
        <item name="windowSplashScreenBackground">@color/app_canvas_bg</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
`,
    "utf8"
  );

  // 4. Enhanced MainActivity.java: disable overscroll white stretch, true edge-to-edge, live theme & safe-area sync
  const javaRoot = path.join(androidRoot, "app/src/main/java");
  const mainActivities = findFiles(javaRoot, (_, name) => name === "MainActivity.java");
  if (!mainActivities.length) {
    throw new Error("MainActivity.java not found under android/app/src/main/java");
  }
  const mainActivityPath = mainActivities[0];
  const prevJava = fs.readFileSync(mainActivityPath, "utf8");
  const pkgMatch = prevJava.match(/^\s*package\s+([a-zA-Z0-9_.]+)\s*;/m);
  const packageName = pkgMatch ? pkgMatch[1] : "com.gongkaobrain.app";

  const mainActivitySource = `package ${packageName};

import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewParent;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    private int insetTopDp = 0;
    private int insetRightDp = 0;
    private int insetBottomDp = 0;
    private int insetLeftDp = 0;
    private boolean currentDark = false;
    private String currentBgHex = "#F7F5F0";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        int nightModeFlags = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        currentDark = (nightModeFlags == Configuration.UI_MODE_NIGHT_YES);
        currentBgHex = currentDark ? "#0E1116" : "#F7F5F0";

        configureImmersiveWindow();
        configureWebView();
        applyNativeTheme(currentDark, currentBgHex);
    }

    @Override
    public void onResume() {
        super.onResume();
        applyNativeTheme(currentDark, currentBgHex);
        pushSafeAreaInsetsToWebView();
    }

    @SuppressWarnings("deprecation")
    private void configureImmersiveWindow() {
        Window window = getWindow();
        if (window == null) return;

        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(lp);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(false);
            window.setStatusBarContrastEnforced(false);
        }

        View decorView = window.getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(decorView, (view, windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            float density = getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 1f;
            insetTopDp = Math.round(bars.top / density);
            insetRightDp = Math.round(bars.right / density);
            insetBottomDp = Math.round(bars.bottom / density);
            insetLeftDp = Math.round(bars.left / density);
            pushSafeAreaInsetsToWebView();
            return windowInsets;
        });
        ViewCompat.requestApplyInsets(decorView);
    }

    private void configureWebView() {
        Bridge bridge = getBridge();
        if (bridge == null) return;

        WebView webView = bridge.getWebView();
        if (webView == null) return;

        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.addJavascriptInterface(new NativeUiBridge(), "__GONGKAO_NATIVE_UI__");

        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView view) {
                view.setOverScrollMode(View.OVER_SCROLL_NEVER);
                pushSafeAreaInsetsToWebView();
            }
        });
    }

    private void applyNativeTheme(boolean isDark, String bgHex) {
        currentDark = isDark;
        currentBgHex = (bgHex != null && !bgHex.isEmpty()) ? bgHex : (isDark ? "#0E1116" : "#F7F5F0");

        int parsedColor;
        try {
            parsedColor = Color.parseColor(currentBgHex);
        } catch (IllegalArgumentException ignored) {
            parsedColor = Color.parseColor(isDark ? "#0E1116" : "#F7F5F0");
        }

        final int bgColor = parsedColor;
        runOnUiThread(() -> {
            Window window = getWindow();
            if (window != null) {
                window.setBackgroundDrawable(new ColorDrawable(bgColor));
                View decorView = window.getDecorView();
                decorView.setBackgroundColor(bgColor);

                View contentView = findViewById(android.R.id.content);
                if (contentView != null) {
                    contentView.setBackgroundColor(bgColor);
                }

                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
                if (controller != null) {
                    controller.setAppearanceLightStatusBars(!isDark);
                    controller.setAppearanceLightNavigationBars(!isDark);
                }
            }

            Bridge bridge = getBridge();
            WebView webView = bridge != null ? bridge.getWebView() : null;
            if (webView != null) {
                webView.setBackgroundColor(bgColor);
                webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
                ViewParent parent = webView.getParent();
                if (parent instanceof View) {
                    ((View) parent).setBackgroundColor(bgColor);
                }
            }
        });
    }

    private void pushSafeAreaInsetsToWebView() {
        final String js =
            "try{var r=document.documentElement.style;" +
            "r.setProperty('--native-safe-top','" + insetTopDp + "px');" +
            "r.setProperty('--native-safe-right','" + insetRightDp + "px');" +
            "r.setProperty('--native-safe-bottom','" + insetBottomDp + "px');" +
            "r.setProperty('--native-safe-left','" + insetLeftDp + "px');" +
            "}catch(e){}";
        runOnUiThread(() -> {
            Bridge bridge = getBridge();
            WebView webView = bridge != null ? bridge.getWebView() : null;
            if (webView != null) {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    private final class NativeUiBridge {
        @JavascriptInterface
        public void setSystemTheme(String theme, String bgHex) {
            boolean isDark = "dark".equalsIgnoreCase(theme);
            applyNativeTheme(isDark, bgHex);
        }

        @JavascriptInterface
        public void requestInsets() {
            pushSafeAreaInsetsToWebView();
        }
    }
}
`;

  fs.writeFileSync(mainActivityPath, mainActivitySource, "utf8");
  console.log(`[mobile-native] Android configured: ${path.relative(ROOT, mainActivityPath)}`);
}

function configureIos() {
  const iosAppDir = path.join(ROOT, "ios/App/App");
  if (!fs.existsSync(iosAppDir)) {
    throw new Error("ios/App/App directory not found. Run `npx cap add ios` first.");
  }

  // 1. Info.plist permissions (macOS PlistBuddy when available)
  const plistPath = path.join(iosAppDir, "Info.plist");
  if (process.platform === "darwin" && fs.existsSync(plistPath)) {
    const pb = "/usr/libexec/PlistBuddy";
    const runPb = (cmd) => {
      try {
        execFileSync(pb, ["-c", cmd, plistPath], { stdio: "ignore" });
      } catch {
        // Ignore missing keys on delete/add
      }
    };
    runPb("Add :NSAppTransportSecurity dict");
    runPb("Delete :NSAppTransportSecurity:NSAllowsArbitraryLoads");
    runPb("Add :NSAppTransportSecurity:NSAllowsArbitraryLoads bool true");
    runPb("Delete :NSAppTransportSecurity:NSAllowsLocalNetworking");
    runPb("Add :NSAppTransportSecurity:NSAllowsLocalNetworking bool true");
    runPb("Delete :NSLocalNetworkUsageDescription");
    runPb("Add :NSLocalNetworkUsageDescription string 考公智脑可选用于局域网同步或自建模型连接。");

    const iconSrc = path.join(ROOT, "public/icons/icon-512.png");
    const iconDst = path.join(iosAppDir, "Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png");
    if (fs.existsSync(iconSrc) && fs.existsSync(path.dirname(iconDst))) {
      execFileSync("sips", ["-z", "1024", "1024", iconSrc, "--out", iconDst], { stdio: "ignore" });
    }
  }

  // 2. Main.storyboard -> point root controller to GongKaoBridgeViewController
  const storyboardPath = path.join(iosAppDir, "Base.lproj/Main.storyboard");
  if (fs.existsSync(storyboardPath)) {
    let sb = fs.readFileSync(storyboardPath, "utf8");
    sb = sb.replace(
      'customClass="CAPBridgeViewController" customModule="Capacitor"',
      'customClass="GongKaoBridgeViewController" customModule="App"'
    );
    fs.writeFileSync(storyboardPath, sb, "utf8");
  }

  // 3. LaunchScreen.storyboard -> warm paper background instead of harsh pure white
  const launchPath = path.join(iosAppDir, "Base.lproj/LaunchScreen.storyboard");
  if (fs.existsSync(launchPath)) {
    let lsb = fs.readFileSync(launchPath, "utf8");
    lsb = lsb.replace(
      '<color key="backgroundColor" systemColor="systemBackgroundColor"/>',
      '<color key="backgroundColor" red="0.96862745098039216" green="0.96078431372549022" blue="0.94117647058823528" alpha="1" colorSpace="custom" customColorSpace="sRGB"/>'
    );
    fs.writeFileSync(launchPath, lsb, "utf8");
  }

  // 4. AppDelegate.swift + GongKaoBridgeViewController (zero Xcode project.pbxproj changes required)
  const appDelegatePath = path.join(iosAppDir, "AppDelegate.swift");
  const appDelegateSource = `import UIKit
import Capacitor
import WebKit

private final class GongKaoWeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
    private weak var delegate: GongKaoBridgeViewController?

    init(delegate: GongKaoBridgeViewController) {
        self.delegate = delegate
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        delegate?.handleNativeTheme(body: message.body)
    }
}

@objc(GongKaoBridgeViewController)
class GongKaoBridgeViewController: CAPBridgeViewController {

    private static let messageName = "gongkaoNativeTheme"
    private var currentIsDark: Bool = false

    override open func capacitorDidLoad() {
        super.capacitorDidLoad()
        configureScrollAndSurface()
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: Self.messageName)
        webView?.configuration.userContentController.add(
            GongKaoWeakScriptMessageHandler(delegate: self),
            name: Self.messageName
        )
        let isSystemDark = traitCollection.userInterfaceStyle == .dark
        applySurfaceTheme(isDark: isSystemDark, hex: isSystemDark ? "#0E1116" : "#F7F5F0")
    }

    override open func viewDidLoad() {
        super.viewDidLoad()
        configureScrollAndSurface()
    }

    deinit {
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: Self.messageName)
    }

    private func configureScrollAndSurface() {
        guard let wv = webView else { return }
        wv.isOpaque = false
        wv.scrollView.bounces = false
        wv.scrollView.alwaysBounceVertical = false
        wv.scrollView.alwaysBounceHorizontal = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.scrollView.showsVerticalScrollIndicator = false
        wv.scrollView.showsHorizontalScrollIndicator = false
    }

    func handleNativeTheme(body: Any) {
        guard let dict = body as? [String: Any] else { return }
        let theme = (dict["theme"] as? String) ?? "paper"
        let isDark = theme.lowercased() == "dark"
        let hex = (dict["color"] as? String) ?? (isDark ? "#0E1116" : "#F7F5F0")
        applySurfaceTheme(isDark: isDark, hex: hex)
    }

    private func applySurfaceTheme(isDark: Bool, hex: String) {
        currentIsDark = isDark
        let color = Self.colorFromHex(hex) ?? (isDark
            ? UIColor(red: 14/255.0, green: 17/255.0, blue: 22/255.0, alpha: 1.0)
            : UIColor(red: 247/255.0, green: 245/255.0, blue: 240/255.0, alpha: 1.0))

        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.view.backgroundColor = color
            self.view.window?.backgroundColor = color
            self.webView?.backgroundColor = color
            self.webView?.scrollView.backgroundColor = color
            if #available(iOS 13.0, *) {
                self.setStatusBarStyle(self.currentIsDark ? .lightContent : .darkContent)
            } else {
                self.setStatusBarStyle(self.currentIsDark ? .lightContent : .default)
            }
        }
    }

    private static func colorFromHex(_ raw: String) -> UIColor? {
        var hex = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if hex.hasPrefix("#") { hex.removeFirst() }
        guard hex.count == 6, let value = UInt64(hex, radix: 16) else { return nil }
        let r = CGFloat((value >> 16) & 0xFF) / 255.0
        let g = CGFloat((value >> 8) & 0xFF) / 255.0
        let b = CGFloat(value & 0xFF) / 255.0
        return UIColor(red: r, green: g, blue: b, alpha: 1.0)
    }
}

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {}
    func applicationDidEnterBackground(_ application: UIApplication) {}
    func applicationWillEnterForeground(_ application: UIApplication) {}
    func applicationDidBecomeActive(_ application: UIApplication) {}
    func applicationWillTerminate(_ application: UIApplication) {}

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }
}
`;

  fs.writeFileSync(appDelegatePath, appDelegateSource, "utf8");
  console.log(`[mobile-native] iOS configured: ${path.relative(ROOT, appDelegatePath)}`);
}

if (target === "android") {
  configureAndroid();
} else if (target === "ios") {
  configureIos();
} else if (target === "all") {
  if (fs.existsSync(path.join(ROOT, "android"))) configureAndroid();
  if (fs.existsSync(path.join(ROOT, "ios/App/App"))) configureIos();
} else {
  console.error(`Usage: node scripts/configure-mobile-native.mjs [android|ios|all]`);
  process.exit(1);
}
