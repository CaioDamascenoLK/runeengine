//go:build windows

package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

func init() {
	runtime.LockOSThread()
}

const (
	wmDestroy  = 0x0002
	wmSize     = 0x0005
	wmSetFocus = 0x0007
	wmClose    = 0x0010
	wmTimer    = 0x0113
	wmFrente   = 0x8001
	wmFecharJa = 0x8002
	wmFalhou   = 0x8003
	wmPedir    = 0x8004
	wmTela     = 0x8005
)

var (
	u32        = syscall.NewLazyDLL("user32.dll")
	kernel32   = syscall.NewLazyDLL("kernel32.dll")
	ole32      = syscall.NewLazyDLL("ole32.dll")
	gdi32      = syscall.NewLazyDLL("gdi32.dll")
	pCoInit    = ole32.NewProc("CoInitializeEx")
	pCoFree    = ole32.NewProc("CoTaskMemFree")
	pModulo    = kernel32.NewProc("GetModuleHandleW")
	pCarregar  = kernel32.NewProc("LoadLibraryExW")
	pEndereco  = kernel32.NewProc("GetProcAddress")
	pRegClasse = u32.NewProc("RegisterClassExW")
	pCriarJan  = u32.NewProc("CreateWindowExW")
	pPadrao    = u32.NewProc("DefWindowProcW")
	pMostrar   = u32.NewProc("ShowWindow")
	pAtualizar = u32.NewProc("UpdateWindow")
	pPegarMsg  = u32.NewProc("GetMessageW")
	pTraduzir  = u32.NewProc("TranslateMessage")
	pDespachar = u32.NewProc("DispatchMessageW")
	pSairLoop  = u32.NewProc("PostQuitMessage")
	pPostar    = u32.NewProc("PostMessageW")
	pDestruir  = u32.NewProc("DestroyWindow")
	pRetCli    = u32.NewProc("GetClientRect")
	pTitulo    = u32.NewProc("SetWindowTextW")
	pIcone     = u32.NewProc("LoadIconW")
	pCursor    = u32.NewProc("LoadCursorW")
	pTimer     = u32.NewProc("SetTimer")
	pSemTimer  = u32.NewProc("KillTimer")
	pIconico   = u32.NewProc("IsIconic")
	pFrente    = u32.NewProc("SetForegroundWindow")
	pPincel    = gdi32.NewProc("CreateSolidBrush")
	pPegaEstilo = u32.NewProc("GetWindowLongPtrW")
	pPoeEstilo  = u32.NewProc("SetWindowLongPtrW")
	pPosicao    = u32.NewProc("SetWindowPos")
	pMonitor    = u32.NewProc("MonitorFromWindow")
	pInfoMon    = u32.NewProc("GetMonitorInfoW")
	pPegaLugar  = u32.NewProc("GetWindowPlacement")
	pPoeLugar   = u32.NewProc("SetWindowPlacement")
	pAchaJan    = u32.NewProc("FindWindowW")
)

var (
	subpastaDados = "WebView2"
	classeJanela  = "RuneEngineJanela"
)

var (
	aoFecharJanela = func() {
		pDestruir.Call(jw.hwnd)
	}
	paginaCarregou = func() bool {
		return true
	}
)

type infoMonitor struct {
	cbSize  uint32
	monitor retangulo
	work    retangulo
	flags   uint32
}

type lugarJanela struct {
	length    uint32
	flags     uint32
	showCmd   uint32
	minX      int32
	minY      int32
	maxX      int32
	maxY      int32
	normal    retangulo
}

type classeJan struct {
	cbSize        uint32
	style         uint32
	lpfnWndProc   uintptr
	cbClsExtra    int32
	cbWndExtra    int32
	hInstance     uintptr
	hIcon         uintptr
	hCursor       uintptr
	hbrBackground uintptr
	lpszMenuName  *uint16
	lpszClassName *uint16
	hIconSm       uintptr
}

type mensagem struct {
	hwnd    uintptr
	message uint32
	wParam  uintptr
	lParam  uintptr
	time    uint32
	x       int32
	y       int32
	priv    uint32
}

type retangulo struct {
	left, top, right, bottom int32
}

type objCom struct {
	vt *[4]uintptr
}

type janelaW2 struct {
	cheia  bool
	estilo uintptr
	lugar  *lugarJanela
	mu     sync.Mutex
	hwnd   uintptr
	env    uintptr
	ctrl   uintptr
	web    uintptr
	pronto bool
	falhou bool
	pediu  time.Time
	viu    time.Time
	url    *uint16
	inicio time.Time
}

var (
	jw       = &janelaW2{}
	comVivos []*objCom
	cbQI     = syscall.NewCallback(func(this, riid, ppv uintptr) uintptr {
		if ppv != 0 {
			*(*uintptr)(unsafe.Pointer(ppv)) = this
		}
		return 0
	})
	cbRef = syscall.NewCallback(func(this uintptr) uintptr {
		return 1
	})
)

func novoCom(invoke uintptr) uintptr {
	o := &objCom{vt: &[4]uintptr{cbQI, cbRef, cbRef, invoke}}
	comVivos = append(comVivos, o)
	return uintptr(unsafe.Pointer(o))
}

func com(obj uintptr, i int, args ...uintptr) uintptr {
	if obj == 0 {
		return 0x80004003
	}
	vt := *(*uintptr)(unsafe.Pointer(obj))
	fn := *(*uintptr)(unsafe.Pointer(vt + uintptr(i)*unsafe.Sizeof(uintptr(0))))
	todos := append([]uintptr{obj}, args...)
	r, _, _ := syscall.SyscallN(fn, todos...)
	return r
}

func falhouHR(r uintptr) bool {
	return int32(uint32(r)) < 0
}

func versaoMaior(a, b string) bool {
	pa := strings.Split(a, ".")
	pb := strings.Split(b, ".")
	for i := 0; i < len(pa) && i < len(pb); i++ {
		x, _ := strconv.Atoi(pa[i])
		y, _ := strconv.Atoi(pb[i])
		if x != y {
			return x > y
		}
	}
	return len(pa) > len(pb)
}

func acharWebView2() []string {
	type achado struct {
		ver string
		dll string
	}
	var lista []achado
	for _, b := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles"), os.Getenv("LocalAppData")} {
		if b == "" {
			continue
		}
		app := filepath.Join(b, "Microsoft", "EdgeWebView", "Application")
		es, err := os.ReadDir(app)
		if err != nil {
			continue
		}
		for _, e := range es {
			if !e.IsDir() {
				continue
			}
			dll := filepath.Join(app, e.Name(), "EBWebView", "x64", "EmbeddedBrowserWebView.dll")
			if _, err := os.Stat(dll); err == nil {
				lista = append(lista, achado{e.Name(), dll})
			}
		}
	}
	sort.Slice(lista, func(i, j int) bool { return versaoMaior(lista[i].ver, lista[j].ver) })
	out := []string{}
	for _, a := range lista {
		out = append(out, a.dll)
	}
	return out
}

func pastaDados() string {
	base := os.Getenv("LocalAppData")
	if base == "" {
		base = os.TempDir()
	}
	p := filepath.Join(base, "RuneEngine", subpastaDados)
	os.MkdirAll(p, 0o755)
	return p
}

func ajustarJanela() {
	if jw.ctrl == 0 || jw.hwnd == 0 {
		return
	}
	r := new(retangulo)
	pRetCli.Call(jw.hwnd, uintptr(unsafe.Pointer(r)))
	com(jw.ctrl, 6, uintptr(unsafe.Pointer(r)))
	runtime.KeepAlive(r)
}

func falharJanela() {
	jw.falhou = true
	if jw.hwnd != 0 {
		pPostar.Call(jw.hwnd, wmFalhou, 0, 0)
	}
}

var (
	cbFim = syscall.NewCallback(func(this, hr, b uintptr) uintptr {
		if !falhouHR(hr) {
			janelaViu()
		}
		return 0
	})
	hFim    uintptr
	cbTitul = syscall.NewCallback(func(this, sender, args uintptr) uintptr {
		p := new(uintptr)
		if !falhouHR(com(jw.web, 48, uintptr(unsafe.Pointer(p)))) && *p != 0 {
			pTitulo.Call(jw.hwnd, *p)
			pCoFree.Call(*p)
		}
		runtime.KeepAlive(p)
		return 0
	})
	cbFechou = syscall.NewCallback(func(this, sender, args uintptr) uintptr {
		pPostar.Call(jw.hwnd, wmFecharJa, 0, 0)
		return 0
	})
	cbTela = syscall.NewCallback(func(this, sender, args uintptr) uintptr {
		pPostar.Call(jw.hwnd, wmTela, 0, 0)
		return 0
	})
	cbCtrl = syscall.NewCallback(func(this, hr, ctrl uintptr) uintptr {
		if falhouHR(hr) || ctrl == 0 {
			falharJanela()
			return 0
		}
		com(ctrl, 1)
		jw.ctrl = ctrl
		web := new(uintptr)
		com(ctrl, 25, uintptr(unsafe.Pointer(web)))
		if *web == 0 {
			falharJanela()
			return 0
		}
		jw.web = *web
		ajustarJanela()
		cfg := new(uintptr)
		if !falhouHR(com(jw.web, 3, uintptr(unsafe.Pointer(cfg)))) && *cfg != 0 {
			com(*cfg, 10, 0)
			com(*cfg, 18, 0)
			com(*cfg, 2)
		}
		t1 := new(uint64)
		com(jw.web, 46, novoCom(cbTitul), uintptr(unsafe.Pointer(t1)))
		t2 := new(uint64)
		com(jw.web, 59, novoCom(cbFechou), uintptr(unsafe.Pointer(t2)))
		t3 := new(uint64)
		com(jw.web, 52, novoCom(cbTela), uintptr(unsafe.Pointer(t3)))
		runtime.KeepAlive(t3)
		if falhouHR(com(jw.web, 5, uintptr(unsafe.Pointer(jw.url)))) {
			falharJanela()
			return 0
		}
		com(ctrl, 12, 0)
		jw.mu.Lock()
		jw.pronto = true
		jw.mu.Unlock()
		runtime.KeepAlive(web)
		runtime.KeepAlive(cfg)
		runtime.KeepAlive(t1)
		runtime.KeepAlive(t2)
		return 0
	})
	cbEnv = syscall.NewCallback(func(this, hr, env uintptr) uintptr {
		if falhouHR(hr) || env == 0 {
			falharJanela()
			return 0
		}
		com(env, 1)
		jw.env = env
		if falhouHR(com(env, 3, jw.hwnd, novoCom(cbCtrl))) {
			falharJanela()
		}
		return 0
	})
	cbJanela = syscall.NewCallback(func(hwnd, msg, wp, lp uintptr) uintptr {
		switch uint32(msg) {
		case wmSize:
			ajustarJanela()
			return 0
		case wmSetFocus:
			if jw.ctrl != 0 {
				com(jw.ctrl, 12, 0)
			}
		case wmClose:
			aoFecharJanela()
			return 0
		case wmPedir:
			aoFecharJanela()
			return 0
		case wmTela:
			telaCheia()
			return 0
		case wmTimer:
			if wp == 1 {
				pSemTimer.Call(hwnd, 1)
				jw.mu.Lock()
				ok := jw.pronto
				jw.mu.Unlock()
				if !ok || !paginaCarregou() {
					jw.falhou = true
					pDestruir.Call(hwnd)
				}
			}
			return 0
		case wmFrente:
			if r, _, _ := pIconico.Call(hwnd); r != 0 {
				pMostrar.Call(hwnd, 9)
			}
			pFrente.Call(hwnd)
			return 0
		case wmFecharJa:
			pDestruir.Call(hwnd)
			return 0
		case wmFalhou:
			jw.falhou = true
			pDestruir.Call(hwnd)
			return 0
		case wmDestroy:
			if jw.ctrl != 0 {
				com(jw.ctrl, 24)
			}
			jw.mu.Lock()
			jw.hwnd = 0
			jw.mu.Unlock()
			pSairLoop.Call(0)
			return 0
		}
		r, _, _ := pPadrao.Call(hwnd, msg, wp, lp)
		return r
	})
)

func telaCheia() {
	if jw.web == 0 || jw.hwnd == 0 {
		return
	}
	v := new(int32)
	com(jw.web, 54, uintptr(unsafe.Pointer(v)))
	quer := *v != 0
	runtime.KeepAlive(v)
	if quer == jw.cheia {
		return
	}
	gwlStyle := ^uintptr(15)
	if quer {
		jw.lugar = &lugarJanela{}
		jw.lugar.length = uint32(unsafe.Sizeof(*jw.lugar))
		pPegaLugar.Call(jw.hwnd, uintptr(unsafe.Pointer(jw.lugar)))
		jw.estilo, _, _ = pPegaEstilo.Call(jw.hwnd, gwlStyle)
		mon, _, _ := pMonitor.Call(jw.hwnd, 2)
		mi := &infoMonitor{}
		mi.cbSize = uint32(unsafe.Sizeof(*mi))
		pInfoMon.Call(mon, uintptr(unsafe.Pointer(mi)))
		pPoeEstilo.Call(jw.hwnd, gwlStyle, (jw.estilo&^0x00CF0000)|0x80000000|0x10000000)
		pPosicao.Call(jw.hwnd, 0, uintptr(mi.monitor.left), uintptr(mi.monitor.top), uintptr(mi.monitor.right-mi.monitor.left), uintptr(mi.monitor.bottom-mi.monitor.top), 0x0020|0x0040)
		runtime.KeepAlive(mi)
	} else {
		pPoeEstilo.Call(jw.hwnd, gwlStyle, jw.estilo)
		if jw.lugar != nil {
			pPoeLugar.Call(jw.hwnd, uintptr(unsafe.Pointer(jw.lugar)))
		}
		pPosicao.Call(jw.hwnd, 0, 0, 0, 0, 0, 0x0001|0x0002|0x0004|0x0020|0x0040)
	}
	jw.cheia = quer
	ajustarJanela()
}

func rodarScript(js string) {
	if jw.web == 0 {
		return
	}
	p, _ := syscall.UTF16PtrFromString(js)
	if hFim == 0 {
		hFim = novoCom(cbFim)
	}
	com(jw.web, 29, uintptr(unsafe.Pointer(p)), hFim)
	runtime.KeepAlive(p)
}

func janelaViu() {
	jw.mu.Lock()
	jw.viu = time.Now()
	jw.mu.Unlock()
}

func acharJanela() uintptr {
	c, _ := syscall.UTF16PtrFromString(classeJanela)
	h, _, _ := pAchaJan.Call(uintptr(unsafe.Pointer(c)), 0)
	runtime.KeepAlive(c)
	return h
}

func fecharJanela() bool {
	h := acharJanela()
	if h == 0 {
		return false
	}
	pPostar.Call(h, wmFecharJa, 0, 0)
	return true
}

func trazerJanela() bool {
	h := acharJanela()
	if h == 0 {
		return false
	}
	if r, _, _ := pIconico.Call(h); r != 0 {
		pMostrar.Call(h, 9)
	}
	pFrente.Call(h)
	pPostar.Call(h, wmFrente, 0, 0)
	return true
}

func pedirFecharPagina(tok string) {
	jw.mu.Lock()
	viu := jw.viu
	jw.mu.Unlock()
	semResposta := !jw.pediu.IsZero() && time.Since(jw.pediu) > 5*time.Second && viu.Before(jw.pediu)
	if jw.web == 0 || semResposta {
		pDestruir.Call(jw.hwnd)
		return
	}
	jw.pediu = time.Now()
	rodarScript(`(function(){var h={'X-Rune':'` + tok + `'};if(window.runePedirFechar){window.runePedirFechar()}else{fetch('/rune/fechar',{method:'POST',headers:h})}})()`)
}

func filhoJanela() {
	a := map[string]string{}
	for i := 2; i+1 < len(os.Args); i += 2 {
		a[os.Args[i]] = os.Args[i+1]
	}
	w, _ := strconv.Atoi(a["--larg"])
	h, _ := strconv.Atoi(a["--alt"])
	if w < 320 || h < 240 {
		w, h = 1280, 800
	}
	if a["--dados"] != "" {
		subpastaDados = a["--dados"]
	}
	if tok := a["--token"]; tok != "" {
		aoFecharJanela = func() {
			pedirFecharPagina(tok)
		}
	}
	nome := a["--nome"]
	if nome == "" {
		nome = "Rune Engine"
	}
	if janelaPropria(a["--url"], w, h, a["--max"] == "1", nome) {
		os.Exit(0)
	}
	os.Exit(3)
}

func janelaEmOutroProcesso(u string, w, h int, maximizar bool, nome, dados, token string, viva func() bool) bool {
	if len(acharWebView2()) == 0 {
		return false
	}
	exe, err := os.Executable()
	if err != nil {
		return false
	}
	m := "0"
	if maximizar {
		m = "1"
	}
	cmd := exec.Command(exe, "--janela", "--url", u, "--larg", strconv.Itoa(w), "--alt", strconv.Itoa(h), "--max", m, "--nome", nome, "--dados", dados, "--token", token)
	if err := cmd.Start(); err != nil {
		return false
	}
	inicio := time.Now()
	fim := make(chan int, 1)
	go func() {
		err := cmd.Wait()
		code := 0
		if err != nil {
			code = -1
			if ee, ok := err.(*exec.ExitError); ok {
				code = ee.ExitCode()
			}
		}
		fim <- code
	}()
	for {
		select {
		case code := <-fim:
			if code == 0 {
				return true
			}
			if code == 3 {
				return false
			}
			if viva != nil {
				return viva()
			}
			return time.Since(inicio) > 20*time.Second
		case <-time.After(500 * time.Millisecond):
			if viva != nil && !viva() && time.Since(inicio) > 45*time.Second {
				cmd.Process.Kill()
				<-fim
				return false
			}
		}
	}
}

func janelaPropria(u string, largura, altura int, maximizar bool, nomeJanela string) bool {
	dlls := acharWebView2()
	if len(dlls) == 0 {
		return false
	}
	pCoInit.Call(0, 2)
	inst, _, _ := pModulo.Call(0)
	classe, _ := syscall.UTF16PtrFromString(classeJanela)
	titulo, _ := syscall.UTF16PtrFromString(nomeJanela)
	icone, _, _ := pIcone.Call(inst, 1)
	cursor, _, _ := pCursor.Call(0, 32512)
	fundo, _, _ := pPincel.Call(0x1c0e12)
	wc := &classeJan{style: 3, lpfnWndProc: cbJanela, hInstance: inst, hIcon: icone, hCursor: cursor, hbrBackground: fundo, lpszClassName: classe, hIconSm: icone}
	wc.cbSize = uint32(unsafe.Sizeof(*wc))
	if r, _, _ := pRegClasse.Call(uintptr(unsafe.Pointer(wc))); r == 0 {
		return false
	}
	h, _, _ := pCriarJan.Call(0, uintptr(unsafe.Pointer(classe)), uintptr(unsafe.Pointer(titulo)), 0x00CF0000, 0x80000000, 0x80000000, uintptr(largura), uintptr(altura), 0, 0, inst, 0)
	if h == 0 {
		return false
	}
	jw.mu.Lock()
	jw.hwnd = h
	jw.inicio = time.Now()
	jw.mu.Unlock()
	jw.url, _ = syscall.UTF16PtrFromString(u)
	if maximizar {
		pMostrar.Call(h, 3)
	} else {
		pMostrar.Call(h, 1)
	}
	pAtualizar.Call(h)
	dados, _ := syscall.UTF16PtrFromString(pastaDados())
	nome, _ := syscall.BytePtrFromString("CreateWebViewEnvironmentWithOptionsInternal")
	comecou := false
	for _, dll := range dlls {
		caminho, _ := syscall.UTF16PtrFromString(dll)
		mod, _, _ := pCarregar.Call(uintptr(unsafe.Pointer(caminho)), 0, 8)
		if mod == 0 {
			continue
		}
		fn, _, _ := pEndereco.Call(mod, uintptr(unsafe.Pointer(nome)))
		if fn == 0 {
			continue
		}
		hEnv := novoCom(cbEnv)
		for _, tipo := range []uintptr{0, 1} {
			r, _, _ := syscall.SyscallN(fn, 1, tipo, uintptr(unsafe.Pointer(dados)), 0, hEnv)
			if !falhouHR(r) {
				comecou = true
				break
			}
		}
		if comecou {
			break
		}
	}
	runtime.KeepAlive(dados)
	runtime.KeepAlive(nome)
	if !comecou {
		pDestruir.Call(h)
		bombear()
		return false
	}
	pTimer.Call(h, 1, 30000, 0)
	bombear()
	runtime.KeepAlive(wc)
	runtime.KeepAlive(classe)
	runtime.KeepAlive(titulo)
	return !jw.falhou
}

func bombear() {
	m := new(mensagem)
	for {
		r, _, _ := pPegarMsg.Call(uintptr(unsafe.Pointer(m)), 0, 0, 0)
		if r == 0 || int32(uint32(r)) == -1 {
			break
		}
		pTraduzir.Call(uintptr(unsafe.Pointer(m)))
		pDespachar.Call(uintptr(unsafe.Pointer(m)))
	}
	runtime.KeepAlive(m)
}
