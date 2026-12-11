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

func abrirJogoApp(u string, w, h int, pasta string) bool {
	nav := acharNavegador()
	if nav == "" {
		return false
	}
	perfil := filepath.Join(dadosLinux(), "RuneGames", pasta, "navegador")
	os.MkdirAll(perfil, 0o755)
	classe := strings.ReplaceAll(pasta, " ", "")
	return rodarNavegador(nav, []string{"--app=" + u, "--user-data-dir=" + perfil, "--class=" + classe, "--name=" + classe, fmt.Sprintf("--window-size=%d,%d", w, h), "--allow-file-access-from-files", "--autoplay-policy=no-user-gesture-required", "--no-first-run", "--no-default-browser-check", "--disable-features=Translate,TranslateUI", "--enable-unsafe-swiftshader"})
}

func criarAtalho(nome, pasta, icone string) error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	if real, err := filepath.EvalSymlinks(exe); err == nil {
		exe = real
	}
	apps := filepath.Join(dadosLinux(), "applications")
	if err := os.MkdirAll(apps, 0o755); err != nil {
		return err
	}
	classe := strings.ReplaceAll(pasta, " ", "")
	limpo := strings.NewReplacer("\n", " ", "\r", " ").Replace(nome)
	txt := "[Desktop Entry]\nType=Application\nName=" + limpo + "\nComment=Feito na Rune Engine\nExec=\"" + strings.ReplaceAll(exe, "\"", "\\\"") + "\"\nTerminal=false\nCategories=Game;\nStartupWMClass=" + classe + "\n"
	if icone != "" {
		nomeIcone := "rune-" + strings.ToLower(classe)
		dir := filepath.Join(dadosLinux(), "icons", "hicolor", "256x256", "apps")
		if b, err := os.ReadFile(icone); err == nil && os.MkdirAll(dir, 0o755) == nil && os.WriteFile(filepath.Join(dir, nomeIcone+".png"), b, 0o644) == nil {
			txt += "Icon=" + nomeIcone + "\n"
			if p, err := exec.LookPath("gtk-update-icon-cache"); err == nil {
				exec.Command(p, "-q", "-t", filepath.Join(dadosLinux(), "icons", "hicolor")).Run()
			}
		} else {
			txt += "Icon=" + icone + "\n"
		}
	}
	arq := filepath.Join(apps, "rune-"+strings.ToLower(classe)+".desktop")
	if err := os.WriteFile(arq, []byte(txt), 0o755); err != nil {
		return err
	}
	if p, err := exec.LookPath("update-desktop-database"); err == nil {
		exec.Command(p, apps).Run()
	}
	fmt.Println("Atalho criado:", arq)
	return nil
}
