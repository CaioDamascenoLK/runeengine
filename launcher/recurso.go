package main

import (
	"fmt"
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

func rotaRecurso(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		http.Error(w, "método inválido", http.StatusMethodNotAllowed)
		return
	}
	p, ok := liberado(w, r)
	if !ok {
		return
	}
	if pastaDe(p) == "" {
		http.Error(w, "recurso fora da pasta do projeto", http.StatusForbidden)
		return
	}
	f, err := os.Open(p)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer f.Close()
	fi, err := f.Stat()
	if err != nil || !fi.Mode().IsRegular() {
		http.NotFound(w, r)
		return
	}
	ext := strings.ToLower(filepath.Ext(p))
	tipo := mime.TypeByExtension(ext)
	switch ext {
	case ".glb":
		tipo = "model/gltf-binary"
	case ".weba":
		tipo = "audio/webm"
	case ".m4a":
		tipo = "audio/mp4"
	}
	if tipo == "" {
		tipo = "application/octet-stream"
	}
	w.Header().Set("Content-Type", tipo)
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "private, no-cache")
	w.Header().Set("ETag", fmt.Sprintf("\"%x-%x\"", fi.ModTime().UnixNano(), fi.Size()))
	http.ServeContent(w, r, fi.Name(), fi.ModTime(), f)
}
