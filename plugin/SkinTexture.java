package id.mawi;

import java.util.Locale;
import java.util.regex.Pattern;

final class SkinTexture {
    // Only a texture ID goes into the queue, never a URL or a signed profile.
    private static final Pattern TEXTURE=Pattern.compile(
        "(?:https?://textures[.]minecraft[.]net/texture/)?([a-f0-9]{32,64})",
        Pattern.CASE_INSENSITIVE);

    static String id(String input) {
        if(input==null || input.length()>128) return null;
        var match=TEXTURE.matcher(input.trim());
        return match.matches()?match.group(1).toLowerCase(Locale.ROOT):null;
    }
}
