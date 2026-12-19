@echo off
setlocal
title Kiwi Browser NXT - Ver progreso
where ssh >nul 2>&1 || goto :sinssh
set "IPFILE=%~dp0servidor-ip.txt"
set "ULTIMA="
if exist "%IPFILE%" set /p ULTIMA=<"%IPFILE%"
if defined ULTIMA echo Ultima IP usada: %ULTIMA% . Si es la misma, solo presiona Enter.
set "IP=%ULTIMA%"
set /p "IP=Escribe o pega la IP de tu servidor y presiona Enter: "
for /f "tokens=* delims= " %%a in ("%IP%") do set "IP=%%a"
if not defined IP goto :sinip
> "%IPFILE%" echo %IP%
set "SSHOPT=-o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -o ConnectTimeout=20"

echo.
echo Para salir de la pantalla del servidor, cierra esta ventana con la X.
echo NO presiones Ctrl+C: eso detiene la compilacion.
echo.
ssh -t %SSHOPT% root@%IP% "bash /root/kiwi-next/servidor/ver.sh 2>/dev/null || echo Todavia no hay nada en el servidor. Usa 1-subir-y-compilar.bat" || goto :noconecta
echo.
pause
exit /b 0

:sinssh
echo.
echo No encuentro el programa ssh en este Windows.
echo Instalalo asi: Configuracion, Aplicaciones, Caracteristicas opcionales,
echo Agregar una caracteristica, busca "Cliente OpenSSH" e instalalo.
echo Luego vuelve a abrir este archivo.
pause
exit /b 1

:sinip
echo No escribiste ninguna IP.
pause
exit /b 1

:noconecta
echo.
echo No pude entrar al servidor. Revisa la guia, seccion "Si algo sale mal".
echo Lo mas comun: la IP esta mal escrita, el servidor todavia esta arrancando
echo (espera 1 minuto) o el servidor se creo sin tu llave SSH.
pause
exit /b 1
