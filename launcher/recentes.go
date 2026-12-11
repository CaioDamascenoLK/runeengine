package main

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

const limiteRecentes = 12

type recente struct {
	Caminho  string    `json:"caminho"`
	Nome     string    `json:"nome"`
	Data     time.Time `json:"data"`
	Tipo     string    `json:"tipo"`
	Faltando bool      `json:"faltando,omitempty"`
}

var recentesMu sync.Mutex

func configRune() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(dir, "RuneEngine"), nil
}

func lerRecentes(arq string) ([]recente, error) {
	lista := []recente{}
	b, err := os.ReadFile(arq)
	if os.IsNotExist(err) {
		return lista, nil
	}
	if err != nil {
		return nil, err
	}
	if err := json.Unmarshal(b, &lista); err != nil {
		return nil, err
	}
	if lista == nil {
		lista = []recente{}
	}
	return lista, nil
}

func arquivoProjetoExiste(p string) bool {
	fi, err := os.Stat(p)
	return err == nil && fi.Mode().IsRegular()
}

func caminhosIguais(a, b string) bool {
	rel, err := filepath.Rel(a, b)
	return err == nil && rel == "."
}

func rotaRecentes(w http.ResponseWriter, r *http.Request) {
	if !hostOK(r) || !tokenOK(r) || r.Header.Get("X-Rune") == "" {
		http.Error(w, "não", http.StatusForbidden)
		return
	}
	acao := strings.TrimPrefix(r.URL.Path, "/rune/recentes")
	if (acao == "" && r.Method != http.MethodGet) || (acao != "" && r.Method != http.MethodPost) {
		http.Error(w, "método inválido", http.StatusMethodNotAllowed)
		return
	}
	var item recente
	if acao != "" {
		dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10))
		if dec.Decode(&item) != nil || !filepath.IsAbs(item.Caminho) {
			http.Error(w, "caminho inválido", http.StatusBadRequest)
			return
		}
		item.Caminho = filepath.Clean(item.Caminho)
	}
	recentesMu.Lock()
	defer recentesMu.Unlock()
	if err := atenderRecentes(w, acao, item); err != nil {
		http.Error(w, "não deu pra acessar os projetos recentes: "+err.Error(), http.StatusInternalServerError)
	}
}

func atenderRecentes(w http.ResponseWriter, acao string, item recente) error {
	dir, err := configRune()
	if err != nil {
		return err
	}
	arq := filepath.Join(dir, "recentes.json")
	lista, err := lerRecentes(arq)
	if err != nil {
		return err
	}
	if acao == "" {
		for i := range lista {
			lista[i].Faltando = !arquivoProjetoExiste(lista[i].Caminho)
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		json.NewEncoder(w).Encode(lista)
		return nil
	}
	pos := -1
	for i, v := range lista {
		if caminhosIguais(v.Caminho, item.Caminho) {
			pos = i
			break
		}
	}
	switch acao {
	case "/abrir":
		if pos < 0 || !arquivoProjetoExiste(lista[pos].Caminho) {
			http.Error(w, "projeto recente não encontrado", http.StatusNotFound)
			return nil
		}
		st.mu.Lock()
		st.liberados[lista[pos].Caminho] = true
		st.mu.Unlock()
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"caminho": lista[pos].Caminho})
		return nil
	case "/tirar":
		if pos >= 0 {
			lista = append(lista[:pos], lista[pos+1:]...)
		}
	case "/registrar":
		st.mu.Lock()
		liberado := st.liberados[item.Caminho]
		st.mu.Unlock()
		if !liberado || !arquivoProjetoExiste(item.Caminho) {
			http.Error(w, "arquivo do projeto não liberado", http.StatusForbidden)
			return nil
		}
		if item.Tipo != "arquivo" && item.Tipo != "pasta" {
			http.Error(w, "tipo de projeto inválido", http.StatusBadRequest)
			return nil
		}
		if item.Nome == "" {
			item.Nome = filepath.Base(item.Caminho)
		}
		item.Data = time.Now()
		item.Faltando = false
		if pos >= 0 {
			lista = append(lista[:pos], lista[pos+1:]...)
		}
		lista = append([]recente{item}, lista...)
	default:
		http.NotFound(w, nil)
		return nil
	}
	if len(lista) > limiteRecentes {
		lista = lista[:limiteRecentes]
	}
	b, err := json.MarshalIndent(lista, "", "  ")
	if err != nil {
		return err
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	if err := gravarAtomico(arq, b); err != nil {
		return err
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}
