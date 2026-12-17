package id.mawi;
import java.sql.*;
import java.util.*;

public class MySqlTest {
    public static void main(String[] args) throws Exception {
        String url="jdbc:mysql://127.0.0.1:3306/mawi_ci?rewriteBatchedStatements=true&sslMode=PREFERRED";
        try(var store=new PanelStore(url,"root","root")) {
            var batch=new ArrayList<Map<String,Object>>();
            for(int i=0;i<40;i++) batch.add(Map.of("id","p"+i,"name","Player"+i,"updated",1,"money",15.5));
            store.send(batch);
            store.send(List.of(Map.of("id","p0","name","New","updated",3,"kills",12)));
            store.send(batch);
            try(var c=DriverManager.getConnection(url,"root","root");
                var stmt=c.createStatement();
                var rows=stmt.executeQuery("SELECT name,money,kills,(SELECT COUNT(*) FROM mawistat_players) FROM mawistat_players WHERE id='p0'")) {
                assert rows.next() && rows.getString(1).equals("New") && rows.getDouble(2)==15.5
                    && rows.getInt(3)==12 && rows.getInt(4)==40;
            }
        }
        System.out.println("MySQL OK: batch, missing value and stale replay");
    }
}
