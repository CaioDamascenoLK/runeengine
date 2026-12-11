//go:build windows

package main

import (
	"encoding/base64"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unicode/utf16"
	"unsafe"
)

const hkcu = uintptr(0x80000001)

var (
	user32     = syscall.NewLazyDLL("user32.dll")
	shell32    = syscall.NewLazyDLL("shell32.dll")
	advapi32   = syscall.NewLazyDLL("advapi32.dll")
	caixaMsg   = user32.NewProc("MessageBoxW")
	mudouAssoc = shell32.NewProc("SHChangeNotify")
	regCriar   = advapi32.NewProc("RegCreateKeyExW")
	regValor   = advapi32.NewProc("RegSetValueExW")
	regFechar  = advapi32.NewProc("RegCloseKey")
)

func pastaPadrao() string {
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		base = filepath.Join(os.Getenv("USERPROFILE"), "AppData", "Local")
	}
	return filepath.Join(base, "Programs", "Rune Engine")
}

func navegadores() []string {
	bases := []string{os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)"), os.Getenv("LocalAppData")}
	var lista []string
	for _, rel := range []string{`Google\Chrome\Application\chrome.exe`, `Microsoft\Edge\Application\msedge.exe`, `BraveSoftware\Brave-Browser\Application\brave.exe`} {
		for _, b := range bases {
			if b != "" {
				lista = append(lista, filepath.Join(b, rel))
			}
		}
	}
	return lista
}

func abrirJanela(u string) bool {
	for _, nav := range navegadores() {
		if _, err := os.Stat(nav); err != nil {
			continue
		}
		if exec.Command(nav, "--app="+u, "--window-size=640,600").Start() == nil {
			return true
		}
	}
	return false
}

func caixa(msg string, tipo uintptr) uintptr {
	texto, _ := syscall.UTF16PtrFromString(msg)
	titulo, _ := syscall.UTF16PtrFromString("Rune Engine")
	r, _, _ := caixaMsg.Call(0, uintptr(unsafe.Pointer(texto)), uintptr(unsafe.Pointer(titulo)), tipo)
	return r
}

func avisar(msg string) {
	caixa(msg, 0x40)
}

func perguntar(msg string) bool {
	return caixa(msg, 0x24) == 6
}

func chave(k string) (syscall.Handle, error) {
	var h syscall.Handle
	p, err := syscall.UTF16PtrFromString(k)
	if err != nil {
		return 0, err
	}
	r, _, _ := regCriar.Call(hkcu, uintptr(unsafe.Pointer(p)), 0, 0, 0, 0x20006, 0, uintptr(unsafe.Pointer(&h)), 0)
	if r != 0 {
		return 0, syscall.Errno(r)
	}
	return h, nil
}

func texto(k, nome, valor string) error {
	h, err := chave(k)
	if err != nil {
		return err
	}
	defer regFechar.Call(uintptr(h))
	var np *uint16
	if nome != "" {
		np, _ = syscall.UTF16PtrFromString(nome)
	}
	v, err := syscall.UTF16FromString(valor)
	if err != nil {
		return err
	}
	r, _, _ := regValor.Call(uintptr(h), uintptr(unsafe.Pointer(np)), 0, 1, uintptr(unsafe.Pointer(&v[0])), uintptr(len(v)*2))
	if r != 0 {
		return syscall.Errno(r)
	}
	return nil
}

func numero(k, nome string, valor uint32) error {
	h, err := chave(k)
	if err != nil {
		return err
	}
	defer regFechar.Call(uintptr(h))
	np, _ := syscall.UTF16PtrFromString(nome)
	r, _, _ := regValor.Call(uintptr(h), uintptr(unsafe.Pointer(np)), 0, 4, uintptr(unsafe.Pointer(&valor)), 4)
	if r != 0 {
		return syscall.Errno(r)
	}
	return nil
}

func aspas(s string) string {
	return "'" + strings.ReplaceAll(s, "'", "''") + "'"
}

func powershell(script string) (string, error) {
	u := utf16.Encode([]rune(script))
	b := make([]byte, len(u)*2)
	for i, c := range u {
		b[i*2] = byte(c)
		b[i*2+1] = byte(c >> 8)
	}
	c := exec.Command("powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", base64.StdEncoding.EncodeToString(b))
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	out, err := c.Output()
	return string(out), err
}

func registrar(dest string, o opcoes, total int64) ([]string, error) {
	exe := filepath.Join(dest, "RuneEngine.exe")
	ico := filepath.Join(dest, "rune-arquivo.ico")
	un := `Software\Microsoft\Windows\CurrentVersion\Uninstall\RuneEngine`
	for _, kv := range [][2]string{
		{"DisplayName", "Rune Engine"},
		{"DisplayVersion", versao},
		{"Publisher", "Rune Engine"},
		{"DisplayIcon", exe + ",0"},
		{"InstallLocation", dest},
		{"UninstallString", `"` + exe + `" --desinstalar`},
	} {
		if err := texto(un, kv[0], kv[1]); err != nil {
			return nil, err
		}
	}
	numero(un, "NoModify", 1)
	numero(un, "NoRepair", 1)
	numero(un, "EstimatedSize", uint32(total/1024))
	if o.Assoc {
		texto(`Software\Classes\.rune`, "", "RuneEngine.Projeto")
		texto(`Software\Classes\.rune`, "Content Type", "application/x-rune")
		texto(`Software\Classes\.rune\OpenWithProgids`, "RuneEngine.Projeto", "")
		texto(`Software\Classes\RuneEngine.Projeto`, "", "Projeto da Rune Engine")
		texto(`Software\Classes\RuneEngine.Projeto`, "FriendlyTypeName", "Projeto da Rune Engine")
		texto(`Software\Classes\RuneEngine.Projeto\DefaultIcon`, "", `"`+ico+`"`)
		texto(`Software\Classes\RuneEngine.Projeto\shell\open\command`, "", `"`+exe+`" "%1"`)
	}
	script := strings.Join([]string{
		"$w = New-Object -ComObject WScript.Shell",
		"$alvo = " + aspas(exe),
		"$pasta = " + aspas(dest),
		"$lista = @([Environment]::GetFolderPath('Programs'))",
	}, "\n")
	if o.Area {
		script += "\n$lista += [Environment]::GetFolderPath('Desktop')"
	}
	script += "\nforeach ($d in $lista) {\n$l = Join-Path $d 'Rune Engine.lnk'\n$s = $w.CreateShortcut($l)\n$s.TargetPath = $alvo\n$s.WorkingDirectory = $pasta\n$s.IconLocation = $alvo + ',0'\n$s.Description = 'Rune Engine: faça jogos 2D e 3D'\n$s.Save()\nWrite-Output $l\n}" + "\n$l2 = Join-Path ([Environment]::GetFolderPath('Programs')) 'Rune Engine (navegador).lnk'\n$s2 = $w.CreateShortcut($l2)\n$s2.TargetPath = $alvo\n$s2.Arguments = '--navegador'\n$s2.WorkingDirectory = $pasta\n$s2.IconLocation = $alvo + ',0'\n$s2.Description = 'Rune Engine aberta pelo navegador, do jeito antigo'\n$s2.Save()\nWrite-Output $l2"
	out, err := powershell(script)
	var atalhos []string
	for _, l := range strings.Split(out, "\n") {
		l = strings.TrimSpace(l)
		if strings.HasSuffix(strings.ToLower(l), ".lnk") {
			atalhos = append(atalhos, l)
		}
	}
	if err != nil && len(atalhos) == 0 {
		atalhos = nil
	}
	mudouAssoc.Call(0x08000000, 0, 0, 0)
	return atalhos, nil
}
