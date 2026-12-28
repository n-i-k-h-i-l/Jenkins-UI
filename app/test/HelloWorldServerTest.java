import com.sun.net.httpserver.HttpServer;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

/**
 * Self-contained integration test suite for HelloWorldServer using JDK's HttpClient.
 */
public class HelloWorldServerTest {

    public static void main(String[] args) throws Exception {
        HttpServer server = HelloWorldServer.start(0);
        int port = server.getAddress().getPort();
        String baseUrl = "http://127.0.0.1:" + port;

        try (HttpClient client = HttpClient.newHttpClient()) {
            // 1. Default greeting on GET /
            HttpResponse<String> rootResp = get(client, baseUrl + "/");
            assertEquals(200, rootResp.statusCode(), "GET / status");
            assertContains(rootResp.body(), "\"message\":\"Hello, World!\"", "GET / message");
            assertContains(rootResp.headers().firstValue("Content-Type").orElse(""), "application/json", "GET / content-type");

            // 2. Custom name greeting on GET /hello?name=Jenkins
            HttpResponse<String> helloResp = get(client, baseUrl + "/hello?name=Jenkins");
            assertEquals(200, helloResp.statusCode(), "GET /hello?name=Jenkins status");
            assertContains(helloResp.body(), "\"message\":\"Hello, Jenkins!\"", "GET /hello?name=Jenkins message");

            // 3. Health endpoint
            HttpResponse<String> healthResp = get(client, baseUrl + "/health");
            assertEquals(200, healthResp.statusCode(), "GET /health status");
            assertEquals("{\"status\":\"UP\"}", healthResp.body(), "GET /health body");

            // 4. Unknown path -> 404
            HttpResponse<String> notFoundResp = get(client, baseUrl + "/unknown");
            assertEquals(404, notFoundResp.statusCode(), "GET /unknown status");
            assertContains(notFoundResp.body(), "\"error\":\"Not found\"", "GET /unknown body");

            // 5. Unsupported method -> 405
            HttpRequest postReq = HttpRequest.newBuilder(URI.create(baseUrl + "/"))
                    .POST(HttpRequest.BodyPublishers.noBody())
                    .build();
            HttpResponse<String> methodResp = client.send(postReq, HttpResponse.BodyHandlers.ofString());
            assertEquals(405, methodResp.statusCode(), "POST / status");
            assertContains(methodResp.body(), "\"error\":\"Method not allowed\"", "POST / body");

            System.out.println("All 5 HelloWorldServerTest checks passed.");
        } finally {
            server.stop(0);
        }
    }

    private static HttpResponse<String> get(HttpClient client, String url) throws Exception {
        HttpRequest req = HttpRequest.newBuilder(URI.create(url)).GET().build();
        return client.send(req, HttpResponse.BodyHandlers.ofString());
    }

    private static void assertEquals(Object expected, Object actual, String label) {
        if (!expected.equals(actual)) {
            throw new AssertionError(label + ": expected <" + expected + "> but got <" + actual + ">");
        }
    }

    private static void assertContains(String haystack, String needle, String label) {
        if (!haystack.contains(needle)) {
            throw new AssertionError(label + ": expected <" + haystack + "> to contain <" + needle + ">");
        }
    }
}
