@echo off
setlocal
title Kiwi NXT - Bajar los errores
where scp >nul 2>&1 || goto :sinssh
pushd "%~dp0.."
set "PROY=%CD%"
popd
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

set "DEST=%PROY%\resultado"
if not exist "%DEST%" mkdir "%DEST%"
echo.
echo [1/2] Juntando los errores en el servidor...
echo.
ssh %SSHOPT% root@%IP% "python3 /root/kiwi-next/servidor/errores.py" || goto :noinforme
echo.
echo [2/2] Bajando el informe...
scp %SSHOPT% -q "root@%IP%:/root/kiwi-next-errores.txt" "%DEST%" || goto :noconecta
echo.
echo ==================================================================
echo  LISTO. Mandale a Claude este archivo:
echo  %DEST%\kiwi-next-errores.txt
echo.
echo  Dice en que parte se detuvo, que fallo y que parche lo toca.
echo  No lleva tu llave ni su contrasena.
echo ==================================================================
explorer /select,"%DEST%\kiwi-next-errores.txt"
pause
exit /b 0

:noinforme
echo.
echo No pude armar el informe. Lo mas comun: la compilacion todavia no empieza,
echo o no se pudo entrar al servidor. Revisa con 2-ver-progreso.bat
pause
exit /b 1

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
