package main

import (
	"bytes"
	"crypto/sha256"
	"fmt"
	"strings"
	"testing"
)

func TestVersoes(t *testing.T) {
	for _, caso := range []struct {
		nova, atual string
		esperado    bool
	}{
		{"v1.31.10", "1.31.5", true},
		{"v2.0.0", "1.99.99", true},
		{"v1.31.5", "1.31.5", false},
		{"v1.31.4", "1.31.5", false},
		{"v1.32.0-beta.1", "1.31.5", false},
		{"v1.32", "1.31.5", false},
	} {
		if versaoNova(caso.nova, caso.atual) != caso.esperado {
			t.Errorf("comparação inesperada: %s e %s", caso.nova, caso.atual)
		}
	}
}

func TestConferenciaExe(t *testing.T) {
	fonte := "executável da Rune"
	correto := fmt.Sprintf("%x", sha256.Sum256([]byte(fonte)))
	arquivo := correto + "  RuneEngine.exe\r\n"
	hash, err := shaExe(strings.NewReader(arquivo))
	if err != nil || hash != correto {
		t.Fatalf("leitura do SHA-256: %s, %v", hash, err)
	}
	if _, err := shaExe(strings.NewReader(arquivo + arquivo)); err == nil {
		t.Fatal("aceitou SHA-256 duplicado")
	}
	if _, err := shaExe(strings.NewReader("sem exe")); err == nil {
		t.Fatal("aceitou manifesto sem executável")
	}
	var dest bytes.Buffer
	tam := int64(len(fonte))
	if err := copiarExe(&dest, strings.NewReader(fonte), tam, hash); err != nil || dest.String() != fonte {
		t.Fatalf("cópia válida: %v", err)
	}
	if copiarExe(&dest, strings.NewReader(fonte+"a"), tam, hash) == nil {
		t.Fatal("aceitou executável maior que o declarado")
	}
	if copiarExe(&dest, strings.NewReader("X"+fonte[1:]), tam, hash) == nil {
		t.Fatal("aceitou executável com SHA-256 diferente")
	}
}
