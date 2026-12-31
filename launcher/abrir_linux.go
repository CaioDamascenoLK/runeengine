//go:build linux

package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

func acharNavegador() string {
	if v := os.Getenv("RUNE_NAVEGADOR"); v != "" {
		return v
	}
	for _, n := range []string{"google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "microsoft-edge-stable", "brave-browser", "brave", "vivaldi-stable", "vivaldi", "opera"} {
		if p, err := exec.LookPath(n); err == nil {
			return p
		}
	}
	casa, _ := os.UserHomeDir()
	for _, p := range []string{
		"/var/lib/flatpak/exports/bin/com.google.Chrome",
		"/var/lib/flatpak/exports/bin/org.chromium.Chromium",
		"/var/lib/flatpak/exports/bin/com.microsoft.Edge",
		"/var/lib/flatpak/exports/bin/com.brave.Browser",
		filepath.Join(casa, ".local/share/flatpak/exports/bin/com.google.Chrome"),
		filepath.Join(casa, ".local/share/flatpak/exports/bin/org.chromium.Chromium"),
		filepath.Join(casa, ".local/share/flatpak/exports/bin/com.microsoft.Edge"),
		filepath.Join(casa, ".local/share/flatpak/exports/bin/com.brave.Browser"),
		"/snap/bin/chromium",
	} {
		if st, err := os.Stat(p); err == nil && !st.IsDir() {
			return p
		}
	}
	return ""
}

func dadosLinux() string {
	if d := os.Getenv("XDG_DATA_HOME"); d != "" {
		return d
	}
	casa, err := os.UserHomeDir()
	if err != nil {
		return os.TempDir()
	}
	return filepath.Join(casa, ".local", "share")
}

func rodarNavegador(nav string, args []string) bool {
	if os.Geteuid() == 0 {
		args = append(args, "--no-sandbox")
	}
	args = append(args, strings.Fields(os.Getenv("RUNE_NAVEGADOR_ARGS"))...)
	cmd := exec.Command(nav, args...)
	cmd.Stdin = nil
	cmd.Stdout = nil
	cmd.Stderr = nil
	if cmd.Start() != nil {
		return false
	}
	go cmd.Wait()
	return true
}

func abrirPadrao(u string) error {
	return exec.Command("xdg-open", u).Start()
}

func avisar(msg string) {
	fmt.Fprintln(os.Stderr, msg)
	if os.Getenv("DISPLAY") == "" && os.Getenv("WAYLAND_DISPLAY") == "" {
		return
	}
	if p, err := exec.LookPath("zenity"); err == nil {
		exec.Command(p, "--info", "--title=Rune Engine", "--no-wrap", "--text="+msg).Run()
		return
	}
	if p, err := exec.LookPath("kdialog"); err == nil {
		exec.Command(p, "--title", "Rune Engine", "--msgbox", msg).Run()
		return
	}
	if p, err := exec.LookPath("notify-send"); err == nil {
		exec.Command(p, "Rune Engine", msg).Run()
	}
}

func navegadoresApp() []string {
	return nil
}

func abrirJanelaApp(u string) bool {
	nav := acharNavegador()
	if nav == "" {
		return false
	}
	perfil := filepath.Join(dadosLinux(), "RuneEngine", "janela")
	os.MkdirAll(perfil, 0o755)
	return rodarNavegador(nav, []string{"--app=" + u, "--user-data-dir=" + perfil, "--class=RuneEngine", "--name=RuneEngine", "--no-first-run", "--no-default-browser-check", "--start-maximized", "--disable-features=Translate,TranslateUI", "--enable-unsafe-swiftshader"})
}

func semJanelaApp() {
	avisar("Não achei o Google Chrome nem o Chromium, então a Rune Engine vai abrir no seu navegador padrão.\nPra ela abrir na janela própria, instale o Chrome, o Chromium, o Edge ou o Brave.")
}

func desinstalar(calado bool) {
	avisar("Pra desinstalar no Linux, rode: ~/.local/share/RuneEngine/desinstalar.sh")
}
