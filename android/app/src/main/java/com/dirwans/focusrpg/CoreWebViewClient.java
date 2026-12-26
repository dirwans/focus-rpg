package com.dirwans.focusrpg;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Serves the pages and assets packed into the APK (assets/core) straight from disk; anything else goes to the server. */
public class CoreWebViewClient extends BridgeWebViewClient {
    private final AssetManager assets;
    private final String host;

    public CoreWebViewClient(Bridge bridge) {
        super(bridge);
        this.assets = bridge.getContext().getAssets();
        this.host = Uri.parse(bridge.getAppUrl()).getHost();
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri url = request.getUrl();
        String path = url.getPath();
        if ("GET".equalsIgnoreCase(request.getMethod()) && host != null && host.equalsIgnoreCase(url.getHost()) && isBundled(path)) {
            String rel = path.startsWith("/") ? path.substring(1) : path;
            if (!rel.contains("..")) {
                try {
                    InputStream in = assets.open("core/" + rel);
                    Map<String, String> headers = new HashMap<>();
                    headers.put("Cache-Control", path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
                    headers.put("Access-Control-Allow-Origin", "*");
                    return new WebResourceResponse(mime(rel), null, 200, "OK", headers, in);
                } catch (FileNotFoundException e) {
                    // not bundled: let the web view fetch it from the server
                } catch (IOException e) {
                    // unreadable asset: fall back to the network as well
                }
            }
        }
        return super.shouldInterceptRequest(view, request);
    }

    private static boolean isBundled(String path) {
        if (path == null) return false;
        return path.equals("/arctron-city.html") || path.equals("/arctron-combat.html") || path.startsWith("/assets/");
    }

    private static String mime(String p) {
        String l = p.toLowerCase();
        if (l.endsWith(".html")) return "text/html";
        if (l.endsWith(".js")) return "text/javascript";
        if (l.endsWith(".css")) return "text/css";
        if (l.endsWith(".json")) return "application/json";
        if (l.endsWith(".webp")) return "image/webp";
        if (l.endsWith(".png")) return "image/png";
        if (l.endsWith(".jpg") || l.endsWith(".jpeg")) return "image/jpeg";
        if (l.endsWith(".svg")) return "image/svg+xml";
        if (l.endsWith(".glb")) return "model/gltf-binary";
        if (l.endsWith(".mp3")) return "audio/mpeg";
        if (l.endsWith(".wav")) return "audio/wav";
        if (l.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }
}
