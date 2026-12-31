package id.mawi;

import java.util.*;
import java.util.function.Function;

/** Optional SkinsRestorer v15 storage API. No skin changes or remote skin creation. */
final class SavedSkins {
    static Function<UUID,String> connect() {
        try {
            String api="net.skinsrestorer.api.";
            Object provider=Class.forName(api+"SkinsRestorerProvider").getMethod("get").invoke(null);
            Object storage=Class.forName(api+"SkinsRestorer").getMethod("getPlayerStorage").invoke(provider);
            var saved=Class.forName(api+"storage.PlayerStorage").getMethod("getSkinOfPlayer",UUID.class);
            var value=Class.forName(api+"property.SkinProperty").getMethod("getValue");
            return id->{
                try {
                    var result=(Optional<?>)saved.invoke(storage,id);
                    if(result.isEmpty()) return null;
                    return SkinTexture.fromProperty((String)value.invoke(result.get()));
                } catch (ReflectiveOperationException | RuntimeException | LinkageError ignored) { return null; }
            };
        } catch(ReflectiveOperationException | RuntimeException | LinkageError ignored) { return null; }
    }

    // Called only by the background uploader. The journal owns the original row.
    static Map<String,Object> enrich(Map<String,Object> row,Function<UUID,String> lookup) {
        if(lookup==null || row.get("skin")!=null) return row;
        String hash=lookup.apply(UUID.fromString((String)row.get("id")));
        if(hash==null) return row;
        var copy=new LinkedHashMap<>(row);
        copy.put("skin",hash);
        return copy;
    }
}
