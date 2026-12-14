package ru.itmo.students.notify;


import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import ru.itmo.students.dto.StudentEvent;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.logging.Level;
import java.util.logging.Logger;

@ApplicationScoped
public class NodeNotifier {

    private static final Logger LOG = Logger.getLogger(NodeNotifier.class.getName());

    private final ObjectMapper mapper = new ObjectMapper();
    private final String secret = System.getenv("INTERNAL_SECRET");
    private final URI endpoint = URI.create(System.getenv().getOrDefault("NODE_URL",
            "http://node-service:3001") + "/internal/events");
    private final HttpClient client = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(2)).build();

    public void notify(@Observes(during = TransactionPhase.AFTER_SUCCESS) StudentEvent event) {
        try {
            String body = mapper.writeValueAsString(event);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(endpoint)
                    .timeout(Duration.ofSeconds(2))
                    .header("Content-Type", "application/json")
                    .header("X-Internal-Secret", secret)
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            client.sendAsync(req, HttpResponse.BodyHandlers.ofString())
                    .thenAccept(r -> {
                        if (r.statusCode() >= 300) {
                            LOG.warning("Сервис Node.js вернул код " + r.statusCode() + ": " + r.body());
                        } else {
                            LOG.info("В сервис Node.js отправлено событие №" + event.id);
                        }
                    })
                    .exceptionally(ex -> {
                        LOG.log(Level.WARNING, "Не удалось отправить уведомление в сервис Node.js", ex);
                        return null;
                    });
        } catch (Exception e) {
            LOG.log(Level.SEVERE, "Ошибка формирования запроса к сервису Node.js", e);
        }
    }
}
