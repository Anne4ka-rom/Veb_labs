package ru.itmo.students.notify;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import org.eclipse.microprofile.config.inject.ConfigProperty;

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

    @ConfigProperty(name = "node.service.url", defaultValue = "http://node-service:3001")
    String nodeUrl;

    @ConfigProperty(name = "node.internal.secret", defaultValue = "super-internal-secret-change-me")
    String secret;

    private HttpClient client;
    private String safeNodeUrl;

    @PostConstruct
    void init() {
        this.client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2))
                .build();

        String rawUrl = nodeUrl != null ? nodeUrl.trim() : "http://node-service:3001";
        if (!rawUrl.startsWith("http://") && !rawUrl.startsWith("https://")) {
            rawUrl = "http://" + rawUrl;
        }
        if (rawUrl.endsWith("/")) {
            rawUrl = rawUrl.substring(0, rawUrl.length() - 1);
        }
        this.safeNodeUrl = rawUrl;
        LOG.info("NodeNotifier инициализирован с URL: " + this.safeNodeUrl);
    }

    public void notify(String action, String isu, String name, String actorIsu) {
        String body = String.format(
                "{\"action\":\"%s\",\"isu\":\"%s\",\"name\":\"%s\",\"actorIsu\":\"%s\",\"ts\":\"%s\"}",
                esc(action), esc(isu), esc(name), esc(actorIsu),
                java.time.Instant.now().toString());

        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(this.safeNodeUrl + "/internal/events"))
                    .timeout(Duration.ofSeconds(2))
                    .header("Content-Type", "application/json")
                    .header("X-Internal-Secret", secret)
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            client.sendAsync(req, HttpResponse.BodyHandlers.ofString())
                    .thenAccept(r -> {
                        if (r.statusCode() >= 300) {
                            LOG.warning("Node ответил " + r.statusCode() + ": " + r.body());
                        } else {
                            LOG.info("Уведомление в Node успешно отправлено: " + action + " " + isu);
                        }
                    })
                    .exceptionally(ex -> {
                        LOG.log(Level.WARNING, "Не удалось уведомить Node", ex);
                        return null;
                    });
        } catch (Exception e) {
            LOG.log(Level.SEVERE, "Ошибка формирования запроса к Node", e);
        }
    }

    private String esc(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}