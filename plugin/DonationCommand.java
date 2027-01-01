package id.mawi;

import com.google.gson.JsonObject;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.Locale;
import net.kyori.adventure.audience.Audience;
import net.kyori.adventure.text.Component;
import org.bukkit.command.*;
import org.bukkit.plugin.java.JavaPlugin;

final class DonationCommand implements CommandExecutor {
    private final JavaPlugin plugin;
    private final String endpoint,key;
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();
    DonationCommand(JavaPlugin plugin,String endpoint,String key) {
        this.plugin=plugin;
        this.endpoint=endpoint;
        this.key=key;
    }
    private boolean reply(CommandSender sender,String message) {
        ((Audience)sender).sendMessage(Component.text("MawiSMP » "+message));
        return true;
    }
    public boolean onCommand(CommandSender sender,Command command,String label,String[] args) {
        if(!sender.hasPermission("mawistat.donate"))return true;
        String usage="/mawidonate [remove] <player> <rupiah> [ID]\n/mawidonate check|show|hide <player>\n/mawidonate history <player> [halaman]";
        if(args.length<2 || args.length>4)return reply(sender,usage);
        JsonObject body=new JsonObject();
        String action=args[0].toLowerCase(Locale.ROOT);
        // A player named "check" or "remove" can use the explicit add form.
        if(!java.util.Set.of("add","remove","history","check","hide","show").contains(action))action="add";
        int index=action.equals("add")&&!args[0].equalsIgnoreCase("add")?0:1;
        body.addProperty("action",action);
        body.addProperty("name",args[index]);
        body.addProperty("actor",sender.getName());
        if(action.equals("add")||action.equals("remove")){
            if(args.length<index+2 || args.length>index+3 || !args[index+1].matches("[1-9][0-9]{0,8}"))
                return reply(sender,usage);
            body.addProperty("amount",Integer.parseInt(args[index+1]));
            if(args.length==index+3)body.addProperty("ref",args[index+2]);
        } else if(action.equals("history")&&args.length==3&&args[2].matches("[1-9][0-9]{0,4}")){
            body.addProperty("page",Integer.parseInt(args[2]));
        } else if(args.length!=2)return reply(sender,usage);
        HttpRequest request;
        try{
            URI url=URI.create(endpoint);
            if(!"https".equalsIgnoreCase(url.getScheme())||url.getHost()==null||key.length()<32||
                url.getRawQuery()!=null||url.getRawFragment()!=null)throw new IllegalArgumentException();
            request=HttpRequest.newBuilder(URI.create(endpoint+"?view=donations")).timeout(Duration.ofSeconds(15))
                .header("Authorization","Bearer "+key).header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString())).build();
        }catch(IllegalArgumentException e){return reply(sender,"Cek endpoint HTTPS dan api-key MawiStat.");}
        plugin.getServer().getScheduler().runTaskAsynchronously(plugin,()->{
            String result=send(request);
            if(plugin.isEnabled())plugin.getServer().getScheduler().runTask(plugin,()->reply(sender,result));
        });
        return true;
    }
    private String send(HttpRequest request){
        try{
            var r=client.send(request,HttpResponse.BodyHandlers.ofString());
            if(r.statusCode()==401)return "Cek api-key MawiStat.";
            if((r.statusCode()==200||r.statusCode()==400||r.statusCode()==409)&&
                r.headers().firstValue("Content-Type").orElse("").startsWith("text/plain")&&!r.body().isBlank())return r.body();
        }catch(InterruptedException e){Thread.currentThread().interrupt();}
        catch(java.io.IOException e){ /* A timeout may occur after the payment was saved. */ }
        return "Belum ada konfirmasi. Cek /mawidonate history dan gunakan ID yang sama saat mencoba lagi.";
    }
}
