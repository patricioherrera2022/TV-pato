package com.tvpato.tv.data

import android.net.Uri
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream

/**
 * Bloqueador de anuncios, popups, popunders y trackers para WebView (estilo Brave Shields).
 * Nunca bloquea streams de video (.m3u8, .ts, .mp4, .m4s, .webm, subtítulos).
 */
object AdBlocker {

    private val blockedDomains = setOf(
        "doubleclick.net",
        "googlesyndication.com",
        "googleadservices.com",
        "google-analytics.com",
        "googletagmanager.com",
        "adservice.google.com",
        "pagead2.googlesyndication.com",
        "adnxs.com",
        "popads.net",
        "popcash.net",
        "propellerads.com",
        "propu.sh",
        "monetag.com",
        "exoclick.com",
        "exosrv.com",
        "realsrv.com",
        "juicyads.com",
        "adsterra.com",
        "highperformanceformat.com",
        "highrevenuegate.com",
        "profitablegate.com",
        "profitablecpmrate.com",
        "topcreativeformat.com",
        "effectivegatecpm.com",
        "hilltopads.net",
        "clickadu.com",
        "acscdn.com",
        "acint.net",
        "dtscout.com",
        "trafficjunky.com",
        "trafficjunky.net",
        "taboola.com",
        "outbrain.com",
        "mgid.com",
        "revcontent.com",
        "adskeeper.com",
        "histats.com",
        "onclickalgo.com",
        "onclkds.com",
        "onclickperformance.com",
        "betterbannerscloud.com",
        "tsyndicate.com",
        "syndication.realsrv.com",
        "mc.yandex.ru",
        "pushwoosh.com",
        "onesignal.com",
        "izooto.com",
        "admaven.com",
        "ad-maven.com",
        "adspyglass.com",
        "a-ads.com",
        "bidvertiser.com",
        "chaturbate.com",
        "stripchat.com",
        "bongacams.com",
        "1xbet.com",
        "bet365.com",
        "betano.com",
        "melbet.com",
        "mostbet.com",
        "stake.com",
    )

    private val blockedPathKeywords = listOf(
        "/popunder",
        "/pop.js",
        "/popads",
        "/adserver",
        "/ads.js",
        "/advert",
        "/banner_ad",
        "/prebid",
        "/vast.xml",
        "/vpaid",
        "doubleclick",
        "googlesyndication",
        "popcash",
        "adsterra",
        "propeller",
    )

    private val safeMediaExtensions = listOf(
        ".m3u8",
        ".ts",
        ".mp4",
        ".m4s",
        ".webm",
        ".vtt",
        ".srt",
        ".aac",
        ".mp3",
    )

    fun isAdRequest(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        val lower = url.lowercase()

        // Never block actual video/audio/subtitle streams
        val pathOnly = lower.substringBefore('?')
        if (safeMediaExtensions.any { pathOnly.endsWith(it) }) return false

        val host = runCatching { Uri.parse(lower).host }.getOrNull().orEmpty()
        if (host.isNotBlank()) {
            if (blockedDomains.any { domain -> host == domain || host.endsWith(".$domain") }) {
                return true
            }
        }

        return blockedPathKeywords.any { lower.contains(it) }
    }

    fun isAllowedNavigation(targetUrl: String?, allowedHost: String?): Boolean {
        if (targetUrl.isNullOrBlank() || allowedHost.isNullOrBlank()) return false
        val lower = targetUrl.lowercase()
        if (lower.startsWith("about:") || lower.startsWith("javascript:") || lower.startsWith("blob:")) {
            return true
        }
        val targetHost = runCatching { Uri.parse(lower).host }.getOrNull().orEmpty()
        val baseHost = allowedHost.lowercase()
        return targetHost == baseHost || targetHost.endsWith(".$baseHost")
    }

    fun emptyResponse(): WebResourceResponse =
        WebResourceResponse("text/plain", "utf-8", ByteArrayInputStream(ByteArray(0)))

    /**
     * JS shield injected after page load to neutralize window.open popups
     * and remove invisible target="_blank" click-jacking overlays.
     */
    const val ANTI_POPUP_JS = """
        (function() {
            try {
                window.open = function() { return null; };
                document.addEventListener('click', function(e) {
                    var el = e.target;
                    while (el && el !== document.body) {
                        if (el.tagName === 'A' && el.getAttribute('target') === '_blank') {
                            e.preventDefault();
                            e.stopPropagation();
                            return false;
                        }
                        el = el.parentElement;
                    }
                }, true);
                var killOverlays = function() {
                    var links = document.querySelectorAll('a[target="_blank"], div[id*="ad"], iframe[src*="ads"], iframe[src*="doubleclick"]');
                    for (var i = 0; i < links.length; i++) {
                        var r = links[i].getBoundingClientRect();
                        if (links[i].tagName === 'IFRAME' || (r.width > window.innerWidth * 0.6 && r.height > window.innerHeight * 0.6)) {
                            links[i].style.display = 'none';
                            links[i].style.pointerEvents = 'none';
                        }
                    }
                };
                killOverlays();
                setInterval(killOverlays, 1500);
            } catch (e) {}
        })();
    """
}
