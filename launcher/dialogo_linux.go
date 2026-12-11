package main

import (
	"errors"
	"os/exec"
	"strings"
)

func dialogoNativo(d pedidoDialogo) (string, error) {
	if zenity, err := exec.LookPath("zenity"); err == nil {
		args := []string{"--file-selection", "--title=" + d.Titulo}
		switch d.Tipo {
		case "salvar":
			args = append(args, "--save", "--confirm-overwrite", "--filename="+d.Nome)
		case "pasta":
			args = append(args, "--directory")
		}
		for _, f := range d.Filtros {
			args = append(args, "--file-filter="+f.Nome+" | "+f.padrao(" "))
		}
		return resultadoDialogo(zenity, args)
	}
	if kdialog, err := exec.LookPath("kdialog"); err == nil {
		args := []string{"--title", d.Titulo}
		switch d.Tipo {
		case "salvar":
			args = append(args, "--getsavefilename", "./"+d.Nome)
		case "pasta":
			args = append(args, "--getexistingdirectory", ".")
		default:
			args = append(args, "--getopenfilename", ".")
		}
		if len(d.Filtros) > 0 {
			filtros := make([]string, 0, len(d.Filtros))
			for _, f := range d.Filtros {
				filtros = append(filtros, f.padrao(" ")+"|"+f.Nome)
			}
			args = append(args, strings.Join(filtros, "\n"))
		}
		return resultadoDialogo(kdialog, args)
	}
	return "", errDialogoIndisponivel
}

func resultadoDialogo(programa string, args []string) (string, error) {
	out, err := exec.Command(programa, args...).Output()
	var saida *exec.ExitError
	if errors.As(err, &saida) && saida.ExitCode() == 1 && len(saida.Stderr) == 0 {
		return "", nil
	}
	if err != nil {
		return "", errDialogoIndisponivel
	}
	return strings.TrimSuffix(strings.TrimSuffix(string(out), "\n"), "\r"), nil
}
