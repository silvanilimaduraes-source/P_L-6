package com.plbit.remote;

import android.Manifest;
import android.app.Activity;
import android.os.Bundle;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private static final int REQ_CAMERA = 41;
    private static final String HOST =
        "ears-consolidated-vacations-novelty.trycloudflare.com";

    private WebView webView;
    private PermissionRequest pendingRequest;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.setWebViewClient(new WebViewClient());

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> {
                    if (!HOST.equals(request.getOrigin().getHost())) {
                        request.deny();
                        return;
                    }

                    boolean videoRequested = false;
                    for (String resource : request.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) {
                            videoRequested = true;
                        } else {
                            request.deny();
                            return;
                        }
                    }

                    if (!videoRequested) {
                        request.deny();
                        return;
                    }

                    if (checkSelfPermission(Manifest.permission.CAMERA)
                            == PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[]{
                            PermissionRequest.RESOURCE_VIDEO_CAPTURE
                        });
                    } else {
                        pendingRequest = request;
                        requestPermissions(
                            new String[]{Manifest.permission.CAMERA},
                            REQ_CAMERA
                        );
                    }
                });
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingRequest == request) {
                    pendingRequest = null;
                }
            }
        });

        webView.loadUrl("https://" + HOST + "/sender.html");
    }

    @Override
    public void onRequestPermissionsResult(
        int requestCode, String[] permissions, int[] results
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, results);

        if (requestCode == REQ_CAMERA && pendingRequest != null) {
            if (results.length > 0
                    && results[0] == PackageManager.PERMISSION_GRANTED) {
                pendingRequest.grant(new String[]{
                    PermissionRequest.RESOURCE_VIDEO_CAPTURE
                });
            } else {
                pendingRequest.deny();
            }
            pendingRequest = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
