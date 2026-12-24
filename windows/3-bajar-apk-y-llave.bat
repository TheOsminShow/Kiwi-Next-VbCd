@echo off
setlocal
title Kiwi NXT - Paso 3: bajar el APK y tu llave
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
echo [1/2] Bajando los 2 APK, puede tardar unos minutos...
scp %SSHOPT% "root@%IP%:/root/*.apk" "%DEST%" || goto :noapk
echo [2/2] Bajando tu llave de firma...
scp %SSHOPT% -r "root@%IP%:/root/kiwi-next-work/uc_keystore" "%DEST%" || goto :nollave
scp %SSHOPT% "root@%IP%:/root/kiwi-next-registro.txt" "%DEST%" >nul 2>&1
echo.
echo ==================================================================
echo  LISTO. Todo quedo en la carpeta:
echo  %DEST%
echo.
echo  Son 2 APK del mismo navegador, con tu firma. Instala uno:
echo    -smalldownload: pesa menos para pasarlo al telefono
echo    -smallinstall:  pesa mas, pero instalado ocupa menos espacio
echo.
echo  1. Copia esa carpeta COMPLETA a Google Drive o a una USB.
echo     La subcarpeta uc_keystore es tu llave: no la compartas.
echo  2. Ahora BORRA el servidor en la pagina de tu proveedor. Apagarlo NO basta.
echo ==================================================================
explorer "%DEST%"
pause
exit /b 0

:noapk
echo.
echo No encontre los APK en el servidor. Revisa con 2-ver-progreso.bat
echo si la compilacion ya dijo LISTO. Si se detuvo por un error, abre
echo 4-bajar-errores.bat y mandale a Claude el archivo que baja.
pause
exit /b 1

:nollave
echo.
echo Baje el APK pero no la llave. Vuelve a intentar antes de borrar el servidor.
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
