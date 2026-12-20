package id.mawi;

import java.util.*;
import java.util.function.*;

/** Server-thread only. Each call to tick advances at most one player's scan. */
final class ScanPlan {
    interface Reader {
        Object read(UUID id,String field);
        void complete(UUID id,Map<String,Object> values,boolean flush);
    }
    private final LinkedHashSet<UUID> queue=new LinkedHashSet<>();
    private final List<String> fields;
    private final int budget;
    private final long nanos;
    private final LongSupplier clock;
    private final Map<String,LongSummaryStatistics> timings=new LinkedHashMap<>();
    private final Map<String,Object> values=new LinkedHashMap<>();
    private UUID current;
    private boolean manual;
    private int delay;

    ScanPlan(List<String> fields,int budget,long nanos,LongSupplier clock) {
        this.fields=List.copyOf(fields);
        this.budget=Math.max(1,Math.min(5,budget));
        this.nanos=nanos;
        this.clock=clock;
    }
    void add(UUID id,boolean flush) {
        if(!id.equals(current)) queue.add(id);
        manual|=flush;
    }
    int size() { return queue.size()+(current==null?0:1); }
    void clear() {
        queue.clear();
        current=null;
        values.clear();
        manual=false;
        delay=0;
    }
    Map<String,Object> remove(UUID id) {
        queue.remove(id);
        var partial=new LinkedHashMap<String,Object>();
        if(id.equals(current)) {
            partial.putAll(values);
            current=null;
            values.clear();
        }
        if(size()==0) manual=false;
        return partial;
    }
    void record(String key,long elapsed) {
        timings.computeIfAbsent(key,k->new LongSummaryStatistics()).accept(elapsed);
    }
    String report() {
        var result=new StringBuilder("MawiStat | n / avg ms / max ms");
        timings.forEach((key,s)->result.append(String.format(Locale.ROOT,
            "\n%s: %d / %.3f / %.3f",key,s.getCount(),s.getAverage()/1e6,s.getMax()/1e6)));
        return result.toString();
    }
    void resetTimings() { timings.clear(); }
    void tick(Predicate<UUID> online,Reader reader) {
        if(delay>0) { delay--; return; }
        if(size()==0) return;
        long start=clock.getAsLong();
        if(current==null) {
            var it=queue.iterator();
            current=it.next();
            it.remove();
        }
        UUID id=current;
        try {
            if(!online.test(id)) { remove(id); return; }
            for(int i=0;i<budget && values.size()<fields.size();i++) {
                String key=fields.get(values.size());
                long before=clock.getAsLong();
                Object value=reader.read(id,key);
                long end=clock.getAsLong();
                record(key,end-before);
                if(current==null || !id.equals(current)) return;
                values.put(key,value);
                if(end-start>=nanos) break;
            }
            if(values.size()==fields.size()) {
                boolean flush=manual;
                reader.complete(id,remove(id),flush);
            }
        } catch(RuntimeException e) {
            remove(id);
            throw e;
        } finally {
            long elapsed=clock.getAsLong()-start;
            record("scan tick",elapsed);
            if(elapsed>=5_000_000L) delay=4;
        }
    }
}
