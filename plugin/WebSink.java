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
    private HttpClient client;
    WebSink(String endpoint,String key) {
        url=URI.create(endpoint);
        if(!"https".equalsIgnoreCase(url.getScheme()) || url.getHost()==null || key.length()<32)
            throw new IllegalArgumentException("Cek endpoint HTTPS dan api-key (minimal 32 karakter)");
        this.key=key;
    }
    public void send(Collection<Map<String,Object>> rows) throws Exception {
        if(client==null) client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();
        var request=HttpRequest.newBuilder(url).timeout(Duration.ofSeconds(15))
            .header("Authorization","Bearer "+key).header("Content-Type","application/json")
            .POST(HttpRequest.BodyPublishers.ofString(gson.toJson(rows))).build();
        int status=client.send(request,HttpResponse.BodyHandlers.discarding()).statusCode();
        if(status!=204) throw new Outbox.HttpFailure(status);
    }
}
