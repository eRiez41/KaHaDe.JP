package handlers

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/netip"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"
)

type visitRequest struct {
	Page            string  `json:"page"`
	Hash            string  `json:"hash"`
	Model           string  `json:"model"`
	Platform        string  `json:"platform"`
	PlatformVersion string  `json:"platformVersion"`
	Architecture    string  `json:"architecture"`
	Screen          string  `json:"screen"`
	PixelRatio      float64 `json:"pixelRatio"`
	TouchPoints     int     `json:"touchPoints"`
	Mobile          bool    `json:"mobile"`
}

// RecordVisit logs one page visit from the browser. The frontend sends this
// beacon on every route change, so the terminal shows who opened which page
// even though the app itself is served by Vite behind ngrok.
func RecordVisit(c *fiber.Ctx) error {
	var body visitRequest
	_ = c.BodyParser(&body)

	ip := clientIP(c)
	userAgent := c.Get(fiber.HeaderUserAgent)
	device, osName, browser := describeUserAgent(userAgent)

	model := deviceModel(userAgent, body.Model)
	if strings.TrimSpace(body.Platform) != "" {
		osName = strings.TrimSpace(body.Platform)
	}
	if body.Mobile && device == "Desktop" {
		device = "Mobile"
	}

	page := strings.TrimSpace(body.Page)
	if page == "" {
		page = strings.TrimSpace(body.Hash)
	}
	if page == "" {
		page = "(tidak diketahui)"
	}

	attrs := []any{
		"ip", ip,
		"page", page,
		"device", device,
		"os", osName,
		"browser", browser,
		"location", resolveLocation(ip),
	}
	if model != "" {
		attrs = append(attrs, "model", model)
	}
	if screen := strings.TrimSpace(body.Screen); screen != "" {
		attrs = append(attrs, "screen", screen)
	}

	slog.Info("visit", attrs...)
	return c.SendStatus(fiber.StatusNoContent)
}

// deviceModel prefers the model reported by User-Agent Client Hints (Android
// Chrome exposes the real model, e.g. "SM-S918B"). Browsers that hide it fall
// back to the model embedded in the user-agent, if it is not masked.
func deviceModel(userAgent, hint string) string {
	if model := strings.TrimSpace(hint); model != "" {
		return model
	}
	return modelFromUserAgent(userAgent)
}

// modelFromUserAgent extracts e.g. "Pixel 8" from
// "Mozilla/5.0 (Linux; Android 14; Pixel 8) ...". Chrome on Android often
// replaces the model with "K", which carries no information, so it is skipped.
func modelFromUserAgent(userAgent string) string {
	if !strings.Contains(strings.ToLower(userAgent), "android") {
		return ""
	}

	open := strings.Index(userAgent, "(")
	closeIdx := strings.Index(userAgent, ")")
	if open < 0 || closeIdx <= open {
		return ""
	}

	parts := strings.Split(userAgent[open+1:closeIdx], ";")
	if len(parts) < 3 {
		return ""
	}

	for _, part := range parts[2:] {
		value := strings.TrimSpace(part)
		lower := strings.ToLower(value)
		if value == "" || lower == "k" || lower == "wv" || lower == "mobile" ||
			strings.HasPrefix(lower, "build/") {
			continue
		}
		return value
	}
	return ""
}

// clientIP prefers the original client address forwarded by ngrok/Vite.
func clientIP(c *fiber.Ctx) string {
	if forwarded := c.Get("X-Forwarded-For"); forwarded != "" {
		for _, part := range strings.Split(forwarded, ",") {
			ip := strings.TrimSpace(part)
			if ip != "" && ip != "::1" && ip != "127.0.0.1" {
				return ip
			}
		}
	}

	if realIP := strings.TrimSpace(c.Get("X-Real-IP")); realIP != "" {
		return realIP
	}
	return c.IP()
}

// describeUserAgent turns a raw user-agent string into coarse device, OS, and
// browser labels without adding a parsing dependency.
func describeUserAgent(userAgent string) (device, osName, browser string) {
	ua := strings.ToLower(userAgent)

	device = "Desktop"
	switch {
	case strings.Contains(ua, "ipad"),
		strings.Contains(ua, "tablet"),
		strings.Contains(ua, "android") && !strings.Contains(ua, "mobile"):
		device = "Tablet"
	case strings.Contains(ua, "iphone"),
		strings.Contains(ua, "ipod"),
		strings.Contains(ua, "mobile"),
		strings.Contains(ua, "android"):
		device = "Mobile"
	}

	osName = "Tidak diketahui"
	switch {
	case strings.Contains(ua, "windows nt"):
		osName = "Windows"
	case strings.Contains(ua, "android"):
		osName = "Android"
	case strings.Contains(ua, "iphone"), strings.Contains(ua, "ipad"), strings.Contains(ua, "ipod"):
		osName = "iOS"
	case strings.Contains(ua, "cros"):
		osName = "ChromeOS"
	case strings.Contains(ua, "mac os x"), strings.Contains(ua, "macintosh"):
		osName = "macOS"
	case strings.Contains(ua, "linux"):
		osName = "Linux"
	}

	browser = "Tidak diketahui"
	switch {
	case strings.Contains(ua, "edg/"):
		browser = "Edge"
	case strings.Contains(ua, "opr/"), strings.Contains(ua, "opera"):
		browser = "Opera"
	case strings.Contains(ua, "firefox/"):
		browser = "Firefox"
	case strings.Contains(ua, "chrome/"), strings.Contains(ua, "crios/"):
		browser = "Chrome"
	case strings.Contains(ua, "safari/"):
		browser = "Safari"
	}

	return device, osName, browser
}

const locationTTL = 6 * time.Hour

var (
	geoClient = &http.Client{Timeout: 2 * time.Second}

	locationMu    sync.Mutex
	locationCache = make(map[string]locationEntry)
)

type locationEntry struct {
	value   string
	expires time.Time
}

// resolveLocation maps a public IP to "Kota, Negara". Private/local IPs and
// failed lookups return "-" so logging never fails because of geolocation.
func resolveLocation(ip string) string {
	addr, err := netip.ParseAddr(ip)
	if err != nil || addr.IsPrivate() || addr.IsLoopback() ||
		addr.IsLinkLocalUnicast() || addr.IsUnspecified() {
		return "-"
	}

	key := addr.String()
	locationMu.Lock()
	if entry, ok := locationCache[key]; ok && time.Now().Before(entry.expires) {
		locationMu.Unlock()
		return entry.value
	}
	locationMu.Unlock()

	value := lookupLocation(key)

	locationMu.Lock()
	locationCache[key] = locationEntry{value: value, expires: time.Now().Add(locationTTL)}
	locationMu.Unlock()
	return value
}

func lookupLocation(ip string) string {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	requestURL := "https://ipwho.is/" + url.PathEscape(ip)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, requestURL, nil)
	if err != nil {
		return "-"
	}

	resp, err := geoClient.Do(req)
	if err != nil {
		return "-"
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "-"
	}

	var payload struct {
		Success bool   `json:"success"`
		City    string `json:"city"`
		Country string `json:"country"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&payload); err != nil || !payload.Success {
		return "-"
	}

	city := strings.TrimSpace(payload.City)
	country := strings.TrimSpace(payload.Country)
	switch {
	case city != "" && country != "":
		return city + ", " + country
	case country != "":
		return country
	default:
		return "-"
	}
}
