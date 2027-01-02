package id.mawi;
import java.util.*;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import com.google.gson.Gson;

final class WebSink implements Outbox.Sink {
    private final URI url;
    private final String key;
    private final Gson gson=new Gson();
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();
    private final java.util.function.Function<UUID,String> savedSkin;
    WebSink(String endpoint,String key,java.util.function.Function<UUID,String> savedSkin) {
        this.savedSkin=savedSkin;
        url=URI.create(endpoint);
        if(!"https".equalsIgnoreCase(url.getScheme()) || url.getHost()==null || key.length()<32)
            throw new IllegalArgumentException("Cek endpoint HTTPS dan api-key (minimal 32 karakter)");
        this.key=key;
    }
    public void send(Collection<Map<String,Object>> rows) throws Exception {
        var payload=rows.stream().map(row->SavedSkins.enrich(row,savedSkin)).toList();
        post(url,payload);
    }
    void sendCustomGroups(List<String> names) throws Exception {
        post(URI.create(url.toString().split("[?#]",2)[0]+"?view=custom-groups"),names);
    }
    private void post(URI target,Object payload) throws Exception {
        var request=HttpRequest.newBuilder(target).timeout(Duration.ofSeconds(15))
            .header("Authorization","Bearer "+key).header("Content-Type","application/json")
            .POST(HttpRequest.BodyPublishers.ofString(gson.toJson(payload))).build();
        int status=client.send(request,HttpResponse.BodyHandlers.discarding()).statusCode();
        if(status!=204) throw new Outbox.HttpFailure(status);
    }
}
