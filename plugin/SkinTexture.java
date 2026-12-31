package id.mawi;

import java.util.Locale;
import java.util.regex.Pattern;

final class SkinTexture {
    // Only a texture ID goes into the queue, never a URL or a signed profile.
    private static final Pattern TEXTURE=Pattern.compile(
        "(?:https?://textures[.]minecraft[.]net/texture/)?([a-f0-9]{32,64})",
        Pattern.CASE_INSENSITIVE);

    static String fromProperty(String encoded) {
        if(encoded==null || encoded.length()>16384) return null;
        try {
            String json=new String(java.util.Base64.getDecoder().decode(encoded),java.nio.charset.StandardCharsets.UTF_8);
            var textures=com.google.gson.JsonParser.parseString(json).getAsJsonObject().getAsJsonObject("textures");
            return id(textures.getAsJsonObject("SKIN").get("url").getAsString());
        } catch(RuntimeException ignored) { return null; }
    }

    static String id(String input) {
        if(input==null || input.length()>128) return null;
        var match=TEXTURE.matcher(input.trim());
        return match.matches()?match.group(1).toLowerCase(Locale.ROOT):null;
    }
}
