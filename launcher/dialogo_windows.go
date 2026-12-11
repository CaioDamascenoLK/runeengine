package main

import (
	"fmt"
	"runtime"
	"strings"
	"syscall"
	"unsafe"
)

var (
	dialogoCriarCOM = ole32.NewProc("CoCreateInstance")
	dialogoFimCOM   = ole32.NewProc("CoUninitialize")
	dialogoFrente   = u32.NewProc("GetForegroundWindow")
	dialogoAbrirCL  = syscall.GUID{Data1: 0xdc1c5a9c, Data2: 0xe88a, Data3: 0x4dde, Data4: [8]byte{0xa5, 0xa1, 0x60, 0xf8, 0x2a, 0x20, 0xae, 0xf7}}
	dialogoAbrirID  = syscall.GUID{Data1: 0xd57c7288, Data2: 0xd4ad, Data3: 0x4768, Data4: [8]byte{0xbe, 0x02, 0x9d, 0x96, 0x95, 0x32, 0xd9, 0x60}}
	dialogoSalvarCL = syscall.GUID{Data1: 0xc0b4e2f3, Data2: 0xba21, Data3: 0x4773, Data4: [8]byte{0x8d, 0xba, 0x33, 0x5e, 0xc9, 0x46, 0xeb, 0x8b}}
	dialogoSalvarID = syscall.GUID{Data1: 0x84bccd23, Data2: 0x5fde, Data3: 0x4cdb, Data4: [8]byte{0xae, 0xa4, 0xaf, 0x64, 0xb8, 0x3d, 0x78, 0xab}}
)

const (
	ifdShow             = 3
	ifdSetFileTypes     = 4
	ifdSetOptions       = 9
	ifdGetOptions       = 10
	ifdSetFileName      = 15
	ifdSetTitle         = 17
	ifdGetResult        = 20
	ifdSetDefaultExt    = 22
	shellGetDisplayName = 5
	fosPickFolders      = 0x20
	fosForceFileSystem  = 0x40
	sigdnFileSystemPath = 0x80058000
	hrDialogoCancelado  = 0x800704c7
)

type filtroCOM struct {
	nome, extensoes *uint16
}

func enderecoCOM(obj uintptr, metodo int) uintptr {
	vt := *(*uintptr)(unsafe.Pointer(obj))
	return *(*uintptr)(unsafe.Pointer(vt + uintptr(metodo)*unsafe.Sizeof(uintptr(0))))
}

func erroDialogoCOM(hr uintptr) error {
	if falhouHR(hr) {
		return fmt.Errorf("o diálogo do Windows retornou o erro 0x%08x", uint32(hr))
	}
	return nil
}

func textoDialogoCOM(obj uintptr, metodo int, texto string) error {
	if texto == "" {
		return nil
	}
	p, err := syscall.UTF16PtrFromString(texto)
	if err != nil {
		return err
	}
	hr, _, _ := syscall.SyscallN(enderecoCOM(obj, metodo), obj, uintptr(unsafe.Pointer(p)))
	return erroDialogoCOM(hr)
}

func dialogoNativo(d pedidoDialogo) (string, error) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	hr, _, _ := pCoInit.Call(0, 2)
	if err := erroDialogoCOM(hr); err != nil {
		return "", err
	}
	defer dialogoFimCOM.Call()

	cl, id := &dialogoAbrirCL, &dialogoAbrirID
	if d.Tipo == "salvar" {
		cl, id = &dialogoSalvarCL, &dialogoSalvarID
	}
	var obj uintptr
	hr, _, _ = dialogoCriarCOM.Call(uintptr(unsafe.Pointer(cl)), 0, 1, uintptr(unsafe.Pointer(id)), uintptr(unsafe.Pointer(&obj)))
	if err := erroDialogoCOM(hr); err != nil {
		return "", err
	}
	defer com(obj, 2)

	var op uint32
	hr, _, _ = syscall.SyscallN(enderecoCOM(obj, ifdGetOptions), obj, uintptr(unsafe.Pointer(&op)))
	if err := erroDialogoCOM(hr); err != nil {
		return "", err
	}
	op |= fosForceFileSystem
	if d.Tipo == "pasta" {
		op |= fosPickFolders
	}
	if err := erroDialogoCOM(com(obj, ifdSetOptions, uintptr(op))); err != nil {
		return "", err
	}
	if d.Tipo != "pasta" && len(d.Filtros) > 0 {
		filtros := make([]filtroCOM, 0, len(d.Filtros))
		for _, f := range d.Filtros {
			nome, _ := syscall.UTF16PtrFromString(f.Nome)
			ext, _ := syscall.UTF16PtrFromString(f.padrao(";"))
			filtros = append(filtros, filtroCOM{nome, ext})
		}
		hr, _, _ = syscall.SyscallN(enderecoCOM(obj, ifdSetFileTypes), obj, uintptr(len(filtros)), uintptr(unsafe.Pointer(&filtros[0])))
		if err := erroDialogoCOM(hr); err != nil {
			return "", err
		}
	}
	if err := textoDialogoCOM(obj, ifdSetTitle, d.Titulo); err != nil {
		return "", err
	}
	if d.Tipo == "salvar" {
		if err := textoDialogoCOM(obj, ifdSetFileName, d.Nome); err != nil {
			return "", err
		}
		if err := textoDialogoCOM(obj, ifdSetDefaultExt, strings.TrimPrefix(d.Extensao, ".")); err != nil {
			return "", err
		}
	}
	dono := acharJanela()
	if dono == 0 {
		dono, _, _ = dialogoFrente.Call()
	}
	hr = com(obj, ifdShow, dono)
	if uint32(hr) == hrDialogoCancelado {
		return "", nil
	}
	if err := erroDialogoCOM(hr); err != nil {
		return "", err
	}

	var item uintptr
	hr, _, _ = syscall.SyscallN(enderecoCOM(obj, ifdGetResult), obj, uintptr(unsafe.Pointer(&item)))
	if err := erroDialogoCOM(hr); err != nil {
		return "", err
	}
	defer com(item, 2)
	var nome *uint16
	hr, _, _ = syscall.SyscallN(enderecoCOM(item, shellGetDisplayName), item, sigdnFileSystemPath, uintptr(unsafe.Pointer(&nome)))
	if err := erroDialogoCOM(hr); err != nil {
		return "", err
	}
	defer pCoFree.Call(uintptr(unsafe.Pointer(nome)))
	var dados []uint16
	for p := unsafe.Pointer(nome); *(*uint16)(p) != 0; p = unsafe.Add(p, 2) {
		dados = append(dados, *(*uint16)(p))
	}
	return syscall.UTF16ToString(dados), nil
}
