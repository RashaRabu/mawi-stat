package id.mawi;
import java.sql.*;
import java.util.*;
import org.bukkit.configuration.file.FileConfiguration;

final class PanelStore {
    private final String url,user,password;
    private final java.sql.Driver driver;
    private static final String[] fields = "id name updated kills deaths seconds rank team money shards spawners".split(" ");
    PanelStore(FileConfiguration cfg) throws ReflectiveOperationException {
        driver=(Driver) Class.forName("com.mysql.cj.jdbc.Driver").getDeclaredConstructor().newInstance();
        url="jdbc:mysql://"+cfg.getString("mysql.host")+":"+cfg.getInt("mysql.port")+"/"+
            cfg.getString("mysql.database")+"?connectTimeout=5000&socketTimeout=10000&sslMode="+cfg.getString("mysql.ssl-mode");
        user=cfg.getString("mysql.user");
        password=cfg.getString("mysql.password");
    }
    void save(Collection<Map<String,Object>> rows) throws SQLException {
        Properties props=new Properties();
        props.setProperty("user",user);
        props.setProperty("password",password);
        try(Connection c=driver.connect(url,props);Statement s=c.createStatement()) {
            s.execute("""
                CREATE TABLE IF NOT EXISTS mawistat_players (
                  id CHAR(36) PRIMARY KEY, name VARCHAR(64) NOT NULL, updated BIGINT NOT NULL,
                  kills BIGINT, deaths BIGINT, seconds BIGINT, `rank` VARCHAR(96), team VARCHAR(96),
                  money DOUBLE, shards DOUBLE, spawners BIGINT
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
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
