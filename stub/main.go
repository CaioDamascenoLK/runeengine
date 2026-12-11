package main

import (
	"archive/zip"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

const marca = "RUNEGAME"

var errSemJogo = errors.New("sem jogo")

type infoJogo struct {
	Nome  string `json:"nome"`
	Pasta string `json:"pasta"`
	W     int    `json:"w"`
	H     int    `json:"h"`
}

func abrirPacote() (*zip.Reader, *os.File, error) {
	exe, err := os.Executable()
	if err != nil {
		return nil, nil, err
	}
	f, err := os.Open(exe)
	if err != nil {
		return nil, nil, err
	}
	st, err := f.Stat()
	if err != nil {
		f.Close()
		return nil, nil, err
	}
	tam := st.Size()
	rodape := make([]byte, 16)
	if tam < 16 {
		f.Close()
		return nil, nil, errSemJogo
	}
	if _, err := f.ReadAt(rodape, tam-16); err != nil {
		f.Close()
		return nil, nil, err
	}
	if string(rodape[8:]) != marca {
		f.Close()
		return nil, nil, errSemJogo
	}
	n := int64(binary.LittleEndian.Uint64(rodape[:8]))
	if n <= 0 || n > tam-16 {
		f.Close()
		return nil, nil, errors.New("o pacote do jogo está estragado")
	}
	z, err := zip.NewReader(io.NewSectionReader(f, tam-16-n, n), n)
	if err != nil {
		f.Close()
		return nil, nil, err
	}
	return z, f, nil
}

func lerInfo(z *zip.Reader) infoJogo {
	info := infoJogo{Nome: "Jogo", Pasta: "Jogo", W: 1280, H: 720}
	for _, a := range z.File {
		if a.Name != "rune.json" {
			continue
		}
		r, err := a.Open()
		if err != nil {
			break
		}
		_ = json.NewDecoder(r).Decode(&info)
		r.Close()
	}
	return info
}

func limparPasta(s string) string {
	var b strings.Builder
	for _, c := range s {
		if (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '-' || c == '_' || c == ' ' {
			b.WriteRune(c)
		}
	}
	r := strings.TrimSpace(b.String())
	if r == "" {
		return "Jogo"
	}
	if len(r) > 60 {
		r = r[:60]
	}
	return r
}

func pastasPossiveis(pasta string) []string {
	var lista []string
	if d, err := os.UserCacheDir(); err == nil && d != "" {
		lista = append(lista, filepath.Join(d, "RuneGames", pasta))
	}
	return append(lista, filepath.Join(os.TempDir(), "RuneGames", pasta))
}

func extrair(z *zip.Reader, pasta string) error {
	if err := os.MkdirAll(pasta, 0o755); err != nil {
		return err
	}
	for _, a := range z.File {
		nome := filepath.FromSlash(a.Name)
		if a.FileInfo().IsDir() || strings.Contains(a.Name, "..") || filepath.IsAbs(nome) {
			continue
		}
		alvo := filepath.Join(pasta, nome)
		if err := os.MkdirAll(filepath.Dir(alvo), 0o755); err != nil {
			return err
		}
		r, err := a.Open()
		if err != nil {
			return err
		}
		w, err := os.Create(alvo)
		if err != nil {
			r.Close()
			return err
		}
		_, err = io.Copy(w, r)
		r.Close()
		if cerr := w.Close(); err == nil {
			err = cerr
		}
		if err != nil {
			return err
		}
	}
	return nil
}

func endereco(arq string) string {
	caminho := filepath.ToSlash(arq)
	if caminho == "" || caminho[0] != '/' {
		caminho = "/" + caminho
	}
	return (&url.URL{Scheme: "file", Path: caminho}).String()
}

func tamanhoJanela(info infoJogo) (int, int) {
	w, h := info.W, info.H
	if w < 160 || h < 120 {
		w, h = 1280, 720
	}
	for w > 1440 || h > 860 {
		w = w * 9 / 10
		h = h * 9 / 10
	}
	for w < 800 && h < 500 {
		w = w * 2
		h = h * 2
	}
	return w, h + 32
}

func main() {
	if len(os.Args) > 1 && os.Args[1] == "--janela" {
		filhoJanela()
		return
	}
	z, f, err := abrirPacote()
	if err == errSemJogo {
		avisar("Este é o executável base da Rune Engine.\nEle vira um jogo quando você exporta um projeto pelo editor (Exportar > Jogo .exe).")
		return
	}
	if err != nil {
		avisar("Não deu pra abrir o jogo: " + err.Error())
		return
	}
	defer f.Close()
	info := lerInfo(z)
	var arq string
	var ultimo error
	for _, pasta := range pastasPossiveis(limparPasta(info.Pasta)) {
		if err := extrair(z, pasta); err != nil {
			ultimo = err
			continue
		}
		arq = filepath.Join(pasta, "index.html")
		break
	}
	if arq == "" {
		avisar("Não deu pra preparar o jogo: " + fmt.Sprint(ultimo))
		return
	}
	if os.Getenv("RUNE_SO_EXTRAIR") != "" {
		fmt.Println(arq)
		return
	}
	for _, a := range os.Args[1:] {
		if a == "--atalho" {
			icone := filepath.Join(filepath.Dir(arq), "icone.png")
			if _, err := os.Stat(icone); err != nil {
				icone = ""
			}
			if err := criarAtalho(info.Nome, limparPasta(info.Pasta), icone); err != nil {
				avisar("Não deu pra criar o atalho: " + err.Error())
			} else {
				avisar("Pronto: “" + info.Nome + "” agora aparece no menu de programas.")
			}
			return
		}
	}
	u := endereco(arq)
	w, h := tamanhoJanela(info)
	navegador := os.Getenv("RUNE_NAVEGADOR") != ""
	for _, a := range os.Args[1:] {
		if a == "--navegador" {
			navegador = true
		}
	}
	if !navegador {
		nome := info.Nome
		if nome == "" {
			nome = "Jogo"
		}
		if janelaEmOutroProcesso(u, w, h, false, nome, filepath.Join("Jogos", limparPasta(info.Pasta), "WebView2"), "", nil) {
			return
		}
	}
	if abrirJogoApp(u, w, h, limparPasta(info.Pasta)) {
		return
	}
	for _, nav := range navegadoresApp() {
		if _, err := os.Stat(nav); err != nil {
			continue
		}
		if exec.Command(nav, "--app="+u, fmt.Sprintf("--window-size=%d,%d", w, h)).Start() == nil {
			return
		}
	}
	if err := abrirPadrao(u); err != nil {
		avisar("Não achei um navegador pra abrir o jogo.\nAbra este arquivo no navegador:\n\n" + arq)
	}
}
