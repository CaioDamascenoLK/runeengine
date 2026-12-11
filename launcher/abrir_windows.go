//go:build windows

package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

const hkcu = uintptr(0x80000001)

var (
	user32       = syscall.NewLazyDLL("user32.dll")
	shell32      = syscall.NewLazyDLL("shell32.dll")
	advapi32     = syscall.NewLazyDLL("advapi32.dll")
	caixaMsg     = user32.NewProc("MessageBoxW")
	execShell    = shell32.NewProc("ShellExecuteW")
	mudouAssoc   = shell32.NewProc("SHChangeNotify")
	regApagarArv = advapi32.NewProc("RegDeleteTreeW")
)

func navegadoresApp() []string {
	bases := []string{os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)"), os.Getenv("LocalAppData")}
	var lista []string
	for _, rel := range []string{`Google\Chrome\Application\chrome.exe`, `Microsoft\Edge\Application\msedge.exe`, `BraveSoftware\Brave-Browser\Application\brave.exe`} {
		for _, b := range bases {
			if b != "" {
				lista = append(lista, filepath.Join(b, rel))
			}
		}
	}
	return lista
}

func abrirPadrao(u string) error {
	verbo, _ := syscall.UTF16PtrFromString("open")
	alvo, err := syscall.UTF16PtrFromString(u)
	if err != nil {
		return err
	}
	r, _, _ := execShell.Call(0, uintptr(unsafe.Pointer(verbo)), uintptr(unsafe.Pointer(alvo)), 0, 0, 1)
	if r <= 32 {
		return syscall.Errno(r)
	}
	return nil
}

func caixa(msg string, tipo uintptr) uintptr {
	texto, _ := syscall.UTF16PtrFromString(msg)
	titulo, _ := syscall.UTF16PtrFromString("Rune Engine")
	r, _, _ := caixaMsg.Call(0, uintptr(unsafe.Pointer(texto)), uintptr(unsafe.Pointer(titulo)), tipo)
	return r
}

func avisar(msg string) {
	caixa(msg, 0x40)
}

func perguntar(msg string) bool {
	return caixa(msg, 0x24) == 6
}

func apagarChave(k string) {
	p, err := syscall.UTF16PtrFromString(k)
	if err != nil {
		return
	}
	regApagarArv.Call(hkcu, uintptr(unsafe.Pointer(p)))
}

func desinstalar() {
	if !perguntar("Remover a Rune Engine deste computador?\n\nSeus projetos .rune continuam onde estão.") {
		return
	}
	exe, _ := os.Executable()
	pasta := filepath.Dir(exe)
	apagarChave(`Software\Classes\.rune`)
	apagarChave(`Software\Classes\RuneEngine.Projeto`)
	apagarChave(`Software\Microsoft\Windows\CurrentVersion\Uninstall\RuneEngine`)
	if b, err := os.ReadFile(filepath.Join(pasta, "atalhos.txt")); err == nil {
		for _, l := range strings.Split(string(b), "\n") {
			l = strings.TrimSpace(l)
			if strings.HasSuffix(strings.ToLower(l), ".lnk") {
				os.Remove(l)
			}
		}
	}
	mudouAssoc.Call(0x08000000, 0, 0, 0)
	if strings.EqualFold(filepath.Base(pasta), "Rune Engine") {
		c := exec.Command("cmd.exe")
		c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000, CmdLine: `cmd.exe /c ping -n 3 127.0.0.1 >nul & rmdir /s /q "` + pasta + `"`}
		c.Start()
	}
	avisar("A Rune Engine foi removida.")
}

func abrirJanelaApp(u string) bool {
	return false
}

func semJanelaApp() {}
