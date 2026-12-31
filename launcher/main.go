package main

import (
	"bytes"
	"crypto/rand"
	"crypto/sha1"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

//go:embed rune-engine.html
var editor []byte

const porta = 47821

type estado struct {
	mu         sync.Mutex
	fila       []string
	liberados  map[string]bool
	pastas     map[string]bool
	janelas    map[string]time.Time
	teveJanela bool
	inicio     time.Time
	vazioDesde time.Time
	ultimoVivo time.Time
	token      string
}

var st = &estado{liberados: map[string]bool{}, pastas: map[string]bool{}, janelas: map[string]time.Time{}}

func base() string {
	return fmt.Sprintf("http://127.0.0.1:%d", porta)
}

func main() {
	if len(os.Args) > 1 && os.Args[1] == "--janela" {
		filhoJanela()
		return
	}
	args := os.Args[1:]
	for _, a := range args {
		if a == "--apos-atualizar" {
			for i := 0; i < 40; i++ {
				c, err := net.DialTimeout("tcp", fmt.Sprintf("127.0.0.1:%d", porta), 100*time.Millisecond)
				if err != nil {
					break
				}
				c.Close()
				time.Sleep(250 * time.Millisecond)
			}
		}
		if a == "--desinstalar" {
			desinstalar(temArg(args, "--silencioso"))
			return
		}
	}
	limparAntigo()
	arquivo := ""
	for _, a := range args {
		if strings.HasPrefix(a, "--") {
			continue
		}
		if p, err := filepath.Abs(a); err == nil {
			arquivo = p
			break
		}
	}
	navegador := false
	for _, a := range args {
		if a == "--navegador" {
			navegador = true
		}
	}
	aberta, mesma := outraAberta()
	if aberta && mesma {
		if arquivo != "" {
			pedirAbrir(arquivo)
		} else if !pedirFrente() {
			abrirJanela(base() + "/")
		}
		return
	}
	if aberta {
		pedirSair()
	}
	ln, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", porta))
	if err != nil {
		modoArquivo()
		return
	}
	st.token = novoToken()
	st.inicio = time.Now()
	st.vazioDesde = time.Now()
	if arquivo != "" {
		st.liberados[arquivo] = true
		st.fila = append(st.fila, arquivo)
	}
	go vigiar()
	if !navegador {
		go http.Serve(ln, rotas())
		viva := func() bool {
			st.mu.Lock()
			defer st.mu.Unlock()
			return st.teveJanela
		}
		if janelaEmOutroProcesso(base()+"/", 1280, 800, true, "Rune Engine", "WebView2", st.token, viva) {
			os.Exit(0)
		}
		abrirJanela(base() + "/")
		select {}
	}
	abrirJanela(base() + "/")
	http.Serve(ln, rotas())
}

func temArg(args []string, q string) bool {
	for _, a := range args {
		if a == q {
			return true
		}
	}
	return false
}

func pedirFrente() bool {
	if trazerJanela() {
		return true
	}
	c := http.Client{Timeout: 2 * time.Second}
	req, err := http.NewRequest("POST", base()+"/rune/frente", nil)
	if err != nil {
		return false
	}
	req.Header.Set("X-Rune-Launcher", "1")
	r, err := c.Do(req)
	if err != nil {
		return false
	}
	defer r.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(r.Body, 16))
	return string(b) == "ok"
}

func novoToken() string {
	b := make([]byte, 16)
	rand.Read(b)
	return hex.EncodeToString(b)
}

func limparAntigo() {
	exe, err := os.Executable()
	if err != nil {
		return
	}
	velhos, _ := filepath.Glob(filepath.Join(filepath.Dir(exe), "RuneEngine.old*.exe"))
	for _, v := range velhos {
		os.Remove(v)
	}
}

func idEditor() string {
	return fmt.Sprintf("rune %x", sha1.Sum(editor))
}

func outraAberta() (bool, bool) {
	c := http.Client{Timeout: 800 * time.Millisecond}
	r, err := c.Get(base() + "/rune/ping")
	if err != nil {
		return false, false
	}
	defer r.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(r.Body, 128))
	t := string(b)
	return strings.HasPrefix(t, "rune"), t == idEditor()
}

func pedirSair() {
	c := http.Client{Timeout: 2 * time.Second}
	if req, err := http.NewRequest("POST", base()+"/rune/sair", nil); err == nil {
		req.Header.Set("X-Rune-Launcher", "1")
		if r, err := c.Do(req); err == nil {
			r.Body.Close()
		}
	}
	for i := 0; i < 20; i++ {
		time.Sleep(150 * time.Millisecond)
		if ln, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", porta)); err == nil {
			ln.Close()
			return
		}
	}
}

func pedirAbrir(arquivo string) {
	c := http.Client{Timeout: 3 * time.Second}
	req, err := http.NewRequest("POST", base()+"/rune/abrir", strings.NewReader(arquivo))
	if err != nil {
		return
	}
	req.Header.Set("X-Rune-Launcher", "1")
	if r, err := c.Do(req); err == nil {
		r.Body.Close()
	}
}

func abrirJanela(u string) {
	if abrirJanelaApp(u) {
		return
	}
	for _, nav := range navegadoresApp() {
		if _, err := os.Stat(nav); err != nil {
			continue
		}
		if exec.Command(nav, "--app="+u, "--start-maximized").Start() == nil {
			return
		}
	}
	if err := abrirPadrao(u); err != nil {
		avisar("Não achei o Chrome nem o Edge pra abrir a Rune Engine.\nAbra este endereço no navegador:\n\n" + u)
		return
	}
	go semJanelaApp()
}

func vigiar() {
	for {
		time.Sleep(5 * time.Second)
		st.mu.Lock()
		agora := time.Now()
		for id, t := range st.janelas {
			if agora.Sub(t) > 3*time.Minute {
				delete(st.janelas, id)
			}
		}
		if len(st.janelas) > 0 {
			st.vazioDesde = agora
		}
		limite := 25 * time.Second
		if !st.teveJanela {
			limite = 3 * time.Minute
		}
		sair := len(st.janelas) == 0 && agora.Sub(st.vazioDesde) > limite
		st.mu.Unlock()
		if sair {
			os.Exit(0)
		}
	}
}

func hostOK(r *http.Request) bool {
	return r.Host == fmt.Sprintf("127.0.0.1:%d", porta) || r.Host == fmt.Sprintf("localhost:%d", porta)
}

func tokenOK(r *http.Request) bool {
	t := r.Header.Get("X-Rune")
	if t == "" {
		t = r.URL.Query().Get("t")
	}
	return t != "" && t == st.token
}

func rotas() http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("/rune/dialogo", rotaDialogo)
	m.HandleFunc("/rune/backup", rotaBackup)
	m.HandleFunc("/rune/recurso", rotaRecurso)
	m.HandleFunc("/rune/atualizacao", rotaAtualizacao)
	m.HandleFunc("/rune/atualizacao/novidades", rotaAtualizacao)
	m.HandleFunc("/rune/atualizacao/instalar", rotaAtualizacao)
	m.HandleFunc("/rune/recentes", rotaRecentes)
	m.HandleFunc("/rune/recentes/abrir", rotaRecentes)
	m.HandleFunc("/rune/recentes/tirar", rotaRecentes)
	m.HandleFunc("/rune/recentes/registrar", rotaRecentes)
	m.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if !hostOK(r) || r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		cab := []byte(`<script>window.RUNE_HOST = { token: "` + st.token + `" }</script>`)
		html := editor
		if i := bytes.Index(html, []byte("<head>")); i >= 0 {
			html = append(append(append([]byte{}, html[:i+6]...), cab...), html[i+6:]...)
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Cross-Origin-Opener-Policy", "same-origin")
		w.Header().Set("Cross-Origin-Embedder-Policy", "require-corp")
		w.Write(html)
	})
	m.HandleFunc("/rune/ping", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte(idEditor()))
	})
	m.HandleFunc("/rune/sair", func(w http.ResponseWriter, r *http.Request) {
		if !hostOK(r) || r.Method != "POST" || r.Header.Get("X-Rune-Launcher") != "1" {
			http.Error(w, "não", 403)
			return
		}
		w.Write([]byte("ok"))
		go func() {
			time.Sleep(100 * time.Millisecond)
			os.Exit(0)
		}()
	})
	m.HandleFunc("/rune/abrir", func(w http.ResponseWriter, r *http.Request) {
		if !hostOK(r) || r.Method != "POST" || r.Header.Get("X-Rune-Launcher") != "1" {
			http.Error(w, "não", 403)
			return
		}
		b, _ := io.ReadAll(io.LimitReader(r.Body, 4096))
		p := filepath.Clean(strings.TrimSpace(string(b)))
		if !filepath.IsAbs(p) {
			http.Error(w, "caminho", 400)
			return
		}
		st.mu.Lock()
		st.liberados[p] = true
		st.fila = append(st.fila, p)
		vazio := len(st.janelas) == 0
		st.mu.Unlock()
		if !trazerJanela() && vazio {
			abrirJanela(base() + "/")
		}
		w.Write([]byte("ok"))
	})
	m.HandleFunc("/rune/frente", func(w http.ResponseWriter, r *http.Request) {
		if !hostOK(r) || r.Method != "POST" || r.Header.Get("X-Rune-Launcher") != "1" {
			http.Error(w, "não", 403)
			return
		}
		if trazerJanela() {
			w.Write([]byte("ok"))
			return
		}
		w.Write([]byte("nao"))
	})
	m.HandleFunc("/rune/visto", func(w http.ResponseWriter, r *http.Request) {
		if !hostOK(r) || !tokenOK(r) {
			http.Error(w, "não", 403)
			return
		}
		janelaViu()
		w.Write([]byte("ok"))
	})
	m.HandleFunc("/rune/fechar", func(w http.ResponseWriter, r *http.Request) {
		if !hostOK(r) || !tokenOK(r) || r.Method != "POST" {
			http.Error(w, "não", 403)
			return
		}
		if fecharJanela() {
			w.Write([]byte("ok"))
			return
		}
		w.Write([]byte("nao"))
	})
	m.HandleFunc("/rune/vivo", func(w http.ResponseWriter, r *http.Request) {
		if !hostOK(r) || !tokenOK(r) {
			http.Error(w, "não", 403)
			return
		}
		id := r.URL.Query().Get("id")
		st.mu.Lock()
		st.ultimoVivo = time.Now()
		if id != "" {
			st.janelas[id] = time.Now()
			st.teveJanela = true
		}
		fila := st.fila
		st.fila = nil
		st.mu.Unlock()
		if fila == nil {
			fila = []string{}
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{"abrir": fila})
	})
	m.HandleFunc("/rune/tchau", func(w http.ResponseWriter, r *http.Request) {
		if !hostOK(r) || !tokenOK(r) {
			http.Error(w, "não", 403)
			return
		}
		st.mu.Lock()
		delete(st.janelas, r.URL.Query().Get("id"))
		st.mu.Unlock()
		w.Write([]byte("ok"))
	})
	m.HandleFunc("/rune/exemplos", func(w http.ResponseWriter, r *http.Request) {
		if !hostOK(r) || !tokenOK(r) {
			http.Error(w, "não", 403)
			return
		}
		dir := pastaExemplos()
		nome := r.URL.Query().Get("nome")
		if nome == "" {
			lista := []string{}
			if es, err := os.ReadDir(dir); err == nil {
				for _, e := range es {
					if !e.IsDir() && strings.HasSuffix(strings.ToLower(e.Name()), ".rune") {
						lista = append(lista, e.Name())
					}
				}
			}
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(lista)
			return
		}
		if nome != filepath.Base(nome) || !strings.HasSuffix(strings.ToLower(nome), ".rune") {
			http.Error(w, "nome", 400)
			return
		}
		b, err := os.ReadFile(filepath.Join(dir, nome))
		if err != nil {
			http.Error(w, err.Error(), 404)
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.Write(b)
	})
	m.HandleFunc("/rune/ler", func(w http.ResponseWriter, r *http.Request) {
		p, ok := liberado(w, r)
		if !ok {
			return
		}
		b, err := os.ReadFile(p)
		if err != nil {
			http.Error(w, err.Error(), 404)
			return
		}
		if strings.EqualFold(filepath.Ext(p), ".rune") {
			if ehPasta(b) {
				st.mu.Lock()
				st.pastas[filepath.Dir(p)] = true
				st.mu.Unlock()
			}
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
		} else {
			w.Header().Set("Content-Type", "application/octet-stream")
		}
		w.Header().Set("Cache-Control", "no-store")
		w.Write(b)
	})
	m.HandleFunc("/rune/apagar", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" {
			http.Error(w, "não", 405)
			return
		}
		p, ok := liberado(w, r)
		if !ok {
			return
		}
		raiz := pastaDe(p)
		if raiz == "" {
			http.Error(w, "só apaga dentro da pasta de um projeto", 403)
			return
		}
		if err := os.Remove(p); err != nil && !os.IsNotExist(err) {
			http.Error(w, err.Error(), 500)
			return
		}
		d := filepath.Dir(p)
		for d != raiz && strings.HasPrefix(d, raiz) {
			if os.Remove(d) != nil {
				break
			}
			d = filepath.Dir(d)
		}
		w.Write([]byte("ok"))
	})
	m.HandleFunc("/rune/salvar", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" {
			http.Error(w, "não", 405)
			return
		}
		p, ok := liberado(w, r)
		if !ok {
			return
		}
		b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1<<31))
		if err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		if pastaDe(p) != "" {
			if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
				http.Error(w, err.Error(), 500)
				return
			}
		}
		if err := gravarAtomico(p, b); err != nil {
			http.Error(w, err.Error(), 500)
			return
		}
		w.Write([]byte("ok"))
	})
	return m
}

func gravarAtomico(p string, b []byte) error {
	f, err := os.CreateTemp(filepath.Dir(p), ".rune-*.salvando")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	_, err = f.Write(b)
	fechar := f.Close()
	if err != nil {
		return err
	}
	if fechar != nil {
		return fechar
	}
	return os.Rename(f.Name(), p)
}

func liberado(w http.ResponseWriter, r *http.Request) (string, bool) {
	if !hostOK(r) || !tokenOK(r) {
		http.Error(w, "não", 403)
		return "", false
	}
	p := filepath.Clean(r.URL.Query().Get("caminho"))
	st.mu.Lock()
	ok := st.liberados[p]
	st.mu.Unlock()
	if !ok && pastaDe(p) != "" {
		ok = true
	}
	if !ok {
		http.Error(w, "esse arquivo não foi aberto pela Rune", 403)
		return "", false
	}
	return p, true
}

func pastasPossiveis() []string {
	var lista []string
	if d, err := os.UserCacheDir(); err == nil && d != "" {
		lista = append(lista, filepath.Join(d, "RuneEngine"))
	}
	return append(lista, filepath.Join(os.TempDir(), "RuneEngine"))
}

func gravarEditor() (string, error) {
	var ultimo error
	for _, pasta := range pastasPossiveis() {
		if err := os.MkdirAll(pasta, 0o755); err != nil {
			ultimo = err
			continue
		}
		arq := filepath.Join(pasta, "rune-engine.html")
		if err := os.WriteFile(arq, editor, 0o644); err != nil {
			ultimo = err
			continue
		}
		return arq, nil
	}
	return "", ultimo
}

func endereco(arq string) string {
	caminho := filepath.ToSlash(arq)
	if caminho == "" || caminho[0] != '/' {
		caminho = "/" + caminho
	}
	return (&url.URL{Scheme: "file", Path: caminho}).String()
}

func modoArquivo() {
	arq, err := gravarEditor()
	if err != nil {
		avisar("Não deu pra preparar a Rune Engine: " + err.Error())
		return
	}
	abrirJanela(endereco(arq))
}

func pastaExemplos() string {
	exe, err := os.Executable()
	if err != nil {
		return "exemplos"
	}
	if real, err := filepath.EvalSymlinks(exe); err == nil {
		exe = real
	}
	return filepath.Join(filepath.Dir(exe), "exemplos")
}

func ehPasta(b []byte) bool {
	n := len(b)
	if n > 4096 {
		n = 4096
	}
	if !bytes.Contains(b[:n], []byte(`"rune-pasta"`)) {
		return false
	}
	var man struct {
		Formato string `json:"format"`
	}
	return json.Unmarshal(b, &man) == nil && man.Formato == "rune-pasta"
}

func pastaDe(p string) string {
	if !filepath.IsAbs(p) {
		return ""
	}
	st.mu.Lock()
	defer st.mu.Unlock()
	for raiz := range st.pastas {
		rel, err := filepath.Rel(raiz, p)
		if err != nil || rel == "." || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) || filepath.IsAbs(rel) {
			continue
		}
		primeira := strings.SplitN(rel, string(filepath.Separator), 2)[0]
		if primeira != "recursos" && primeira != "cenas" && primeira != "codigo" {
			continue
		}
		atual := raiz
		for _, parte := range strings.Split(rel, string(filepath.Separator)) {
			atual = filepath.Join(atual, parte)
			fi, err := os.Lstat(atual)
			if os.IsNotExist(err) {
				return raiz
			}
			if err != nil || fi.Mode()&os.ModeSymlink != 0 {
				return ""
			}
		}
		return raiz
	}
	return ""
}
