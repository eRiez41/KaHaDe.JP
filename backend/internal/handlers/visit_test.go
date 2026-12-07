package handlers

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gofiber/fiber/v2"
)

func TestRecordVisitAcceptsBeacon(t *testing.T) {
	app := newTestApp(t)

	status, _ := doJSON(t, app, http.MethodPost, "/api/visit", map[string]string{
		"page":     "#/kanji",
		"model":    "SM-S918B",
		"platform": "Android",
		"screen":   "390x844",
	})
	if status != http.StatusNoContent {
		t.Fatalf("visit status = %d, want 204", status)
	}
}

func TestDeviceModel(t *testing.T) {
	cases := []struct {
		name string
		ua   string
		hint string
		want string
	}{
		{
			name: "hint wins",
			ua:   "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/155.0.0.0 Mobile Safari/537.36",
			hint: "SM-S918B",
			want: "SM-S918B",
		},
		{
			name: "fallback to user agent",
			ua:   "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36",
			want: "Pixel 8",
		},
		{
			name: "masked android model",
			ua:   "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/155.0.0.0 Mobile Safari/537.36",
			want: "",
		},
		{
			name: "desktop has no model",
			ua:   "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
			want: "",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := deviceModel(tc.ua, tc.hint); got != tc.want {
				t.Fatalf("deviceModel = %q, want %q", got, tc.want)
			}
		})
	}
}

func TestClientIPPrefersForwardedFor(t *testing.T) {
	app := fiber.New()
	app.Get("/ip", func(c *fiber.Ctx) error {
		return c.SendString(clientIP(c))
	})

	req := httptest.NewRequest(http.MethodGet, "/ip", nil)
	req.Header.Set("X-Forwarded-For", "203.0.113.9, 127.0.0.1")
	resp, err := app.Test(req, 5000)
	if err != nil {
		t.Fatalf("request ip: %v", err)
	}
	defer resp.Body.Close()

	buf := make([]byte, 64)
	n, _ := resp.Body.Read(buf)
	if got := string(buf[:n]); got != "203.0.113.9" {
		t.Fatalf("clientIP = %q, want 203.0.113.9", got)
	}
}

func TestResolveLocationSkipsPrivateIPs(t *testing.T) {
	for _, ip := range []string{"127.0.0.1", "10.0.0.1", "192.168.1.10", "::1", "bukan-ip"} {
		if got := resolveLocation(ip); got != "-" {
			t.Fatalf("resolveLocation(%q) = %q, want -", ip, got)
		}
	}
}

func TestDescribeUserAgent(t *testing.T) {
	cases := []struct {
		name    string
		ua      string
		device  string
		osName  string
		browser string
	}{
		{
			name:    "android chrome",
			ua:      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
			device:  "Mobile",
			osName:  "Android",
			browser: "Chrome",
		},
		{
			name:    "iphone safari",
			ua:      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1",
			device:  "Mobile",
			osName:  "iOS",
			browser: "Safari",
		},
		{
			name:    "windows edge",
			ua:      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0",
			device:  "Desktop",
			osName:  "Windows",
			browser: "Edge",
		},
		{
			name:    "linux firefox",
			ua:      "Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0",
			device:  "Desktop",
			osName:  "Linux",
			browser: "Firefox",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			device, osName, browser := describeUserAgent(tc.ua)
			if device != tc.device || osName != tc.osName || browser != tc.browser {
				t.Fatalf(
					"describeUserAgent = (%q, %q, %q), want (%q, %q, %q)",
					device, osName, browser, tc.device, tc.osName, tc.browser,
				)
			}
		})
	}
}
