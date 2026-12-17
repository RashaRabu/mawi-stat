package id.mawi;
import java.sql.*;
import java.util.*;


import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;

final class PanelStore implements Outbox.Sink, AutoCloseable {
    private HikariDataSource pool;
    private boolean initialized;
    private final String url,user,password;

    private static final String[] fields = "id name updated kills deaths seconds rank team money shards spawners".split(" ");
    PanelStore(String url,String user,String password) {
        this.url=url;
        this.user=user;
        this.password=password;
    }
    // Called by one SQL worker only. No connection is opened during plugin enable.
    private HikariDataSource pool() {
        if(pool==null) {
            HikariConfig config=new HikariConfig();
            config.setJdbcUrl(url);
            config.setUsername(user);
            config.setPassword(password);
            config.setDriverClassName("com.mysql.cj.jdbc.Driver");
            config.setMaximumPoolSize(1);
            config.setMinimumIdle(0);
            config.setIdleTimeout(600000);
            config.setConnectionTimeout(6000);
            config.setInitializationFailTimeout(-1);
            pool=new HikariDataSource(config);
        }
        return pool;
    }
    public void close() { if(pool!=null) pool.close(); }
    public void send(Collection<Map<String,Object>> rows) throws SQLException {
        try(Connection c=pool().getConnection()) {
            if(!initialized) try(Statement s=c.createStatement()) {
                s.execute("""
                CREATE TABLE IF NOT EXISTS mawistat_players (
                  id CHAR(36) PRIMARY KEY, name VARCHAR(64) NOT NULL, updated BIGINT NOT NULL,
                  kills BIGINT, deaths BIGINT, seconds BIGINT, `rank` VARCHAR(96), team VARCHAR(96),
                  money DOUBLE, shards DOUBLE, spawners BIGINT
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
                initialized=true;
            }
            var cols=new StringJoiner(",");
            var changes=new StringJoiner(",");
            for(String f:fields) {
                String k="`"+f+"`";
                cols.add(k);
                if(!f.equals("id") && !f.equals("updated"))
                    changes.add(k+"=IF(VALUES(updated)>updated,COALESCE(VALUES("+k+"),"+k+"),"+k+")");
            }
            changes.add("updated=GREATEST(updated,VALUES(updated))");
            c.setAutoCommit(false);
            try(PreparedStatement ps=c.prepareStatement("INSERT INTO mawistat_players ("+cols+
                    ") VALUES (?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE "+changes)) {
                for(var row:rows) {
                    int i=1;
                    for(String f:fields) ps.setObject(i++,row.get(f));
                    ps.addBatch();
                }
                ps.executeBatch();
                c.commit();
            } catch(SQLException e) { c.rollback(); throw e; }
        }
    }
}
