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
        String data="{\"textures\":{\"SKIN\":{\"url\":\"http://textures.minecraft.net/texture/"+hash+"\"}}}";
        String encoded=java.util.Base64.getEncoder().encodeToString(data.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        assert hash.equals(SkinTexture.fromProperty(encoded));
        assert SkinTexture.fromProperty("not base64")==null;
        var row=new java.util.HashMap<String,Object>();
        row.put("id",java.util.UUID.randomUUID().toString());
        assert SavedSkins.connect()==null;
        assert SavedSkins.enrich(row,null)==row;
        assert SavedSkins.enrich(row,id->null)==row;
        assert hash.equals(SavedSkins.enrich(row,id->hash).get("skin"));
        assert !row.containsKey("skin");
        row.put("skin",hash);
        assert SavedSkins.enrich(row,id->{throw new AssertionError();})==row;
        System.out.println("Skin texture checks passed");
    }
}
