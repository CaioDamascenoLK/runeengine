package main

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"sync"
	"time"
)

const formatoNomeBackup = "20060102-150405"

var (
	backupMu   sync.Mutex
	idBackup   = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,128}$`)
	nomeBackup = regexp.MustCompile(`^[0-9]{8}-[0-9]{6}\.rune$`)
)

type entradaBackup struct {
	ID   string    `json:"id"`
	Arq  string    `json:"arquivo"`
	Data time.Time `json:"data"`
}

func listarBackups(dir, id string, depois time.Time) ([]entradaBackup, error) {
	lista := []entradaBackup{}
	es, err := os.ReadDir(filepath.Join(dir, id))
	if os.IsNotExist(err) {
		return lista, nil
	}
	if err != nil {
		return nil, err
	}
	for _, e := range es {
		if !e.Type().IsRegular() || !nomeBackup.MatchString(e.Name()) {
			continue
		}
		fi, err := e.Info()
		if err != nil || !fi.ModTime().After(depois) {
			continue
		}
		lista = append(lista, entradaBackup{id, e.Name(), fi.ModTime()})
	}
	sort.Slice(lista, func(i, j int) bool {
		return lista[i].Data.After(lista[j].Data)
	})
	return lista, nil
}

func rotaBackup(w http.ResponseWriter, r *http.Request) {
	if !hostOK(r) || !tokenOK(r) || r.Header.Get("X-Rune") == "" {
		http.Error(w, "não", http.StatusForbidden)
		return
	}
	q := r.URL.Query()
	id, arq := q.Get("id"), q.Get("arquivo")
	if id != "" && !idBackup.MatchString(id) || arq != "" && (!nomeBackup.MatchString(arq) || id == "") {
		http.Error(w, "backup inválido", http.StatusBadRequest)
		return
	}
	config, err := configRune()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	dir := filepath.Join(config, "backups")
	w.Header().Set("Cache-Control", "no-store")
	backupMu.Lock()
	defer backupMu.Unlock()
	switch r.Method {
	case http.MethodGet:
		if arq != "" {
			p := filepath.Join(dir, id, arq)
			fi, err := os.Lstat(p)
			if err != nil || !fi.Mode().IsRegular() {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", "application/json")
			http.ServeFile(w, r, p)
			return
		}
		var depois time.Time
		if q.Get("caminho") != "" {
			p, ok := liberado(w, r)
			if !ok {
				return
			}
			if fi, err := os.Stat(p); err == nil {
				depois = fi.ModTime()
			}
		}
		lista := []entradaBackup{}
		if id != "" {
			lista, err = listarBackups(dir, id, depois)
		} else {
			var pastas []os.DirEntry
			pastas, err = os.ReadDir(dir)
			if os.IsNotExist(err) {
				err = nil
			}
			for _, e := range pastas {
				if e.IsDir() && idBackup.MatchString(e.Name()) {
					var l []entradaBackup
					l, err = listarBackups(dir, e.Name(), depois)
					if err != nil {
						break
					}
					lista = append(lista, l...)
				}
			}
			sort.Slice(lista, func(i, j int) bool { return lista[i].Data.After(lista[j].Data) })
		}
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(lista)
	case http.MethodPost:
		if id == "" || arq != "" {
			http.Error(w, "backup inválido", http.StatusBadRequest)
			return
		}
		var p struct {
			Formato string `json:"format"`
			ID      string `json:"id"`
		}
		var dados json.RawMessage
		dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<31))
		if dec.Decode(&dados) != nil || json.Unmarshal(dados, &p) != nil || p.Formato != "rune" || p.ID != id {
			http.Error(w, "projeto do backup inválido", http.StatusBadRequest)
			return
		}
		if err := salvarBackup(dir, id, dados); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	default:
		http.Error(w, "método inválido", http.StatusMethodNotAllowed)
	}
}

func salvarBackup(dir, id string, dados []byte) error {
	pasta := filepath.Join(dir, id)
	if err := os.MkdirAll(pasta, 0o700); err != nil {
		return err
	}
	arq := filepath.Join(pasta, time.Now().UTC().Format(formatoNomeBackup)+".rune")
	if err := gravarAtomico(arq, dados); err != nil {
		return err
	}
	lista, err := listarBackups(dir, id, time.Time{})
	if err != nil {
		return err
	}
	for i, b := range lista {
		if i >= 5 {
			if err := os.Remove(filepath.Join(pasta, b.Arq)); err != nil && !os.IsNotExist(err) {
				return err
			}
		}
	}
	return nil
}
