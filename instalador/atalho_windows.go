//go:build windows

package main

import (
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"syscall"
	"unsafe"
)

type guid struct {
	a    uint32
	b, c uint16
	d    [8]byte
}

type objCOM struct {
	metodos *[24]uintptr
}

var (
	ole32      = syscall.NewLazyDLL("ole32.dll")
	coIniciar  = ole32.NewProc("CoInitializeEx")
	coEncerrar = ole32.NewProc("CoUninitialize")
	coCriar    = ole32.NewProc("CoCreateInstance")
	coLiberar  = ole32.NewProc("CoTaskMemFree")
	conhecida  = shell32.NewProc("SHGetKnownFolderPath")

	classeAtalho    = guid{0x00021401, 0, 0, [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	contratoAtalho  = guid{0x000214F9, 0, 0, [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	contratoArquivo = guid{0x0000010B, 0, 0, [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	pastaMesa       = guid{0xB4BFCC3A, 0xDB2C, 0x424C, [8]byte{0xB0, 0x29, 0x7F, 0xE9, 0x9A, 0x87, 0xC6, 0x41}}
	pastaIniciar    = guid{0xA77F5D77, 0x2E2B, 0x44C3, [8]byte{0xA6, 0xA2, 0xAB, 0xA6, 0x01, 0x05, 0x4A, 0x51}}
	soNesteThread   = uintptr(2)
)

func falhou(r uintptr) bool {
	return int32(r) < 0
}

//go:uintptrescapes
func (o *objCOM) chama(i int, a ...uintptr) uintptr {
	r, _, _ := syscall.SyscallN(o.metodos[i], append([]uintptr{uintptr(unsafe.Pointer(o))}, a...)...)
	runtime.KeepAlive(o)
	return r
}

func (o *objCOM) texto(i int, v string, mais ...uintptr) error {
	p, err := syscall.UTF16PtrFromString(v)
	if err != nil {
		return err
	}
	r := o.chama(i, append([]uintptr{uintptr(unsafe.Pointer(p))}, mais...)...)
	runtime.KeepAlive(p)
	if falhou(r) {
		return fmt.Errorf("atalho: passo %d deu %#x", i, uint32(r))
	}
	return nil
}

func pastaConhecida(id guid) (string, error) {
	p := new(*uint16)
	r, _, _ := conhecida.Call(uintptr(unsafe.Pointer(&id)), 0, 0, uintptr(unsafe.Pointer(p)))
	if falhou(r) || *p == nil {
		return "", fmt.Errorf("pasta do Windows: %#x", uint32(r))
	}
	defer coLiberar.Call(uintptr(unsafe.Pointer(*p)))
	n := 0
	for *(*uint16)(unsafe.Add(unsafe.Pointer(*p), n*2)) != 0 {
		n++
	}
	return syscall.UTF16ToString(unsafe.Slice(*p, n)), nil
}

func criarAtalho(lnk, alvo, args, pasta, desc string) error {
	o := new(*objCOM)
	r, _, _ := coCriar.Call(uintptr(unsafe.Pointer(&classeAtalho)), 0, 1, uintptr(unsafe.Pointer(&contratoAtalho)), uintptr(unsafe.Pointer(o)))
	if falhou(r) || *o == nil {
		return fmt.Errorf("atalho: %#x", uint32(r))
	}
	defer (*o).chama(2)
	for _, c := range []struct {
		i int
		v string
	}{{20, alvo}, {11, args}, {9, pasta}, {7, desc}} {
		if err := (*o).texto(c.i, c.v); err != nil {
			return err
		}
	}
	if err := (*o).texto(17, alvo, 0); err != nil {
		return err
	}
	f := new(*objCOM)
	if r := (*o).chama(0, uintptr(unsafe.Pointer(&contratoArquivo)), uintptr(unsafe.Pointer(f))); falhou(r) || *f == nil {
		return fmt.Errorf("atalho: gravar deu %#x", uint32(r))
	}
	defer (*f).chama(2)
	return (*f).texto(6, lnk, 1)
}

func criarAtalhos(exe, dest string, naMesa bool) []string {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	if r, _, _ := coIniciar.Call(0, soNesteThread); !falhou(r) {
		defer coEncerrar.Call()
	}
	var feitos []string
	faz := func(id guid, nome, args, desc string) {
		p, err := pastaConhecida(id)
		if err != nil {
			return
		}
		os.MkdirAll(p, 0o755)
		l := filepath.Join(p, nome)
		if criarAtalho(l, exe, args, dest, desc) == nil {
			feitos = append(feitos, l)
		}
	}
	faz(pastaIniciar, "Rune Engine.lnk", "", "Rune Engine: faça jogos 2D e 3D")
	if naMesa {
		faz(pastaMesa, "Rune Engine.lnk", "", "Rune Engine: faça jogos 2D e 3D")
	}
	faz(pastaIniciar, "Rune Engine (navegador).lnk", "--navegador", "Rune Engine aberta pelo navegador, do jeito antigo")
	return feitos
}
