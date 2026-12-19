package uz.tashkentgarden.guide;

/** Host-side checks of the same allowlist code compiled into the Android app. */
public final class NetworkPolicyTest {
    private static int checked;
    private static void request(boolean expected, String verb, String url, boolean main) {
        boolean actual = NetworkPolicy.allowsPublicRequest(verb, url, main);
        if (actual != expected) throw new AssertionError(verb + " " + url + " main=" + main);
        checked++;
    }
    private static void external(boolean expected, String url) {
        if (NetworkPolicy.allowsExternalLink(url) != expected) throw new AssertionError("External " + url);
        checked++;
    }
    public static void main(String[] args) {
        String origin = NetworkPolicy.API_ORIGIN;
        String plants = origin + "/rest/v1/rpc/tbg_public_plants_v1";
        String catalog = origin + "/rest/v1/rpc/tbg_public_catalog_v1";
        request(true, "POST", plants, false);
        request(true, "POST", catalog, false);
        request(true, "OPTIONS", plants, false);
        request(true, "OPTIONS", catalog, false);
        request(true, "GET", origin + "/storage/v1/object/public/plants/tree.jpg", false);
        request(false, "GET", origin + "/rest/v1/plants?select=id,name", false);
        request(false, "GET", plants, false);
        request(false, "OPTIONS", origin + "/rest/v1/plants", false);
        request(false, "POST", origin + "/rest/v1/rpc/public_plants", false);
        request(false, "POST", plants + "/more", false);
        request(false, "POST", plants + "?select=*", false);
        request(false, "POST", origin + "/rest/v1/rpc/tbg%5fpublic_plants_v1", false);
        request(false, "POST", origin + "/rest/v1/plants", false);
        request(false, "PATCH", origin + "/rest/v1/plants", false);
        request(false, "DELETE", origin + "/rest/v1/plants", false);
        request(false, "GET", origin + "/auth/v1/user", false);
        request(false, "GET", origin + "/storage/v1/object/private/tree.jpg", false);
        request(false, "POST", origin + "/storage/v1/object/public/plants/tree.jpg", false);
        request(false, "POST", plants, true);
        request(false, "POST", plants.replace("https:", "http:"), false);
        request(false, "POST", origin + ".example.org/rest/v1/rpc/tbg_public_plants_v1", false);
        request(false, "POST", "https://user@" + NetworkPolicy.API_HOST + "/rest/v1/rpc/tbg_public_plants_v1", false);
        request(false, "POST", origin + ":444/rest/v1/rpc/tbg_public_plants_v1", false);
        request(false, "GET", origin + "/storage/v1/object/public/../../auth/v1/user", false);
        request(false, "GET", origin + "/storage/v1/object/public/%2e%2e/auth", false);
        request(false, "POST", plants + "#fragment", false);
        request(false, "GET", origin + "/storage/v1/object/public/plants/tree.jpg?token=secret", false);
        request(false, "GET", origin + "/storage/v1/object/public/", false);
        request(false, "GET", "https://nosirov-sobit.github.io/TBG-DEGETAL/shared-config.json", false);
        request(false, null, origin + "/rest/v1/plants", false);
        request(false, "GET", null, false);
        external(true, "mailto:nsobitjon@mail.ru");
        external(true, "tel:+998901234567");
        external(true, "https://t.me/GardenContact");
        external(true, "https://t.me/123garden");
        external(false, "tel:+99890;12345");
        external(false, "tel:123");
        external(false, "https://t.me/GardenContact?start=automatic");
        external(false, "https://t.me.example.org/GardenContact");
        external(false, "https://t.me/share/url");
        external(false, "intent://call");
        external(false, "javascript:alert(1)");
        external(false, "mailto:someone@example.com");
        System.out.println("NetworkPolicy: " + checked + " checks passed");
    }
}
