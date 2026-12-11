//go:build !windows && !linux

package main

import (
	"fmt"
	"os"
	"os/exec"
	"runtime"
)

func navegadoresApp() []string {
	return nil
}

func abrirPadrao(u string) error {
	cmd := "xdg-open"
	if runtime.GOOS == "darwin" {
		cmd = "open"
	}
	return exec.Command(cmd, u).Start()
}

func avisar(msg string) {
	fmt.Fprintln(os.Stderr, msg)
}

func abrirJogoApp(u string, w, h int, pasta string) bool {
	return false
}

func criarAtalho(nome, pasta, icone string) error {
	return fmt.Errorf("o atalho é só pro Linux")
}
