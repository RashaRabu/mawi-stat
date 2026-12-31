package id.mawi;
public class ShardTest {
    public static void main(String[] args) {
        assert ShardBalance.parse("0",false)==0;
        assert ShardBalance.parse("10500",true)==10500;
        assert ShardBalance.parse("§a10,500§r",true)==10500;
        assert ShardBalance.parse("12500",false)==12500;
        assert ShardBalance.parse("12500.25",false)==12500.25;
        assert ShardBalance.parse("1,234",false)==1.234;
        assert ShardBalance.parse("1,234",true)==1234;
        assert ShardBalance.parse("12.345",true)==12345;
        assert ShardBalance.parse("1.234.567,89",true)==1234567.89;
        assert ShardBalance.parse("1,234,567.89",true)==1234567.89;
        assert ShardBalance.parse("123 456",true)==123456;
        for(String s:new String[]{null,"","NaN","Error","-1","2.5K","1,234,56","%excellenteconomy_balance_raw_shards%","9007199254740992"})
            assert ShardBalance.parse(s,true)==null;
        System.out.println("Shard checks passed");
    }
}
