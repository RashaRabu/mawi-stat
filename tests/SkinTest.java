package id.mawi;
public class SkinTest {
    public static void main(String[] args) {
        var hash="0a1b".repeat(16);
        assert hash.equals(SkinTexture.id(" "+hash.toUpperCase()+" "));
        assert hash.equals(SkinTexture.id("http://textures.minecraft.net/texture/"+hash));
        assert hash.equals(SkinTexture.id("https://textures.minecraft.net/texture/"+hash));
        for(String s:new String[]{null,"","Error","%skinsrestorer_texture_id%","https://example.org/"+hash,
                "https://textures.minecraft.net.evil/texture/"+hash,hash+"abc",hash+"?x=1"})
            assert SkinTexture.id(s)==null;
        System.out.println("Skin texture checks passed");
    }
}
