//go:build !windows

package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
)

func pastaPadrao() string {
	return filepath.Join(os.TempDir(), "Rune Engine")
}

func abrirJanela(u string) bool {
	fmt.Println("instalador em", u)
	if c := os.Getenv("RUNE_NAVEGADOR"); c != "" {
		return exec.Command(c, u).Start() == nil
	}
	return true
}

func avisar(msg string) {
	fmt.Fprintln(os.Stderr, msg)
}

func perguntar(msg string) bool {
	fmt.Fprintln(os.Stderr, msg)
	return false
}

func registrar(dest string, o opcoes, total int64) ([]string, error) {
	return []string{}, nil
}
