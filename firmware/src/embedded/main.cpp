#include "drive/controller.h"
#include <Arduino.h>
#include <algorithm>
#include <WiFi.h>
#include <WebServer.h>
#include <Preferences.h>
#include <esp_camera.h>
#include <esp_heap_caps.h>
#include <esp_http_server.h>
#include "panel_assets.h"

namespace {
drive::Controller car;
portMUX_TYPE lock = portMUX_INITIALIZER_UNLOCKED;
constexpr int pins[] = {13, 14, 32, 33};
constexpr int channels[] = {4, 5, 6, 7}; // Separate timers from camera XCLK.
constexpr int powerLed = 15;  // Red, active high
constexpr int wifiLed = 2;    // Green, active high

// One station at most (softAP max_connection = 1). Video can block loop().
void indicateWifi(WiFiEvent_t event) {
    switch (event) {
        case ARDUINO_EVENT_WIFI_AP_STACONNECTED:
            digitalWrite(wifiLed, HIGH);
            break;
        case ARDUINO_EVENT_WIFI_AP_STADISCONNECTED:
        case ARDUINO_EVENT_WIFI_AP_STOP:
            digitalWrite(wifiLed, LOW);
            break;
        default:
            break;
    }
}

bool cameraReady;
WebServer video(82);
struct VideoStats {
    uint32_t fps, captureMs, sendMs, gapMs, updatedAt, jpegBytes;
};
VideoStats videoStats{};
int apChannel = 1;

int chooseChannel() {
    constexpr int channelsToTry[] = {1, 6, 11};
    int scores[3]{};
    const int count = WiFi.scanNetworks(false, true, false, 120);
    for (int i = 0; i < count && i < 256; ++i) {
        const int neighbor = WiFi.channel(i);
        const int strength = WiFi.RSSI(i) + 100;
        if (neighbor < 1 || strength <= 0) continue;
        for (int j = 0; j < 3; ++j) {
            const int overlap = 5 - abs(neighbor - channelsToTry[j]);
            if (overlap > 0) scores[j] += overlap * strength * strength;
        }
    }
    WiFi.scanDelete();
    int best = 0;
    for (int j = 1; j < 3; ++j) {
        if (scores[j] < scores[best]) best = j;
    }
    return channelsToTry[best];
}

void wheels(int left, int right) {
    const int duty[] = {left, -left, right, -right};
    // Clear the inactive inputs before energizing either direction.
    for (int i = 0; i < 4; ++i)
        if (duty[i] <= 0) ledcWrite(channels[i], 0);
    for (int i = 0; i < 4; ++i)
        if (duty[i] > 0) ledcWrite(channels[i], duty[i] * 255 / 100);
}

void motorTask(void*) {
    for (;;) {
        portENTER_CRITICAL(&lock);
        const auto value = car.output(millis());
        portEXIT_CRITICAL(&lock);
        wheels(value.left, value.right);
        vTaskDelay(pdMS_TO_TICKS(10));
    }
}

esp_err_t command(httpd_req_t* req) {
    char query[64], a[8], b[8];
    auto number = [](char* s, int& out) {
        char* end;
        long n = strtol(s, &end, 10);
        if (end == s || *end || n < -100 || n > 100) return false;
        out = static_cast<int>(n);
        return true;
    };
    int throttle = 0, steering = 0;
    bool valid = httpd_req_get_url_query_str(req, query, sizeof query) == ESP_OK
        && httpd_query_key_value(query, "throttle", a, sizeof a) == ESP_OK
        && httpd_query_key_value(query, "steering", b, sizeof b) == ESP_OK
        && number(a, throttle) && number(b, steering);
    portENTER_CRITICAL(&lock);
    if (valid) car.command(throttle, steering, millis());
    else car.stop();
    const auto value = car.output(millis());
    const auto stats = videoStats;
    portEXIT_CRITICAL(&lock);
    if (!valid) return httpd_resp_send_err(req, HTTPD_400_BAD_REQUEST, "invalid axes");
    char result[224];
    snprintf(result, sizeof result,
             "{\"left\":%d,\"right\":%d,\"fps\":%u,\"captureMs\":%u,\"sendMs\":%u,\"gapMs\":%u,\"jpegBytes\":%u,\"channel\":%d}",
             value.left, value.right, millis() - stats.updatedAt < 4000 ? stats.fps : 0,
             stats.captureMs, stats.sendMs, stats.gapMs, stats.jpegBytes, apChannel);
    httpd_resp_set_type(req, "application/json");
    return httpd_resp_sendstr(req, result);
}

esp_err_t frame(httpd_req_t* req) {
    camera_fb_t* fb = cameraReady ? esp_camera_fb_get() : nullptr;
    if (!fb) return httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "camera unavailable");
    httpd_resp_set_type(req, "image/jpeg");
    httpd_resp_set_hdr(req, "Cache-Control", "no-store");
    auto status = httpd_resp_send(req, reinterpret_cast<const char*>(fb->buf), fb->len);
    esp_camera_fb_return(fb);
    return status;
}

// The video connection runs on the Arduino loop task. The command and snapshot
// servers keep their own tasks even while a viewer is receiving frames.
void streamVideo() {
    if (!cameraReady) {
        video.send(503, "text/plain", "camera unavailable");
        return;
    }
    constexpr uint32_t framePeriodMs = 100; // Conservative video rate during stability validation.
    WiFiClient viewer = video.client();
    viewer.setNoDelay(true);
    const char response[] = "HTTP/1.1 200 OK\r\n"
        "Content-Type: multipart/x-mixed-replace; boundary=balloone\r\n"
        "Cache-Control: no-store\r\nConnection: close\r\n\r\n";
    uint32_t startWindow = millis(), lastFrame = startWindow;
    uint32_t jpegTotal = 0;
    uint32_t frames = 0, captureTotal = 0, sendTotal = 0, maxGap = 0;
    uint8_t* packet = nullptr;
    size_t capacity = 0;
    const uint32_t caps = MALLOC_CAP_8BIT | (psramFound() ? MALLOC_CAP_SPIRAM : MALLOC_CAP_INTERNAL);
    constexpr char boundary[] = "\r\n--balloone\r\n";
    if (viewer.print(response) == sizeof(response) - 1 && viewer.print("--balloone\r\n") == 12) {
        while (viewer.connected()) {
            const uint32_t started = millis();
            camera_fb_t* fb = esp_camera_fb_get();
            if (!fb) break;
            const uint32_t captured = millis();
            char header[96];
            const int n = snprintf(header, sizeof header,
                "Content-Type: image/jpeg\r\nContent-Length: %u\r\n\r\n",
                static_cast<unsigned>(fb->len));
            const size_t packetSize = n + fb->len + sizeof(boundary) - 1;
            if (capacity < packetSize) {
                const size_t rounded = (packetSize + 1023) & ~size_t(1023);
                auto* larger = static_cast<uint8_t*>(heap_caps_realloc(packet, rounded, caps));
                if (larger) {
                    packet = larger;
                    capacity = rounded;
                }
            }
            bool sent;
            if (capacity >= packetSize) {
                memcpy(packet, header, n);
                memcpy(packet + n, fb->buf, fb->len);
                memcpy(packet + n + fb->len, boundary, sizeof(boundary) - 1);
                sent = viewer.write(packet, packetSize) == packetSize;
            } else {
                sent = viewer.write(reinterpret_cast<const uint8_t*>(header), n) == static_cast<size_t>(n)
                    && viewer.write(fb->buf, fb->len) == fb->len
                    && viewer.print(boundary) == sizeof(boundary) - 1;
            }
            if (sent) jpegTotal += fb->len;
            esp_camera_fb_return(fb);
            if (!sent) break;
            const uint32_t now = millis();
            const uint32_t gap = now - lastFrame;
            if (gap > maxGap) maxGap = gap;
            lastFrame = now;
            ++frames;
            captureTotal += captured - started;
            sendTotal += now - captured;
            const uint32_t windowMs = now - startWindow;
            if (windowMs >= 2000) {
                portENTER_CRITICAL(&lock);
                videoStats = {(frames * 1000 + windowMs / 2) / windowMs,
                              captureTotal / frames, sendTotal / frames, maxGap, now, jpegTotal / frames};
                portEXIT_CRITICAL(&lock);
                startWindow = now;
                jpegTotal = frames = captureTotal = sendTotal = maxGap = 0;
            }
            const uint32_t elapsed = now - started;
            delay(elapsed < framePeriodMs ? framePeriodMs - elapsed : 1);
        }
    }
    heap_caps_free(packet);
    viewer.stop();
    portENTER_CRITICAL(&lock);
    videoStats = {};
    portEXIT_CRITICAL(&lock);
}

// Measure the same blocking write used by MJPEG with the camera stream closed.
void compareVideoWrites() {
    constexpr size_t sizes[] = {4096, 7168};
    constexpr int order[] = {0, 1, 1, 0};
    constexpr int warmup = 3, samples = 12;
    uint32_t times[2][2 * samples]{};
    int counts[2]{};
    const uint32_t caps = MALLOC_CAP_8BIT | (psramFound() ? MALLOC_CAP_SPIRAM : MALLOC_CAP_INTERNAL);
    auto* data = static_cast<uint8_t*>(heap_caps_malloc(sizes[1], caps));
    if (!data) {
        video.send(503, "text/plain", "Memoria insuficiente. Feche o video e tente novamente.");
        return;
    }
    memset(data, '.', sizes[1]);
    WiFiClient viewer = video.client();
    viewer.setNoDelay(true);
    const char intro[] = "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\n"
        "Cache-Control: no-store\r\nConnection: close\r\n\r\n"
        "<!doctype html><html lang=pt-BR><meta name=viewport content='width=device-width,initial-scale=1'>"
        "<title>Teste de envio</title><h1>Teste de envio</h1><p>Tempos de escrita na ESP32.</p><!--";
    bool ok = viewer.print(intro) == sizeof(intro) - 1;
    for (int group : order) {
        for (int i = 0; ok && i < warmup + samples; ++i) {
            const uint32_t started = micros();
            ok = viewer.write(data, sizes[group]) == sizes[group];
            const uint32_t elapsed = micros() - started;
            if (ok && i >= warmup) times[group][counts[group]++] = elapsed;
            // Match the target frame period, including time spent in write().
            const uint32_t elapsedMs = elapsed / 1000;
            delay(elapsedMs < 33 ? 33 - elapsedMs : 1);
        }
    }
    heap_caps_free(data);
    if (ok) {
        viewer.print("--><h2>Resultado</h2>");
        for (int group = 0; group < 2; ++group) {
            auto* sorted = times[group];
            const int n = counts[group];
            std::sort(sorted, sorted + n);
            const double medianMs = (sorted[n / 2 - 1] / 2.0 + sorted[n / 2] / 2.0) / 1000.0;
            const double p95Ms = sorted[(95 * n + 99) / 100 - 1] / 1000.0;
            viewer.printf("<p><b>%u KiB</b> (%d amostras): mediana %.1f ms; P95 %.1f ms.</p>",
                          static_cast<unsigned>(sizes[group] / 1024), n, medianMs, p95Ms);
        }
        viewer.print("</html>");
    }
    viewer.stop();
}

bool getWifiPassword(char (&password)[64]) {
    Preferences prefs;
    if (!prefs.begin("balloone-wifi", false)) return false;
    const size_t desired = strlen(panel::wifiPassword);
    if (prefs.isKey("password")) prefs.getString("password", password, sizeof password);
    if (desired > 0) {
        if (strcmp(password, panel::wifiPassword) == 0) return true;
        strcpy(password, panel::wifiPassword);
        return prefs.putString("password", password) == desired;
    }
    if (strlen(password) >= 8) return true;
    snprintf(password, sizeof password, "%08lx%08lx", (unsigned long)esp_random(), (unsigned long)esp_random());
    return prefs.putString("password", password) == 16;
}

bool initCamera() {
    camera_config_t c{};
    c.pin_pwdn = -1; c.pin_reset = -1; c.pin_xclk = 21;
    c.pin_sccb_sda = 26; c.pin_sccb_scl = 27;
    c.pin_d0 = 4; c.pin_d1 = 5; c.pin_d2 = 18; c.pin_d3 = 19;
    c.pin_d4 = 36; c.pin_d5 = 39; c.pin_d6 = 34; c.pin_d7 = 35;
    c.pin_vsync = 25; c.pin_href = 23; c.pin_pclk = 22;
    c.xclk_freq_hz = 8000000; c.ledc_timer = LEDC_TIMER_0; c.ledc_channel = LEDC_CHANNEL_0;
    const bool hasPsram = psramFound();
    c.pixel_format = PIXFORMAT_JPEG;
    c.fb_location = hasPsram ? CAMERA_FB_IN_PSRAM : CAMERA_FB_IN_DRAM;
    c.frame_size = hasPsram ? FRAMESIZE_CIF : FRAMESIZE_QQVGA;
    Serial.printf("Camera: PSRAM livre %u bytes, buffer %s\n",
                  static_cast<unsigned>(ESP.getFreePsram()), hasPsram ? "PSRAM CIF 400x296" : "DRAM 160x120");
    c.jpeg_quality = 12;
    c.fb_count = 1;
    c.grab_mode = CAMERA_GRAB_WHEN_EMPTY;
    const esp_err_t result = esp_camera_init(&c);
    if (result != ESP_OK) Serial.printf("Camera: init falhou (%s)\n", esp_err_to_name(result));
    return result == ESP_OK;
}

esp_err_t page(httpd_req_t* req) {
    const size_t pathLength = strcspn(req->uri, "?");
    for (const auto& asset : panel::assets) {
        if (strlen(asset.path) != pathLength || strncmp(req->uri, asset.path, pathLength) != 0) continue;
        httpd_resp_set_type(req, asset.mime);
        httpd_resp_set_hdr(req, "Content-Encoding", "gzip");
        httpd_resp_set_hdr(req, "Cache-Control", "no-cache");
        return httpd_resp_send(req, reinterpret_cast<const char*>(asset.data), asset.size);
    }
    return httpd_resp_send_err(req, HTTPD_404_NOT_FOUND, "not found");
}

bool serve(int port, const char* path, httpd_method_t method, esp_err_t (*handler)(httpd_req_t*)) {
    httpd_handle_t server = nullptr;
    httpd_config_t config = HTTPD_DEFAULT_CONFIG();
    config.uri_match_fn = httpd_uri_match_wildcard;
    config.server_port = port;
    config.lru_purge_enable = true;
    config.ctrl_port += port - 80;
    httpd_uri_t route{};
    route.uri = path; route.method = method; route.handler = handler;
    if (httpd_start(&server, &config) != ESP_OK || httpd_register_uri_handler(server, &route) != ESP_OK) return false;
    if (port == 80) {
        httpd_uri_t ui{};
        ui.uri = "/*"; ui.method = HTTP_GET; ui.handler = page;
        return httpd_register_uri_handler(server, &ui) == ESP_OK;
    }
    return true;
}
}

void setup() {
    Serial.begin(115200);
    for (int i = 0; i < 4; ++i) {
        pinMode(pins[i], OUTPUT);
        digitalWrite(pins[i], LOW);
        ledcSetup(channels[i], 1000, 8);
        ledcWrite(channels[i], 0);
        ledcAttachPin(pins[i], channels[i]);
    }
    pinMode(powerLed, OUTPUT);
    pinMode(wifiLed, OUTPUT);
    digitalWrite(wifiLed, LOW);
    digitalWrite(powerLed, HIGH);
    if (xTaskCreate(motorTask, "motor", 3072, nullptr, 2, nullptr) != pdPASS) return;
    cameraReady = initCamera();
    apChannel = 6; // Fixed channel used in the stable diagnostic.
    WiFi.onEvent(indicateWifi);
    WiFi.mode(WIFI_AP);
    char password[64]{};
    if (!getWifiPassword(password)) {
        Serial.println("Wi-Fi: falha ao acessar a senha salva.");
        return;
    }
    if (!WiFi.softAP("Balloone", password, apChannel, false, 1)) return;
    Serial.printf("Wi-Fi Balloone / senha %s / IP %s\n", password, WiFi.softAPIP().toString().c_str());
    video.on("/teste-envio", HTTP_GET, compareVideoWrites);
    video.on("/stream", HTTP_GET, streamVideo);
    video.begin();
    Serial.printf("Camera %d / comandos %d / imagens %d\n", cameraReady,
                  serve(80, "/drive", HTTP_POST, command), serve(81, "/frame", HTTP_GET, frame));
}
void loop() { video.handleClient(); delay(2); }
