package main

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
)

type filtroDialogo struct {
	Nome string   `json:"nome"`
	Ext  []string `json:"ext"`
}

type pedidoDialogo struct {
	Tipo     string          `json:"tipo"`
	Titulo   string          `json:"titulo"`
	Nome     string          `json:"nome"`
	Extensao string          `json:"extensao"`
	Filtros  []filtroDialogo `json:"filtros"`
	Projeto  string          `json:"projeto"`
}

var (
	dialogoMu              sync.Mutex
	errDialogoIndisponivel = errors.New("diálogo nativo indisponível")
	extDialogo             = regexp.MustCompile(`^\.[a-zA-Z0-9]+$`)
)

func nomeDialogoValido(nome string) bool {
	return nome != "" && nome != "." && nome != ".." &&
		!strings.ContainsAny(nome, "\\/:\"<>|?*\x00\r\n") && !strings.HasSuffix(nome, ".") && !strings.HasSuffix(nome, " ")
}

func (d pedidoDialogo) valido() bool {
	if strings.ContainsRune(d.Titulo, 0) || (d.Nome != "" && !nomeDialogoValido(d.Nome)) ||
		(d.Extensao != "" && !extDialogo.MatchString(d.Extensao)) {
		return false
	}
	for _, f := range d.Filtros {
		if len(f.Ext) == 0 || strings.ContainsAny(f.Nome, "|\x00\r\n") {
			return false
		}
		for _, e := range f.Ext {
			if !extDialogo.MatchString(e) {
				return false
			}
		}
	}
	switch d.Tipo {
	case "abrir", "salvar":
		return d.Projeto == ""
	case "pasta":
		return d.Projeto == "" || nomeDialogoValido(d.Projeto)
	}
	return false
}

func (f filtroDialogo) padrao(sep string) string {
	padroes := make([]string, len(f.Ext))
	for i, e := range f.Ext {
		padroes[i] = "*" + e
	}
	return strings.Join(padroes, sep)
}

func rotaDialogo(w http.ResponseWriter, r *http.Request) {
	if !hostOK(r) || r.Header.Get("X-Rune") != st.token || st.token == "" || r.Method != http.MethodPost {
		http.Error(w, "não", http.StatusForbidden)
		return
	}
	var d pedidoDialogo
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10))
	if dec.Decode(&d) != nil || dec.Decode(new(any)) != io.EOF || !d.valido() {
		http.Error(w, "pedido de diálogo inválido", http.StatusBadRequest)
		return
	}
	if !dialogoMu.TryLock() {
		http.Error(w, "já tem um diálogo aberto", http.StatusConflict)
		return
	}
	defer dialogoMu.Unlock()
	p, err := escolherDialogo(d)
	if errors.Is(err, errDialogoIndisponivel) {
		http.Error(w, err.Error(), http.StatusNotImplemented)
		return
	}
	if err == nil && p != "" {
		p, err = liberarDialogo(d, p)
	}
	if err != nil {
		http.Error(w, err.Error(), http.StatusUnprocessableEntity)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(map[string]string{"caminho": p})
}

func escolherDialogo(d pedidoDialogo) (string, error) {
	if p, ok := os.LookupEnv("RUNE_TESTE_DIALOGO"); ok {
		return p, nil
	}
	return dialogoNativo(d)
}

func liberarDialogo(d pedidoDialogo, p string) (string, error) {
	if !filepath.IsAbs(p) {
		return "", errors.New("o diálogo precisa devolver um caminho absoluto")
	}
	p = filepath.Clean(p)
	if d.Tipo == "salvar" {
		if d.Extensao != "" && filepath.Ext(p) == "" {
			p += d.Extensao
			if _, err := os.Lstat(p); !os.IsNotExist(err) {
				return "", errors.New("escolha o arquivo com a extensão para confirmar a substituição")
			}
		}
	} else {
		fi, err := os.Stat(p)
		if err != nil {
			return "", err
		}
		if fi.IsDir() {
			if d.Projeto == "" {
				p, err = manifestoDaPasta(p)
			} else {
				p, err = novaPastaProjeto(p, d.Projeto)
			}
			if err != nil {
				return "", err
			}
		} else if d.Tipo == "pasta" || !fi.Mode().IsRegular() {
			return "", errors.New("o caminho escolhido não tem o tipo esperado")
		}
	}
	st.mu.Lock()
	st.liberados[p] = true
	if d.Projeto != "" {
		st.pastas[filepath.Dir(p)] = true
	}
	st.mu.Unlock()
	return p, nil
}

func manifestoDaPasta(p string) (string, error) {
	es, err := os.ReadDir(p)
	if err != nil {
		return "", err
	}
	for _, e := range es {
		if !e.Type().IsRegular() || !strings.EqualFold(filepath.Ext(e.Name()), ".rune") {
			continue
		}
		arq := filepath.Join(p, e.Name())
		f, err := os.Open(arq)
		if err != nil {
			continue
		}
		b, err := io.ReadAll(io.LimitReader(f, 8<<20))
		f.Close()
		if err == nil && ehPasta(b) {
			return arq, nil
		}
	}
	return "", errors.New("a pasta não tem um projeto da Rune")
}

func novaPastaProjeto(p, nome string) (string, error) {
	for n := 1; ; n++ {
		sub := nome
		if n > 1 {
			sub += " " + strconv.Itoa(n)
		}
		raiz := filepath.Join(p, sub)
		err := os.Mkdir(raiz, 0o755)
		if os.IsExist(err) {
			continue
		}
		if err != nil {
			return "", err
		}
		return filepath.Join(raiz, nome+".rune"), nil
	}
}
