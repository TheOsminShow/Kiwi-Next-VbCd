@echo off
setlocal
title Kiwi NXT - Paso 0: crear tu llave SSH
where ssh-keygen >nul 2>&1 || goto :sinssh
if not exist "%USERPROFILE%\.ssh" mkdir "%USERPROFILE%\.ssh"
set "LLAVE=%USERPROFILE%\.ssh\id_ed25519"
if not exist "%LLAVE%.pub" goto :crear
rem La publica sola no basta: la privada tiene que abrir. Si se borro o se
rem reemplazo (por ejemplo, con el texto de la publica), no abre.
ssh-keygen -y -P "" -f "%LLAVE%" >nul 2>&1 && goto :copiar
echo.
echo Tu llave privada SSH (%LLAVE%) no abre: se borro o se reemplazo.
echo Sin ella no puedes entrar a los servidores que creaste con esta llave.
echo Si le pusiste una contrasena a esa llave, responde N.
echo.
choice /c SN /m "Guardo la vieja aparte (no se borra nada) y creo una llave nueva?"
if errorlevel 2 goto :cancelado
if exist "%LLAVE%" move /y "%LLAVE%" "%LLAVE%.no-abre" >nul
move /y "%LLAVE%.pub" "%LLAVE%.pub.vieja" >nul
echo Guarde las viejas como id_ed25519.no-abre e id_ed25519.pub.vieja
echo En tu proveedor agrega la llave NUEVA y crea el servidor con ella.

:crear
echo Creando tu llave SSH...
ssh-keygen -q -t ed25519 -N "" -C "kiwi-next" -f "%LLAVE%"
if not exist "%LLAVE%.pub" goto :fallo

:copiar
type "%USERPROFILE%\.ssh\id_ed25519.pub" | clip
echo.
echo ==================================================================
echo  LISTO. Tu llave publica YA ESTA COPIADA. Es esta linea:
echo.
type "%USERPROFILE%\.ssh\id_ed25519.pub"
echo.
echo  Al crear el servidor (Hetzner, OVHcloud, UpCloud...), en "SSH keys" toca
echo  "Add SSH key" y pega con Ctrl+V.
echo ==================================================================
pause
exit /b 0

:cancelado
echo No toque nada. Si tienes otra copia de tu llave privada, ponla en
echo %LLAVE% y vuelve a abrir este archivo.
pause
exit /b 1

:fallo
echo No se pudo crear la llave SSH.
pause
exit /b 1

:sinssh
echo.
echo No encuentro el programa ssh-keygen en este Windows.
echo Instalalo asi: Configuracion, Aplicaciones, Caracteristicas opcionales,
echo Agregar una caracteristica, busca "Cliente OpenSSH" e instalalo.
echo Luego vuelve a abrir este archivo.
pause
exit /b 1
