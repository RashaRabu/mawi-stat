package id.mawi;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.lang.reflect.Method;
import org.bukkit.*;
import org.bukkit.command.*;
import org.bukkit.entity.Player;
import org.bukkit.event.*;
import org.bukkit.event.player.PlayerQuitEvent;
import org.bukkit.plugin.java.JavaPlugin;
import com.google.gson.Gson;

public final class MawiStat extends JavaPlugin implements Listener {
    private Method parse;
    private final Map<UUID,Map<String,Object>> pending = new LinkedHashMap<>();
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();
    private String status = "Belum sync";
    private boolean sending;
    private PanelStore store;
    private boolean saving;
    private String sqlStatus="off";
    private final Map<UUID,Map<String,Object>> sqlQueue = new LinkedHashMap<>();
    public void onEnable() {
        saveDefaultConfig();
        try {
            if(getConfig().getBoolean("mysql.enabled")) {
                store=new PanelStore(getConfig());
                sqlStatus="menunggu sync";
            }
            parse = Class.forName("me.clip.placeholderapi.PlaceholderAPI")
                .getMethod("setPlaceholders", OfflinePlayer.class, String.class);
        } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); }
        getServer().getPluginManager().registerEvents(this,this);
        getServer().getScheduler().runTaskTimer(this,this::sync,600,6000);
    }
    private Object value(Player p,String key) {
        String token = getConfig().getString(key,"");
        if(token.isBlank()) return null;
        try {
            String raw = ((String)parse.invoke(null,p,token)).trim();
            if(raw.contains("%") || raw.length()>96) return null;
            if(key.equals("team") || key.equals("rank")) return raw;
            if(!raw.matches("-?[0-9]+([.][0-9]+)?")) return null;
            double n = Double.parseDouble(raw);
            if(Math.abs(n)>9007199254740991d || (n<0 && !key.equals("money"))) return null;
            if(key.equals("spawners") && n!=Math.floor(n)) return null;
            return n;
        } catch (ReflectiveOperationException | RuntimeException e) { return null; }
    }
    private Map<String,Object> read(Player p) {
        var row = new LinkedHashMap<String,Object>();
        row.put("id",p.getUniqueId().toString());
        row.put("name",p.getName());
        row.put("updated",System.currentTimeMillis());
        row.put("kills",p.getStatistic(Statistic.PLAYER_KILLS));
        row.put("deaths",p.getStatistic(Statistic.DEATHS));
        row.put("seconds",Integer.toUnsignedLong(p.getStatistic(Statistic.PLAY_ONE_MINUTE))/20);
        for(String k:List.of("rank","team","money","shards","spawners")) row.put(k,value(p,k));
        return row;
    }
    @EventHandler(priority=EventPriority.LOWEST)
    public void quit(PlayerQuitEvent event) {
        Player p=event.getPlayer();
        collect(p);
    }
    private void collect(Player p) {
        var row=read(p);
        if(store!=null) sqlQueue.put(p.getUniqueId(),row);
        if(!getConfig().getString("endpoint","").isBlank()) pending.put(p.getUniqueId(),row);
    }
    private void savePanel() {
        if(store==null || saving || sqlQueue.isEmpty()) return;
        saving=true;
        var batch=new LinkedHashMap<>(sqlQueue);
        getServer().getScheduler().runTaskAsynchronously(this,()->{
            String result="OK";
            try { store.save(batch.values()); }
            catch (java.sql.SQLException e) { result="SQL error "+e.getSQLState()+" / "+e.getErrorCode(); }
            catch (RuntimeException e) { result=e.getClass().getSimpleName(); }
            String message=result;
            if(isEnabled()) getServer().getScheduler().runTask(this,()->{
                saving=false;
                sqlStatus=message;
                if(message.equals("OK")) batch.forEach((id,row)->sqlQueue.remove(id,row));
                else getLogger().warning(message);
            });
        });
    }
    private void sync() {
        for(Player p:getServer().getOnlinePlayers()) collect(p);
        savePanel();
        send();
    }
    private void send() {
        if(sending || pending.isEmpty()) return;
        String url=getConfig().getString("endpoint","");
        String key=getConfig().getString("api-key","");
        if(!url.startsWith("https://") || key.length()<32) {
            status="Cek endpoint dan api-key";
            return;
        }
        var batch=new LinkedHashMap<UUID,Map<String,Object>>();
        pending.entrySet().stream().limit(40).forEach(e->batch.put(e.getKey(),e.getValue()));
        var request=HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(15))
            .header("Authorization","Bearer "+key).header("Content-Type","application/json")
            .POST(HttpRequest.BodyPublishers.ofString(new Gson().toJson(batch.values()))).build();
        sending=true;
        client.sendAsync(request,HttpResponse.BodyHandlers.discarding()).whenComplete((res,err)->{
            if(!isEnabled()) return;
            getServer().getScheduler().runTask(this,()->{
                sending=false;
                status=err==null?"HTTP "+res.statusCode():"Koneksi gagal";
                if(err==null && res.statusCode()==204) {
                    batch.forEach((id,row)->pending.remove(id,row));
                    send();
                } else getLogger().warning(status+" - coba lagi saat sync berikutnya");
            });
        });
    }
    public boolean onCommand(CommandSender sender,Command cmd,String label,String[] args) {
        if(args.length==2 && args[0].equalsIgnoreCase("check")) {
            Player p=getServer().getPlayerExact(args[1]);
            ((net.kyori.adventure.audience.Audience)sender).sendMessage(net.kyori.adventure.text.Component.text(p==null?"Player harus online":read(p).toString()));
        } else {
            if(args.length==1 && args[0].equalsIgnoreCase("sync")) sync();
            ((net.kyori.adventure.audience.Audience)sender).sendMessage(net.kyori.adventure.text.Component.text("MySQL "+sqlStatus+" ("+sqlQueue.size()+") | API "+status+" | antrean "+pending.size()+" | check <nama> / sync / status"));
        }
        return true;
    }
}
