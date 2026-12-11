//go:build windows

package main

import (
	"fmt"
	"os"
	"path/filepath"
	"syscall"
	"unsafe"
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
	shell := syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW")
	verbo, _ := syscall.UTF16PtrFromString("open")
	alvo, err := syscall.UTF16PtrFromString(u)
	if err != nil {
		return err
	}
	r, _, _ := shell.Call(0, uintptr(unsafe.Pointer(verbo)), uintptr(unsafe.Pointer(alvo)), 0, 0, 1)
	if r <= 32 {
		return syscall.Errno(r)
	}
	return nil
}

func avisar(msg string) {
	caixa := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
	texto, _ := syscall.UTF16PtrFromString(msg)
	titulo, _ := syscall.UTF16PtrFromString("Rune Engine")
	caixa.Call(0, uintptr(unsafe.Pointer(texto)), uintptr(unsafe.Pointer(titulo)), 0x30)
}

func abrirJogoApp(u string, w, h int, pasta string) bool {
	return false
}

func criarAtalho(nome, pasta, icone string) error {
	return fmt.Errorf("o atalho é só pro Linux")
}
