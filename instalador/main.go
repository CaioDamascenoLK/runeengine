package main

import (
	"bytes"
	"crypto/rand"
	"embed"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

const versao = "1.34.1"

//go:embed pagina.html
var pagina []byte

//go:embed logo.png
var logo []byte

//go:embed carga
var carga embed.FS

type opcoes struct {
	Area  bool `json:"area"`
	Assoc bool `json:"assoc"`
}

var (
	token   string
	destino string
	mu      sync.Mutex
	visto   = time.Now()
	feito   bool
)

func main() {
	destino = pastaPadrao()
	for i, a := range os.Args {
		if a == "--pasta" && i+1 < len(os.Args) {
			destino = os.Args[i+1]
		}
	}
	silencioso := false
	for _, a := range os.Args {
		if a == "--silencioso" {
			silencioso = true
		}
	}
	if silencioso {
		r, err := instalar(opcoes{Area: true, Assoc: true})
		if err != nil {
			fmt.Fprintln(os.Stderr, "Não deu pra instalar: "+err.Error())
			os.Exit(1)
		}
		fmt.Println(r)
		return
	}
	b := make([]byte, 16)
	rand.Read(b)
	token = hex.EncodeToString(b)
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		modoSimples()
		return
	}
	u := fmt.Sprintf("http://%s/", ln.Addr().String())
	if !abrirJanela(u) {
		ln.Close()
		modoSimples()
		return
	}
	go func() {
		for {
			time.Sleep(3 * time.Second)
			mu.Lock()
			parado := time.Since(visto)
			mu.Unlock()
			if parado > 2*time.Minute {
				os.Exit(0)
			}
		}
	}()
	http.Serve(ln, rotas(ln.Addr().String()))
}

func modoSimples() {
	if !perguntar("Instalar a Rune Engine " + versao + " neste computador?\n\nPasta: " + destino + "\n\nVão ser criados atalhos no Menu Iniciar e na Área de Trabalho, e os arquivos .rune vão abrir com a Rune.") {
		return
	}
	if _, err := instalar(opcoes{Area: true, Assoc: true}); err != nil {
		avisar("Não deu pra instalar: " + err.Error())
		return
	}
	if perguntar("Pronto! A Rune Engine está instalada.\n\nAbrir agora?") {
		exec.Command(filepath.Join(destino, "RuneEngine.exe")).Start()
	}
}

func rotas(host string) http.Handler {
	m := http.NewServeMux()
	ok := func(w http.ResponseWriter, r *http.Request) bool {
		t := r.Header.Get("X-Rune")
		if t == "" {
			t = r.URL.Query().Get("t")
		}
		if r.Host != host || t != token {
			http.Error(w, "não", 403)
			return false
		}
		mu.Lock()
		visto = time.Now()
		mu.Unlock()
		return true
	}
	m.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host || r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		mu.Lock()
		visto = time.Now()
		mu.Unlock()
		dataLogo := "data:image/png;base64," + base64.StdEncoding.EncodeToString(logo)
		esc := strings.NewReplacer("&", "&amp;", "<", "&lt;", ">", "&gt;")
		p := bytes.ReplaceAll(pagina, []byte("__LOGO__"), []byte(dataLogo))
		p = bytes.ReplaceAll(p, []byte("__TOKEN__"), []byte(token))
		p = bytes.ReplaceAll(p, []byte("__VERSAO__"), []byte(versao))
		p = bytes.ReplaceAll(p, []byte("__PASTA__"), []byte(esc.Replace(destino)))
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Write(p)
	})
	m.HandleFunc("/vivo", func(w http.ResponseWriter, r *http.Request) {
		if ok(w, r) {
			w.Write([]byte("{}"))
		}
	})
	m.HandleFunc("/instalar", func(w http.ResponseWriter, r *http.Request) {
		if !ok(w, r) || r.Method != "POST" {
			return
		}
		var o opcoes
		json.NewDecoder(r.Body).Decode(&o)
		res, err := instalar(o)
		if err != nil {
			http.Error(w, err.Error(), 500)
			return
		}
		mu.Lock()
		feito = true
		mu.Unlock()
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(res))
	})
	m.HandleFunc("/abrir", func(w http.ResponseWriter, r *http.Request) {
		if !ok(w, r) {
			return
		}
		exec.Command(filepath.Join(destino, "RuneEngine.exe")).Start()
		w.Write([]byte("{}"))
	})
	m.HandleFunc("/fechar", func(w http.ResponseWriter, r *http.Request) {
		if !ok(w, r) {
			return
		}
		w.Write([]byte("{}"))
		go func() {
			time.Sleep(400 * time.Millisecond)
			os.Exit(0)
		}()
	})
	return m
}

func instalar(o opcoes) (string, error) {
	if err := os.MkdirAll(destino, 0o755); err != nil {
		return "", err
	}
	exe := filepath.Join(destino, "RuneEngine.exe")
	if _, err := os.Stat(exe); err == nil {
		velho := filepath.Join(destino, "RuneEngine.old.exe")
		if err := os.Remove(velho); err != nil && !os.IsNotExist(err) {
			velho = filepath.Join(destino, fmt.Sprintf("RuneEngine.old-%d.exe", time.Now().Unix()))
		}
		if err := os.Rename(exe, velho); err != nil {
			return "", fmt.Errorf("feche a Rune Engine antes de instalar (%v)", err)
		}
	}
	total := int64(0)
	err := fs.WalkDir(carga, "carga", func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		rel := strings.TrimPrefix(p, "carga")
		rel = strings.TrimPrefix(rel, "/")
		if rel == "" {
			return nil
		}
		alvo := filepath.Join(destino, filepath.FromSlash(rel))
		if d.IsDir() {
			return os.MkdirAll(alvo, 0o755)
		}
		b, err := carga.ReadFile(p)
		if err != nil {
			return err
		}
		total += int64(len(b))
		return os.WriteFile(alvo, b, 0o644)
	})
	if err != nil {
		return "", err
	}
	atalhos, err := registrar(destino, o, total)
	if err != nil {
		return "", err
	}
	os.WriteFile(filepath.Join(destino, "atalhos.txt"), []byte(strings.Join(atalhos, "\n")), 0o644)
	b, _ := json.Marshal(map[string]interface{}{"ok": true, "area": o.Area, "assoc": o.Assoc, "pasta": destino, "atalhos": atalhos})
	return string(b), nil
}
