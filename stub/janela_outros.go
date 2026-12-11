//go:build !windows

package main

var (
	subpastaDados = ""
	classeJanela  = ""
)

func janelaPropria(u string, largura, altura int, maximizar bool, nomeJanela string) bool {
	return false
}

func janelaEmOutroProcesso(u string, w, h int, maximizar bool, nome, dados, token string, viva func() bool) bool {
	return false
}

func filhoJanela() {}

func trazerJanela() bool {
	return false
}

func fecharJanela() bool {
	return false
}

func janelaViu() {}
