package id.mawi;

import com.google.gson.Gson;
import java.io.File;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import net.kyori.adventure.audience.Audience;
import net.kyori.adventure.text.Component;
import org.bukkit.command.CommandSender;
import org.bukkit.configuration.file.YamlConfiguration;
import org.bukkit.plugin.java.JavaPlugin;

/** Send only the public list, independently of the player stats queue. */
final class TopDonors {
    private final JavaPlugin plugin;
    private final URI url;
    private final String key;
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();
    private boolean busy;

    TopDonors(JavaPlugin plugin,String endpoint,String key) {
        this.plugin=plugin;
        this.key=key;
        // WebSink has already validated the HTTPS endpoint and key.
        url=URI.create(endpoint.split("[?#]",2)[0]+"?view=top-donatur");
    }

    private void reply(CommandSender sender,String text){
        if(sender==null)plugin.getLogger().info(text);
        else ((Audience)sender).sendMessage(Component.text(text));
    }

    void publish(CommandSender sender){
        if(busy){reply(sender,"Top Donatur masih diproses.");return;}
        busy=true;
        plugin.getServer().getScheduler().runTaskAsynchronously(plugin,()->{
            String result=upload();
            if(plugin.isEnabled())plugin.getServer().getScheduler().runTask(plugin,()->{
                busy=false;
                if(result!=null)reply(sender,result);
                else if(sender!=null)reply(sender,"Tambahkan top-donatur di config.yml.");
            });
        });
    }

    private String upload(){
        var cfg=new YamlConfiguration();
        try{
            cfg.load(new File(plugin.getDataFolder(),"config.yml"));
        }catch(Exception ex){return "Top Donatur gagal membaca config.yml. Periksa YAML.";}
        // Old installations without this key must not clear an existing list.
        if(!cfg.contains("top-donatur"))return null;
        List<?> entries=cfg.getList("top-donatur");
        if(entries==null)return "top-donatur harus berupa daftar nama. Gunakan [] untuk mengosongkan.";
        var names=new ArrayList<String>();
        var seen=new HashSet<String>();
        for(Object value:entries){
            if(!(value instanceof String raw)||raw.isBlank()||raw.trim().length()>64)
                return "Nama Top Donatur tidak valid. Gunakan tanda kutip di setiap nickname.";
            String name=raw.trim();
            if(!seen.add(name.toLowerCase(Locale.ROOT)))return "Nama Top Donatur duplikat. Periksa config.yml.";
            names.add(name);
        }
        try{
            var request=HttpRequest.newBuilder(url).timeout(Duration.ofSeconds(15))
                .header("Authorization","Bearer "+key).header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString(new Gson().toJson(names))).build();
            int status=client.send(request,HttpResponse.BodyHandlers.discarding()).statusCode();
            if(status==204)return "Top Donatur tersimpan ("+names.size()+" nama). Hanya profil yang sudah tersinkron dan unik yang tampil.";
            if(status==401)return "Cek api-key MawiStat.";
            return "Top Donatur ditolak API (HTTP "+status+"). Cek nama dan versi Worker.";
        }catch(InterruptedException ex){Thread.currentThread().interrupt();}
        catch(java.io.IOException|IllegalArgumentException ex){ /* Do not log credentials. */ }
        return "Top Donatur belum terkonfirmasi. Coba /mawistat topdonatur lagi.";
    }
}
