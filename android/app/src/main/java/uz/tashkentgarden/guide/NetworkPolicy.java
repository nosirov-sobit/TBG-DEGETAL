package uz.tashkentgarden.guide;

import java.net.URI;
import java.util.Locale;
import java.util.regex.Pattern;

/** Exact public-service allowlist. It does not replace backend row-level access rules. */
final class NetworkPolicy {
    static final String API_HOST = "kiravyopkjjtxqkioyes.supabase.co";
    static final String API_ORIGIN = "https://" + API_HOST;
    private static final String CONTACT = "mailto:nsobitjon@mail.ru";
    private static final String CATALOG = "https://nosirov-sobit.github.io/TBG-DEGETAL/katalog.html";
    private static final String ATTRIBUTION = "https://www.openstreetmap.org/copyright";
    private static final Pattern PHONE = Pattern.compile("tel:\\+?[0-9]{7,15}");
    private static final Pattern TELEGRAM = Pattern.compile("/[A-Za-z0-9_]{5,32}");

    private NetworkPolicy() {}

    static boolean allowsPublicRequest(String method, String url, boolean mainFrame) {
        if (mainFrame || method == null || url == null) return false;
        try {
            URI uri = URI.create(url);
            if (!"https".equals(uri.getScheme()) || !API_HOST.equals(uri.getRawAuthority())
                    || uri.getRawQuery() != null || uri.getRawFragment() != null) return false;
            String path = uri.getPath();
            if (path == null || path.indexOf('\\') >= 0 || path.indexOf('\0') >= 0) return false;
            for (String part : path.split("/")) if (part.equals(".") || part.equals("..")) return false;
            String verb = method.toUpperCase(Locale.ROOT);
            String rawPath = uri.getRawPath();
            boolean publicRpc = "/rest/v1/rpc/tbg_public_plants_v1".equals(rawPath)
                    || "/rest/v1/rpc/tbg_public_catalog_v1".equals(rawPath);
            // Only the two read-only public RPCs are used by the visitor client.
            // OPTIONS permits their browser CORS preflight for the apikey header.
            if ("POST".equals(verb) || "OPTIONS".equals(verb)) return publicRpc;
            return "GET".equals(verb) && rawPath.startsWith("/storage/v1/object/public/")
                    && rawPath.length() > "/storage/v1/object/public/".length();
        } catch (IllegalArgumentException invalid) {
            return false;
        }
    }

    static boolean allowsExternalLink(String url) {
        if (url == null) return false;
        if (CONTACT.equals(url) || ATTRIBUTION.equals(url) || CATALOG.equals(url)
                || url.startsWith(CATALOG + "#") || PHONE.matcher(url).matches()) return true;
        try {
            URI uri = URI.create(url);
            return "https".equals(uri.getScheme()) && "t.me".equals(uri.getRawAuthority())
                    && uri.getRawQuery() == null && uri.getRawFragment() == null
                    && uri.getRawPath() != null && TELEGRAM.matcher(uri.getRawPath()).matches();
        } catch (IllegalArgumentException invalid) {
            return false;
        }
    }
}
