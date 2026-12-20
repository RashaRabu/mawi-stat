package id.mawi;

import java.util.*;

public class ScanTest implements ScanPlan.Reader {
    static final List<String> FIELDS=List.of("rank","team","money","shards");
    long now,cost=250000;
    int calls,completed;
    public Object read(UUID id,String key) {
        calls++;
        now+=cost;
        return key.equals("shards")?null:key;
    }
    public void complete(UUID id,Map<String,Object> values,boolean flush) {
        assert values.size()==4 && values.containsKey("shards");
        assert values.get("money").equals("money") && flush;
        completed++;
    }
    void simulate(int players) {
        var plan=new ScanPlan(FIELDS,1,1000000,()->now);
        for(int i=0;i<players;i++) plan.add(new UUID(0,i),true);
        int ticks=0,peak=0;
        while(plan.size()>0 && ticks<2000) {
            int before=calls;
            plan.tick(id->true,this);
            peak=Math.max(peak,calls-before);
            ticks++;
        }
        assert completed==players && calls==players*4 && peak==1;
        assert ticks==players*4 && plan.report().contains("money: "+players+" /");
        System.out.printf("%d players, %d ticks, %d peak calls per tick%n",players,ticks,peak);
    }
    void edgeCases() {
        var id=new UUID(0,1);
        var plan=new ScanPlan(FIELDS,5,1000000,()->now);
        plan.add(id,false);
        cost=6000000;
        plan.tick(x->true,this);
        for(int i=0;i<4;i++) plan.tick(x->true,this);
        assert calls==1;
        assert plan.remove(id).equals(Map.of("rank","rank"));
        assert plan.size()==0 && completed==0;
        plan.add(id,false);
        plan.tick(x->false,this);
        assert plan.size()==0 && calls==1;
        plan.add(id,true);
        plan.clear();
        plan.tick(x->true,this);
        assert calls==1;
        plan.resetTimings();
        assert !plan.report().contains("rank:");
        cost=600000;
        plan.add(id,true);
        plan.tick(x->true,this);
        assert calls==3;
        plan.tick(x->true,this);
        assert completed==1;
    }
    public static void main(String[] args) {
        new ScanTest().simulate(40);
        new ScanTest().simulate(200);
        new ScanTest().edgeCases();
        System.out.println("Scan OK: slow placeholder, partial quit, offline, pause, time budget");
    }
}
