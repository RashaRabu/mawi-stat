package id.mawi;
import java.util.*;
import java.lang.reflect.Method;
import org.bukkit.*;
import org.bukkit.command.*;
import org.bukkit.entity.Player;
import org.bukkit.event.*;
import org.bukkit.event.player.PlayerQuitEvent;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.event.entity.PlayerDeathEvent;
import org.bukkit.persistence.PersistentDataType;
import org.bukkit.plugin.java.JavaPlugin;


public final class MawiStat extends JavaPlugin implements Listener, ScanPlan.Reader {
    private Method parse, isBedrock;
    private Object floodgate;
    private String prefix;
    private static final java.time.ZoneId WIB=java.time.ZoneId.of("Asia/Jakarta");
    private static final java.util.regex.Pattern NUMBER=java.util.regex.Pattern.compile("-?[0-9]+([.][0-9]+)?");
    private final Map<String,String> tokens=new LinkedHashMap<>();
    private ScanPlan scan;
    private boolean paused;
    private Player reading;
    private NamespacedKey streakKey,bestKey;
    private Outbox mysql,web;
    private TopDonors topDonors;
    private WebSink groupSink;
    private final java.util.concurrent.atomic.AtomicBoolean checkingGroups=new java.util.concurrent.atomic.AtomicBoolean();
    private volatile List<String> syncedGroups;
    private volatile String groupStatus="off";

    public void onEnable() {
        saveDefaultConfig();
        streakKey=new NamespacedKey(this,"streak");
        bestKey=new NamespacedKey(this,"best_streak");
        var cfg=getConfig();
        for(String key:List.of("rank","team","money","shards","spawners","votes","monthlyVotes")) {
            String token=cfg.getString(key,"");
            if(key.equals("shards") && token.equalsIgnoreCase(ShardBalance.LEGACY)) token=ShardBalance.RAW;
            if(!token.isBlank()) tokens.put(key,token);
        }
        // SkinsRestorer exposes the active skin via its built-in PAPI expansion.
        // Keep this in the normal scan budget, never query an offline player.
        if(getServer().getPluginManager().isPluginEnabled("SkinsRestorer"))
            tokens.put("skin","%skinsrestorer_texture_id%");
        prefix=cfg.getString("bedrock-prefix","").trim();
        if(getServer().getPluginManager().isPluginEnabled("floodgate")) {
            try {
                Class<?> api=Class.forName("org.geysermc.floodgate.api.FloodgateApi");
                floodgate=api.getMethod("getInstance").invoke(null);
                isBedrock=api.getMethod("isFloodgatePlayer",UUID.class);
            } catch(ReflectiveOperationException | LinkageError e) {
                getLogger().warning("Floodgate API tidak tersedia, cek bedrock-prefix.");
            }
        }
        int budget=cfg.getInt("sync.placeholders-per-tick",1);
        scan=new ScanPlan(List.copyOf(tokens.keySet()),budget,1_000_000L,System::nanoTime);
        int retry=Math.max(10,cfg.getInt("sync.retry-seconds",60));
        int playtime=Math.max(1,cfg.getInt("sync.playtime-only-seconds",900));
        long interval=20L*Math.max(30,cfg.getInt("sync.interval-seconds",60));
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
                var savedSkin=tokens.containsKey("skin")?SavedSkins.connect():null;
                var sink=new WebSink(endpoint,cfg.getString("api-key",""),savedSkin);
                if(tokens.containsKey("skin")) getLogger().info("SkinsRestorer: PlaceholderAPI"+
                    (savedSkin!=null?" + PlayerStorage":""));
                web=new Outbox(root.resolve("api-queue.json"),sink,playtime,retry,getLogger());
                topDonors=new TopDonors(this,endpoint,cfg.getString("api-key",""));
                topDonors.publish(null);
                if(getServer().getPluginManager().isPluginEnabled("LuckPerms")){
                    groupSink=sink;
                    groupStatus="menunggu";
                    syncGroups(false);
                }
            } catch(IllegalArgumentException e) { getLogger().warning("API nonaktif. Cek endpoint HTTPS dan api-key."); }
        }
        getServer().getPluginManager().registerEvents(this,this);
        getServer().getScheduler().runTaskTimer(this,()->schedule(false),600,interval);
        getServer().getScheduler().runTaskTimer(this,this::scanTick,1,1);
    }
    private String placeholder(Player p,String token) {
        try { return ((String)parse.invoke(null,p,token)).trim(); }
        catch (ReflectiveOperationException | RuntimeException e) { return null; }
    }
    private Object value(Player p,String key) {
        String token = tokens.get(key);

        String raw=placeholder(p,token);
        if(key.equals("skin")) {
            String texture=SkinTexture.id(raw);
            return texture!=null?texture:SkinTexture.id(placeholder(p,"%skinsrestorer_texture_url%"));
        }
        if(key.equals("shards") && token.equalsIgnoreCase(ShardBalance.RAW)) {
            Double n=ShardBalance.parse(raw,false);
            return n!=null?n:ShardBalance.parse(placeholder(p,ShardBalance.LEGACY),true);
        }
        if(raw==null) return null;
        if(raw.contains("%") || raw.length()>96) return null;
        if(key.equals("team") || key.equals("rank")) return raw;
        if(!NUMBER.matcher(raw).matches()) return null;
        double n = Double.parseDouble(raw);
        if(Math.abs(n)>9007199254740991d || (n<0 && !key.equals("money"))) return null;
        if(!key.equals("money") && !key.equals("shards") && n!=Math.floor(n)) return null;
        return n;
    }
    private String platform(Player p) {
        if(isBedrock!=null && floodgate!=null) {
            try { return Boolean.TRUE.equals(isBedrock.invoke(floodgate,p.getUniqueId()))?"Bedrock":"Java"; }
            catch(ReflectiveOperationException | RuntimeException ignored) { }
        }
        if(prefix.isEmpty()) return null;
        return p.getName().startsWith(prefix)?"Bedrock":"Java";
    }
    private Map<String,Object> vanilla(Player p) {
        var row = new LinkedHashMap<String,Object>();
        row.put("id",p.getUniqueId().toString());
        row.put("name",p.getName());
        row.put("platform",platform(p));
        // Only read the local profile. Never download a texture on the game thread.
        try {
            var skin=p.getPlayerProfile().getTextures().getSkin();
            if(skin!=null) row.put("skin",SkinTexture.id(skin.toExternalForm()));
        } catch(RuntimeException ignored) { }
        long now=System.currentTimeMillis(), first=p.getFirstPlayed();
        row.put("updated",now);
        if(first>0 && first<=now) row.put("firstJoin",first);
        var data=p.getPersistentDataContainer();
        row.put("streak",data.getOrDefault(streakKey,PersistentDataType.INTEGER,0));
        row.put("bestStreak",data.getOrDefault(bestKey,PersistentDataType.INTEGER,0));
        row.put("kills",p.getStatistic(Statistic.PLAYER_KILLS));
        row.put("deaths",p.getStatistic(Statistic.DEATHS));
        row.put("seconds",Integer.toUnsignedLong(p.getStatistic(Statistic.PLAY_ONE_MINUTE))/20);

        return row;
    }
    // Persistent per player across logout and server restarts. Every death
    // breaks a streak. Only a different player can earn a PvP kill.
    @EventHandler(priority=EventPriority.MONITOR,ignoreCancelled=true)
    public void death(PlayerDeathEvent event) {
        Player victim=event.getEntity(), killer=victim.getKiller();
        victim.getPersistentDataContainer().set(streakKey,PersistentDataType.INTEGER,0);
        if(killer==null || killer.getUniqueId().equals(victim.getUniqueId())) return;
        var data=killer.getPersistentDataContainer();
        int current=data.getOrDefault(streakKey,PersistentDataType.INTEGER,0)+1;
        data.set(streakKey,PersistentDataType.INTEGER,current);
        if(current>data.getOrDefault(bestKey,PersistentDataType.INTEGER,0))
            data.set(bestKey,PersistentDataType.INTEGER,current);
    }
    @EventHandler(priority=EventPriority.MONITOR)
    public void join(PlayerJoinEvent event) {
        UUID id=event.getPlayer().getUniqueId();
        // Allow economy providers time to load the account, then reuse the tick budget.
        getServer().getScheduler().runTaskLater(this,()->{
            if(!paused && (web!=null || mysql!=null) && getServer().getPlayer(id)!=null)
                scan.add(id,false);
        },100L);
    }
    @EventHandler(priority=EventPriority.LOWEST)
    public void quit(PlayerQuitEvent event) {
        if(paused || (mysql==null && web==null)) return;
        long start=System.nanoTime();
        Player p=event.getPlayer();
        collect(p,scan.remove(p.getUniqueId()),true);
        scan.record("quit",System.nanoTime()-start);
    }
    private void collect(Player p,Map<String,Object> values,boolean flush) {
        var row=vanilla(p);
        values.forEach((k,v)->{ if(v!=null) row.put(k,v); });
        if(values.get("monthlyVotes")!=null)
            row.put("voteMonth",java.time.YearMonth.now(WIB).toString());
        if(mysql!=null) mysql.offer(row,flush);
        if(web!=null) web.offer(row,flush);
    }
    // The LuckPerms API supports asynchronous reads. Publish the complete set so that
    // removed parents and already-synced offline accounts are handled too.
    private void syncGroups(boolean force) {
        if(groupSink==null || !checkingGroups.compareAndSet(false,true))return;
        getServer().getScheduler().runTaskAsynchronously(this,()->{
            try{
                var names=CustomGroups.read();
                if(force || !names.equals(syncedGroups)){
                    groupSink.sendCustomGroups(names);
                    syncedGroups=names;
                    getLogger().info("Custom OK ("+names.size()+" grup turunan LuckPerms)");
                }
                groupStatus="OK ("+names.size()+")";
            }catch(Exception | LinkageError e){
                if(e instanceof InterruptedException)Thread.currentThread().interrupt();
                String reason=e instanceof Outbox.HttpFailure?e.getMessage():e.getClass().getSimpleName();
                if(!reason.equals(groupStatus))getLogger().warning("Sinkron grup Custom gagal: "+reason+". Akan dicoba lagi.");
                groupStatus=reason;
            }finally{ checkingGroups.set(false); }
        });
    }
    private void schedule(boolean flush) {
        if(paused || (mysql==null && web==null)) return;
        syncGroups(flush);
        if(flush) {
            if(mysql!=null) mysql.retryNow();
            if(web!=null) web.retryNow();
        }
        if(scan.size()!=0 && !flush) return;
        for(Player p:getServer().getOnlinePlayers()) scan.add(p.getUniqueId(),flush);
    }
    public Object read(UUID id,String key) { return value(reading,key); }
    public void complete(UUID id,Map<String,Object> values,boolean flush) {
        collect(reading,values,flush);
    }
    private boolean online(UUID id) {
        reading=getServer().getPlayer(id);
        return reading!=null && reading.isOnline();
    }
    private void scanTick() {
        if(paused || scan.size()==0) return;
        try { scan.tick(this::online,this); }
        finally { reading=null; }
    }
    public void onDisable() {
        if(mysql!=null) mysql.close();
        if(web!=null) web.close();
    }
    private String status(Outbox queue) {
        return queue==null?"off":queue.status();
    }
    public boolean onCommand(CommandSender sender,Command cmd,String label,String[] args) {
        String action=args.length==0?"status":args[0].toLowerCase(Locale.ROOT);
        String message;
        switch(action) {
            case "topdonatur" -> {
                if(topDonors==null) message="API belum aktif. Cek endpoint dan api-key MawiStat.";
                else { topDonors.publish(sender); return true; }
            }
            case "perf" -> {
                if(args.length==2 && args[1].equalsIgnoreCase("reset")) {
                    scan.resetTimings();
                    message="Statistik waktu direset";
                } else message=scan.report();
            }
            case "check" -> {
                Player p=args.length==2?getServer().getPlayerExact(args[1]):null;
                if(paused) message="Scan dijeda";
                else if(p==null) message="Gunakan /mawistat check <player online>";
                else {
                    var row=vanilla(p);
                    for(String k:tokens.keySet()) {
                        Object v=value(p,k);
                        if(v!=null || !row.containsKey(k)) row.put(k,v);
                    }
                    var groups=syncedGroups;
                    if(groups!=null && row.get("rank") instanceof String group){
                        String name=group.replaceAll("(?i)§[0-9a-fklmnorx]","").trim().toLowerCase(Locale.ROOT);
                        row.put("custom",name.equals("custom")||groups.contains(name));
                    }
                    message=row.toString();
                }
            }
            default -> {
                if(action.equals("pause")) { paused=true; scan.clear(); }
                if(action.equals("resume")) { paused=false; schedule(false); }
                if(action.equals("sync")) schedule(true);
                message="MySQL "+status(mysql)+" | API "+status(web)+" | Custom "+groupStatus+" | scan "+(paused?"PAUSED":scan.size())+
                    " | check <nama> / sync / status / perf / pause / resume / topdonatur";
            }
        }
        ((net.kyori.adventure.audience.Audience)sender).sendMessage(net.kyori.adventure.text.Component.text(message));
        return true;
    }
}
