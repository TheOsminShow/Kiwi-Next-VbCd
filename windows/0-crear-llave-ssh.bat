@echo off
setlocal
title Kiwi NXT - Paso 0: crear tu llave SSH
where ssh-keygen >nul 2>&1 || goto :sinssh
if not exist "%USERPROFILE%\.ssh" mkdir "%USERPROFILE%\.ssh"
if exist "%USERPROFILE%\.ssh\id_ed25519.pub" goto :copiar
echo Creando tu llave SSH...
ssh-keygen -q -t ed25519 -N "" -C "kiwi-next" -f "%USERPROFILE%\.ssh\id_ed25519"
if not exist "%USERPROFILE%\.ssh\id_ed25519.pub" goto :fallo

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
