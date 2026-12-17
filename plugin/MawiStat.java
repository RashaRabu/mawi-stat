package id.mawi;
import java.util.*;
import java.lang.reflect.Method;
import org.bukkit.*;
import org.bukkit.command.*;
import org.bukkit.entity.Player;
import org.bukkit.event.*;
import org.bukkit.event.player.PlayerQuitEvent;
import org.bukkit.plugin.java.JavaPlugin;


public final class MawiStat extends JavaPlugin implements Listener {
    private Method parse;
    private final Set<UUID> scan=new LinkedHashSet<>();
    private Outbox mysql,web;
    private int limit;
    public void onEnable() {
        saveDefaultConfig();
        var cfg=getConfig();
        limit=Math.max(1,Math.min(5,cfg.getInt("sync.players-per-tick",5)));
        int retry=Math.max(10,cfg.getInt("sync.retry-seconds",60));
        int playtime=Math.max(1,cfg.getInt("sync.playtime-only-seconds",900));
        long interval=20L*Math.max(30,cfg.getInt("sync.interval-seconds",300));
        try {
            parse = Class.forName("me.clip.placeholderapi.PlaceholderAPI")
                .getMethod("setPlaceholders", OfflinePlayer.class, String.class);
        } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); }
        var root=getDataFolder().toPath();
        if(cfg.getBoolean("mysql.enabled")) {
            String url="jdbc:mysql://"+cfg.getString("mysql.host")+":"+cfg.getInt("mysql.port")+"/"+
                cfg.getString("mysql.database")+"?connectTimeout=5000&socketTimeout=10000"+
                "&rewriteBatchedStatements=true&sslMode="+cfg.getString("mysql.ssl-mode","PREFERRED");
            var store=new PanelStore(url,cfg.getString("mysql.user"),cfg.getString("mysql.password"));
            mysql=new Outbox(root.resolve("mysql-queue.json"),store,playtime,retry,getLogger());
        }
        String endpoint=cfg.getString("endpoint","");
        if(!endpoint.isBlank()) {
            try {
                var sink=new WebSink(endpoint,cfg.getString("api-key",""));
                web=new Outbox(root.resolve("api-queue.json"),sink,playtime,retry,getLogger());
            } catch(IllegalArgumentException e) { getLogger().warning("API nonaktif. Cek endpoint HTTPS dan api-key."); }
        }
        getServer().getPluginManager().registerEvents(this,this);
        getServer().getScheduler().runTaskTimer(this,()->schedule(false),600,interval);
        getServer().getScheduler().runTaskTimer(this,this::scanTick,1,1);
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
        scan.remove(p.getUniqueId());
        if(mysql!=null || web!=null) collect(p,true);
    }
    private void collect(Player p,boolean flush) {
        var row=read(p);
        if(mysql!=null) mysql.offer(row,flush);
        if(web!=null) web.offer(row,flush);
    }
    private boolean manual;
    private void schedule(boolean flush) {
        if(mysql==null && web==null) return;
        if(flush) {
            if(mysql!=null) mysql.retryNow();
            if(web!=null) web.retryNow();
        }
        for(Player p:getServer().getOnlinePlayers()) scan.add(p.getUniqueId());
        manual|=flush;
    }
    private void scanTick() {
        if(scan.isEmpty()) { manual=false; return; }
        var it=scan.iterator();
        for(int i=0;i<limit && it.hasNext();i++) {
            UUID id=it.next();
            it.remove();
            Player p=getServer().getPlayer(id);
            if(p!=null && p.isOnline()) collect(p,manual);
        }
        if(scan.isEmpty()) manual=false;
    }
    public void onDisable() {
        if(mysql!=null) mysql.close();
        if(web!=null) web.close();
    }
    private String status(Outbox queue) {
        return queue==null?"off":queue.status();
    }
    public boolean onCommand(CommandSender sender,Command cmd,String label,String[] args) {
        if(args.length==2 && args[0].equalsIgnoreCase("check")) {
            Player p=getServer().getPlayerExact(args[1]);
            ((net.kyori.adventure.audience.Audience)sender).sendMessage(net.kyori.adventure.text.Component.text(p==null?"Player harus online":read(p).toString()));
        } else {
            if(args.length==1 && args[0].equalsIgnoreCase("sync")) schedule(true);
            ((net.kyori.adventure.audience.Audience)sender).sendMessage(net.kyori.adventure.text.Component.text("MySQL "+status(mysql)+" | API "+status(web)+" | scan "+scan.size()+" | check <nama> / sync / status"));
        }
        return true;
    }
}
