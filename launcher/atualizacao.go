package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	ultimaRelease = "https://api.github.com/repos/CaioDamascenoLK/runeengine/releases/latest"
	paginaRelease = "https://github.com/CaioDamascenoLK/runeengine/releases/tag/"
	assetsRelease = "https://github.com/CaioDamascenoLK/runeengine/releases/download/"
	limiteExe     = 512 << 20
)

type assetAtualizacao struct {
	Nome string `json:"name"`
	URL  string `json:"browser_download_url"`
	Tam  int64  `json:"size"`
}

type releaseRune struct {
	Tag    string             `json:"tag_name"`
	Assets []assetAtualizacao `json:"assets"`
}

var (
	padraoVersao = regexp.MustCompile(`^v?([0-9]+)\.([0-9]+)\.([0-9]+)$`)
	versaoHTML   = regexp.MustCompile(`const VERSION = '([0-9]+\.[0-9]+\.[0-9]+)'`)

	cacheRelease struct {
		sync.Mutex
		ate     time.Time
		release releaseRune
		err     error
	}
	instalandoAtualizacao sync.Mutex
)

func versaoNova(nova, atual string) bool {
	a, b := padraoVersao.FindStringSubmatch(nova), padraoVersao.FindStringSubmatch(atual)
	if a == nil || b == nil {
		return false
	}
	for i := 1; i < len(a); i++ {
		n, errN := strconv.ParseUint(a[i], 10, 32)
		v, errV := strconv.ParseUint(b[i], 10, 32)
		if errN != nil || errV != nil {
			return false
		}
		if n != v {
			return n > v
		}
	}
	return false
}

func buscarRelease() (releaseRune, error) {
	cacheRelease.Lock()
	defer cacheRelease.Unlock()
	if time.Now().Before(cacheRelease.ate) {
		return cacheRelease.release, cacheRelease.err
	}
	cacheRelease.ate = time.Now().Add(6 * time.Hour)
	cacheRelease.release, cacheRelease.err = consultarRelease()
	return cacheRelease.release, cacheRelease.err
}

func consultarRelease() (releaseRune, error) {
	var rel releaseRune
	c := &http.Client{Timeout: 4 * time.Second}
	req, err := http.NewRequest(http.MethodGet, ultimaRelease, nil)
	if err != nil {
		return rel, err
	}
	req.Header.Set("Accept", "application/vnd.github+json")
	r, err := c.Do(req)
	if err != nil {
		return rel, err
	}
	defer r.Body.Close()
	if r.StatusCode == http.StatusNotFound {
		return rel, nil
	}
	if r.StatusCode != http.StatusOK {
		return rel, fmt.Errorf("GitHub retornou HTTP %d", r.StatusCode)
	}
	err = json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&rel)
	return rel, err
}

func (rel releaseRune) asset(nome string, max int64) (assetAtualizacao, bool) {
	for _, a := range rel.Assets {
		if a.Nome == nome && a.Tam > 0 && a.Tam <= max && a.URL == assetsRelease+url.PathEscape(rel.Tag)+"/"+nome {
			return a, true
		}
	}
	return assetAtualizacao{}, false
}

func rotaAtualizacao(w http.ResponseWriter, r *http.Request) {
	if !hostOK(r) || !tokenOK(r) || r.Header.Get("X-Rune") == "" {
		http.Error(w, "não", http.StatusForbidden)
		return
	}
	ver := versaoHTML.FindSubmatch(editor)
	if len(ver) != 2 {
		http.Error(w, "versão do editor indisponível", http.StatusInternalServerError)
		return
	}
	const raiz = "/rune/atualizacao"
	if (r.URL.Path == raiz && r.Method != http.MethodGet) || (r.URL.Path != raiz && r.Method != http.MethodPost) {
		http.Error(w, "método inválido", http.StatusMethodNotAllowed)
		return
	}
	rel, err := buscarRelease()
	if err != nil {
		http.Error(w, "não deu pra consultar a versão disponível", http.StatusBadGateway)
		return
	}
	nova := versaoNova(rel.Tag, string(ver[1]))
	exe, temExe := rel.asset("RuneEngine.exe", limiteExe)
	somas, temSomas := rel.asset("SHA256SUMS.txt", 64<<10)
	podeAtualizar := nova && runtime.GOOS == "windows" && temExe && temSomas
	switch r.URL.Path {
	case raiz:
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		json.NewEncoder(w).Encode(map[string]any{"nova": nova, "versao": strings.TrimPrefix(rel.Tag, "v"), "instalavel": podeAtualizar})
	case raiz + "/novidades":
		if !nova {
			http.NotFound(w, r)
			return
		}
		if err := abrirPadrao(paginaRelease + rel.Tag); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	case raiz + "/instalar":
		if !podeAtualizar {
			http.Error(w, "atualização automática indisponível", http.StatusNotImplemented)
			return
		}
		if !instalandoAtualizacao.TryLock() {
			http.Error(w, "já tem uma atualização em andamento", http.StatusConflict)
			return
		}
		defer instalandoAtualizacao.Unlock()
		arquivo := r.URL.Query().Get("caminho")
		if arquivo != "" {
			st.mu.Lock()
			ok := st.liberados[arquivo]
			st.mu.Unlock()
			if !ok {
				http.Error(w, "projeto não liberado", http.StatusForbidden)
				return
			}
		}
		if err := aplicarAtualizacao(exe, somas, arquivo); err != nil {
			http.Error(w, "não deu pra instalar: "+err.Error(), http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusNoContent)
		go func() {
			time.Sleep(250 * time.Millisecond)
			fecharJanela()
			os.Exit(0)
		}()
	}
}

func shaExe(r io.Reader) (string, error) {
	b, err := io.ReadAll(io.LimitReader(r, 64<<10+1))
	if err != nil {
		return "", err
	}
	if len(b) > 64<<10 {
		return "", errors.New("arquivo de somas muito grande")
	}
	encontrado := ""
	for _, linha := range strings.Split(string(b), "\n") {
		partes := strings.Fields(linha)
		if len(partes) != 2 || strings.TrimPrefix(partes[1], "*") != "RuneEngine.exe" {
			continue
		}
		d, err := hex.DecodeString(partes[0])
		if err != nil || len(d) != sha256.Size || encontrado != "" {
			return "", errors.New("SHA-256 inválido para RuneEngine.exe")
		}
		encontrado = strings.ToLower(partes[0])
	}
	if encontrado == "" {
		return "", errors.New("a release não informa o SHA-256 de RuneEngine.exe")
	}
	return encontrado, nil
}

func baixarAtualizacao(c *http.Client, a assetAtualizacao) (*http.Response, error) {
	r, err := c.Get(a.URL)
	if err != nil {
		return nil, err
	}
	if r.StatusCode != http.StatusOK || (r.ContentLength >= 0 && r.ContentLength != a.Tam) {
		r.Body.Close()
		return nil, errors.New("o download não corresponde ao arquivo da release")
	}
	return r, nil
}

func copiarExe(dest io.Writer, fonte io.Reader, tamanho int64, hashEsperado string) error {
	h := sha256.New()
	n, err := io.Copy(io.MultiWriter(dest, h), io.LimitReader(fonte, tamanho+1))
	if err != nil {
		return err
	}
	if n != tamanho || hex.EncodeToString(h.Sum(nil)) != hashEsperado {
		return errors.New("tamanho ou SHA-256 não confere")
	}
	return nil
}

func aplicarAtualizacao(exe, somas assetAtualizacao, projeto string) error {
	c := &http.Client{
		Timeout: 4 * time.Minute,
		CheckRedirect: func(r *http.Request, via []*http.Request) error {
			host := r.URL.Hostname()
			if r.URL.Scheme == "https" && len(via) < 5 && (host == "github.com" || host == "release-assets.githubusercontent.com" || host == "objects.githubusercontent.com") {
				return nil
			}
			return errors.New("redirecionamento de download inválido")
		},
	}
	r, err := baixarAtualizacao(c, somas)
	if err != nil {
		return err
	}
	hash, err := shaExe(r.Body)
	r.Body.Close()
	if err != nil {
		return err
	}
	atual, err := os.Executable()
	if err != nil {
		return err
	}
	pasta := filepath.Dir(atual)
	antigo := filepath.Join(pasta, "RuneEngine.old.exe")
	tmp, err := os.CreateTemp(pasta, ".RuneEngine-atualizacao-*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	r, err = baixarAtualizacao(c, exe)
	if err != nil {
		tmp.Close()
		return err
	}
	err = copiarExe(tmp, r.Body, exe.Tam, hash)
	r.Body.Close()
	if err == nil {
		err = tmp.Sync()
	}
	fechar := tmp.Close()
	if err != nil {
		return err
	}
	if fechar != nil {
		return fechar
	}
	if err := os.Remove(antigo); err != nil && !os.IsNotExist(err) {
		antigo = filepath.Join(pasta, fmt.Sprintf("RuneEngine.old-%d.exe", time.Now().Unix()))
	}
	if err := os.Rename(atual, antigo); err != nil {
		return err
	}
	restaurar := func(causa error) error {
		if err := os.Rename(antigo, atual); err != nil {
			return fmt.Errorf("%v. A cópia anterior está em %s: %w", causa, antigo, err)
		}
		return causa
	}
	if err := os.Rename(tmp.Name(), atual); err != nil {
		return restaurar(err)
	}
	args := []string{"--apos-atualizar"}
	if projeto != "" {
		args = append(args, projeto)
	}
	if err := exec.Command(atual, args...).Start(); err != nil {
		if mover := os.Rename(atual, tmp.Name()); mover != nil {
			return fmt.Errorf("%v. A cópia anterior está em %s: %w", err, antigo, mover)
		}
		return restaurar(err)
	}
	return nil
}
