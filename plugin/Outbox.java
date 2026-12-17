package id.mawi;

import com.google.gson.*;
import com.google.gson.reflect.TypeToken;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.logging.Logger;

/** One journal per destination. Only the journal thread mutates pending or last. */
final class Outbox implements AutoCloseable {
    interface Sink { void send(Collection<Map<String,Object>> batch) throws Exception; }
    private record Sample(Map<String,Object> row, boolean flush) {}
    private static final Gson JSON = new GsonBuilder()
        .setObjectToNumberStrategy(ToNumberPolicy.LONG_OR_DOUBLE).create();
    private final Path file;
    private final Sink sink;
    private final int playtime, retry;
    private final Logger log;
    private final ScheduledExecutorService journal;
    private final ExecutorService network;
    private final Queue<Sample> inbox=new ConcurrentLinkedQueue<>();
    private final Map<String,Map<String,Object>> pending=new LinkedHashMap<>();
    private final Map<String,Map<String,Object>> last=new LinkedHashMap<>(256,.75f,true) {
        private static final long serialVersionUID=1;
        protected boolean removeEldestEntry(Map.Entry<String,Map<String,Object>> entry) {
            return size()>12000;
        }
    };
    private volatile String state="menunggu";
    private volatile int count;
    private boolean dirty, loaded, busy;
    private volatile boolean closed;
    private long retryAt;
    private volatile boolean force;

    Outbox(Path file, Sink sink, int playtime, int retry, Logger log) {
        this.file=file;
        this.sink=sink;
        this.playtime=playtime;
        this.retry=retry;
        this.log=log;
        ThreadFactory factory=r->{
            Thread t=new Thread(r,"MawiStat-"+file.getFileName());
            t.setDaemon(true);
            return t;
        };
        journal=Executors.newSingleThreadScheduledExecutor(factory);
        network=Executors.newSingleThreadExecutor(factory);
        journal.scheduleWithFixedDelay(this::tick,0,1,TimeUnit.SECONDS);
    }
    void offer(Map<String,Object> row,boolean flush) { inbox.add(new Sample(row,flush)); }
    void retryNow() { force=true; }
    String status() { return state+" ("+(count+inbox.size())+")"; }

    static boolean changed(Map<String,Object> prev,Map<String,Object> row,int threshold) {
        if(prev==null) return true;
        for(var e:row.entrySet()) {
            String k=e.getKey();
            if(k.equals("updated") || k.equals("seconds")) continue;
            if(!Objects.equals(prev.get(k),e.getValue())) return true;
        }
        long delta=((Number)row.get("seconds")).longValue()-((Number)prev.get("seconds")).longValue();
        return delta<0 || delta>=Math.max(1,threshold);
    }
    private void stage(Sample sample) {
        var row=new LinkedHashMap<>(sample.row());
        String id=(String)row.get("id");
        var prev=pending.getOrDefault(id,last.get(id));
        if(prev!=null) {
            if(time(row)<time(prev)) return;
            prev.forEach((k,v)->{ if(v!=null) row.putIfAbsent(k,v); });
            if(!changed(prev,row,sample.flush()?1:playtime)) return;
            row.put("updated",Math.max(time(row),time(prev)+1));
        }
        pending.put(id,row);
        last.put(id,row);
        dirty=true;
    }
    private static long time(Map<String,Object> row) { return ((Number)row.get("updated")).longValue(); }

    private void checkpoint() throws IOException {
        if(!loaded) {
            if(Files.exists(file)) {
                var type=new TypeToken<LinkedHashMap<String,Map<String,Object>>>(){};
                var saved=JSON.fromJson(Files.readString(file),type);
                if(saved==null) throw new IOException("Empty queue");
                pending.putAll(saved);
                last.putAll(saved);
            }
            loaded=true;
        }
        Sample next;
        while((next=inbox.poll())!=null) stage(next);
        count=pending.size();
        if(!dirty) return;
        Path tmp=file.resolveSibling(file.getFileName()+".tmp");
        Files.writeString(tmp,JSON.toJson(pending));
        Files.move(tmp,file,StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
        dirty=false;
    }
    private void tick() {
        try { checkpoint(); }
        catch(Exception e) {
            if(!state.equals("disk error")) log.warning(file+": "+e.getClass().getSimpleName());
            state="disk error";
            return;
        }
        if(closed || busy || pending.isEmpty()) return;
        if(!force && System.currentTimeMillis()<retryAt) return;
        force=false;
        var batch=new LinkedHashMap<String,Map<String,Object>>();
        pending.entrySet().stream().limit(40).forEach(e->batch.put(e.getKey(),e.getValue()));
        busy=true;
        network.execute(()->{
            String result="OK";
            try { sink.send(batch.values()); }
            catch(java.sql.SQLException e) { result="SQL "+e.getSQLState()+" / "+e.getErrorCode(); }
            catch(Exception e) { result=e instanceof HttpFailure ? e.getMessage():e.getClass().getSimpleName(); }
            String message=result;
            if(!closed) try { journal.execute(()->finish(batch,message)); }
            catch(RejectedExecutionException ignored) { /* already on disk for replay */ }
        });
    }
    private void finish(Map<String,Map<String,Object>> batch,String result) {
        busy=false;
        state=result;
        if(result.equals("OK")) {
            // A newer sample may have arrived during the request.
            batch.forEach((id,row)->pending.remove(id,row));
            dirty=true;
            retryAt=0;
            tick();
        } else {
            retryAt=System.currentTimeMillis()+1000L*retry;
            log.warning(file.getFileName()+" "+result);
        }
    }
    static final class HttpFailure extends IOException {
        private static final long serialVersionUID=1;
        HttpFailure(int code) { super("HTTP "+code); }
    }
    public void close() {
        closed=true;
        journal.execute(this::tick);
        journal.shutdown();
        try {
            if(!journal.awaitTermination(3,TimeUnit.SECONDS)) log.warning("Checkpoint timeout: "+file);
        } catch(InterruptedException e) { Thread.currentThread().interrupt(); }
        if(sink instanceof AutoCloseable resource) network.execute(()->{
            try { resource.close(); }
            catch(Exception e) { log.warning("Pool close failed"); }
        });
        network.shutdown();
    }
}
