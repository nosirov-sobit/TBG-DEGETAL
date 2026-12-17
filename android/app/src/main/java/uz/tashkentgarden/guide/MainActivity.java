package uz.tashkentgarden.guide;

import android.Manifest;
import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.util.Collections;
import java.util.regex.Pattern;

/** A visitor guide served exclusively from the signed package. */
public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String HOME = ORIGIN + "/assets/index.html";
    private static final String POLICY = ORIGIN + "/assets/privacy.html";
    private static final String CONTACT = "mailto:nsobitjon@mail.ru";
    private static final String CATALOG = "https://nosirov-sobit.github.io/TBG-DEGETAL/katalog.html";
    private static final String ATTRIBUTION = "https://www.openstreetmap.org/copyright";
    private static final Pattern ASSET = Pattern.compile("/assets/[a-zA-Z0-9][a-zA-Z0-9._-]*");
    private static final int LOCATION = 81;
    private WebView web;
    private Runnable unregisterBack;
    private boolean visible, askingLocation, handlingBack;
    private String pendingOrigin;
    private GeolocationPermissions.Callback pendingLocation;

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.WHITE);
        web = new WebView(this);
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) installInsets(frame);
        if (Build.VERSION.SDK_INT >= 33) unregisterBack = listenForBack();

        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(true);
        CookieManager.getInstance().setAcceptCookie(false);
        web.setWebViewClient(new LocalPages());
        web.setWebChromeClient(new LocationClient());
        web.loadUrl(HOME);
    }

    // Android 16 enforces edge-to-edge. Older versions below 30 fit the window by default.
    @TargetApi(30)
    private void installInsets(FrameLayout frame) {
        Window window = getWindow();
        window.setDecorFitsSystemWindows(false);
        if (Build.VERSION.SDK_INT < 35) {
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
        }
        int darkIcons = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        WindowInsetsController controller = window.getInsetsController();
        if (controller != null) controller.setSystemBarsAppearance(darkIcons, darkIcons);
        frame.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            return WindowInsets.CONSUMED;
        });
        frame.requestApplyInsets();
    }

    private static boolean page(String url, String expected) {
        return url != null && (url.equals(expected) || url.startsWith(expected + "#"));
    }

    private final class LocalPages extends WebViewClient {
        private final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(getApplicationContext()))
                .build();

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getEncodedPath();
            if ("GET".equals(request.getMethod()) && "https".equals(uri.getScheme())
                    && "appassets.androidplatform.net".equals(uri.getEncodedAuthority())
                    && path != null && ASSET.matcher(path).matches()
                    && (!request.isForMainFrame() || page(uri.toString(), HOME) || page(uri.toString(), POLICY))) {
                WebResourceResponse result = loader.shouldInterceptRequest(uri);
                if (result != null) return result;
            }
            // A null response would delegate to the network stack.
            return new WebResourceResponse("text/plain", "utf-8", 403, "Forbidden",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (!request.isForMainFrame() || !"GET".equals(request.getMethod())) return true;
            String url = request.getUrl().toString();
            if (page(url, HOME) || page(url, POLICY)) {
                finishLocation(false);
                return false;
            }
            if (visible && request.hasGesture() && !request.isRedirect()
                    && (CONTACT.equals(url) || page(url, CATALOG) || ATTRIBUTION.equals(url))) {
                Intent intent = new Intent(CONTACT.equals(url) ? Intent.ACTION_SENDTO : Intent.ACTION_VIEW,
                        request.getUrl());
                try {
                    startActivity(intent);
                } catch (ActivityNotFoundException | SecurityException unavailable) {
                    Toast.makeText(MainActivity.this, url, Toast.LENGTH_LONG).show();
                }
            }
            return true;
        }
    }

    private boolean locationGranted() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private final class LocationClient extends WebChromeClient {
        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
            // Only the packaged navigator uses geolocation, after a tap on "My location".
            if (!visible || askingLocation || !page(web.getUrl(), HOME)
                    || !(ORIGIN.equals(origin) || (ORIGIN + "/").equals(origin))) {
                callback.invoke(origin, false, false);
                return;
            }
            if (locationGranted()) {
                callback.invoke(origin, true, false);
                return;
            }
            pendingOrigin = origin;
            pendingLocation = callback;
            askingLocation = true;
            requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION,
                    Manifest.permission.ACCESS_FINE_LOCATION}, LOCATION);
        }

        @Override
        public void onGeolocationPermissionsHidePrompt() {
            // Chromium has cancelled the request. Ignore any late Android dialog result.
            pendingOrigin = null;
            pendingLocation = null;
        }
    }

    private void finishLocation(boolean granted) {
        GeolocationPermissions.Callback cb = pendingLocation;
        String origin = pendingOrigin;
        pendingOrigin = null;
        pendingLocation = null;
        if (cb != null) cb.invoke(origin, granted && visible && page(web.getUrl(), HOME), false);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == LOCATION) {
            askingLocation = false;
            finishLocation(results.length > 0 && locationGranted());
        }
    }

    @TargetApi(33)
    private Runnable listenForBack() {
        OnBackInvokedDispatcher dispatcher = getOnBackInvokedDispatcher();
        OnBackInvokedCallback listener = this::goBack;
        dispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, listener);
        return () -> dispatcher.unregisterOnBackInvokedCallback(listener);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        goBack();
    }

    private void goBack() {
        if (handlingBack || !visible) return;
        handlingBack = true;
        web.evaluateJavascript("typeof window.gardenBack === 'function' && window.gardenBack()", value -> {
            handlingBack = false;
            if (!visible || isFinishing() || isDestroyed() || "true".equals(value)) return;
            if (page(web.getUrl(), POLICY)) web.loadUrl(HOME);
            else finish();
        });
    }

    @Override
    protected void onStart() {
        super.onStart();
        visible = true;
        web.onResume();
    }

    @Override
    protected void onStop() {
        visible = false;
        finishLocation(false);
        web.evaluateJavascript("if (typeof window.gardenClearLocation === 'function') window.gardenClearLocation()", null);
        web.onPause();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        visible = false;
        if (unregisterBack != null) unregisterBack.run();
        finishLocation(false);
        ((FrameLayout) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
