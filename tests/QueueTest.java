package id.mawi;
import java.util.*;
import java.util.concurrent.*;
import java.util.logging.*;
import java.nio.file.*;
import java.util.function.BooleanSupplier;

public class QueueTest {
    static final Logger log=Logger.getAnonymousLogger();
    static Map<String,Object> row(int id,long seconds,long time) {
        return Map.of("id","p"+id,"updated",time,"seconds",seconds,"money",1.5);
    }
    static void until(BooleanSupplier condition) throws Exception {
        long deadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(10);
        while(!condition.getAsBoolean()) {
            if(System.nanoTime()>deadline) throw new AssertionError("timeout");
            Thread.sleep(20);
        }
    }
    public static void main(String[] args) throws Exception {
        log.setLevel(Level.OFF);
        assert !Outbox.changed(row(1,0,1),row(1,300,2),900);
        assert Outbox.changed(row(1,0,1),row(1,900,2),900);
        assert Outbox.changed(row(1,100,1),row(1,0,2),900);
        var money=new HashMap<>(row(1,0,2));
        money.put("money",2.0);
        assert Outbox.changed(row(1,0,1),money,900);
        var file=Files.createTempDirectory("mawi-test").resolve("queue.json");
        try(var box=new Outbox(file,rows->{throw new Outbox.HttpFailure(503);},900,60,log)) {
            for(int i=0;i<200;i++) box.offer(row(i,100,1),false);
            until(()->box.status().startsWith("HTTP 503"));
            box.offer(row(1,123,2),true);
        }
        var seen=new ConcurrentHashMap<String,Long>();
        var started=new CountDownLatch(1);
        var release=new CountDownLatch(1);
        try(var box=new Outbox(file,rows->{
            if(rows.size()>40) throw new AssertionError();
            started.countDown();
            if(!release.await(6,TimeUnit.SECONDS)) throw new AssertionError();
            for(var row:rows) seen.put((String)row.get("id"),((Number)row.get("seconds")).longValue());
        },900,60,log)) {
            assert started.await(5,TimeUnit.SECONDS);
            box.offer(row(0,222,3),true);
            until(()->box.status().endsWith("(200)"));
            release.countDown();
            until(()->box.status().equals("OK (0)"));
        }
        assert seen.size()==200 && seen.get("p0")==222 && seen.get("p1")==123;
        assert Files.readString(file).equals("{}");
        System.out.println("Queue OK: 200 players, failed delivery, restart, in-flight update");
    }
}
