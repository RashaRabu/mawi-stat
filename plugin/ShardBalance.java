package id.mawi;

import java.util.regex.Pattern;

/** ExcellentEconomy can localize decimal marks even in balance_raw. */
final class ShardBalance {
    static final String RAW="%excellenteconomy_balance_raw_shards%";
    static final String LEGACY="%excellenteconomy_balance_shards%";
    private static final Pattern PLAIN=Pattern.compile("[0-9]+(?:[.,][0-9]+)?");
    private static final Pattern GROUPED=Pattern.compile("[1-9][0-9]{0,2}([., ])[0-9]{3}(?:\\1[0-9]{3})*(?:[.,][0-9]{1,2})?");

    static Double parse(String value,boolean formatted) {
        if(value==null || value.length()>96) return null;
        // PAPI console hides legacy color codes around otherwise plain amounts.
        String s=value.replaceAll("(?i)§[0-9a-fklmnorx]","").trim().replace('\u00a0',' ').replace('\u202f',' ');
        // Older releases only expose the display value. Reject abbreviations and
        // unresolved tokens rather than inserting approximations or false zeros.
        if(formatted) {
            var m=GROUPED.matcher(s);
            if(m.matches()) {
                String sep=m.group(1);
                if(s.lastIndexOf(sep)>s.length()-4) return null;
                s=s.replace(sep,"");
            }
        }
        if(!PLAIN.matcher(s).matches()) return null;
        double amount=Double.parseDouble(s.replace(',','.'));
        return amount<=9007199254740991d?amount:null;
    }
}
