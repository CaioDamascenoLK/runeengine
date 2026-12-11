//go:build !windows && !linux

package main

func dialogoNativo(d pedidoDialogo) (string, error) {
	return "", errDialogoIndisponivel
}
