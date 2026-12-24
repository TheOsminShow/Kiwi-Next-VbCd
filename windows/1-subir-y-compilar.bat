@echo off
setlocal
title Kiwi NXT - Paso 1: subir y compilar
where ssh >nul 2>&1 || goto :sinssh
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

echo.
echo [1/3] Probando la conexion con %IP% ...
ssh %SSHOPT% root@%IP% "echo Conectado." && goto :conectado
echo.
echo No pude entrar como root. Pruebo con el usuario ubuntu, que es como
echo entran OVHcloud y otros proveedores. Tarda unos segundos...
ssh %SSHOPT% ubuntu@%IP% "sudo mkdir -p /root/.ssh /etc/ssh/sshd_config.d && sudo cp ~/.ssh/authorized_keys /root/.ssh/authorized_keys && sudo chmod 700 /root/.ssh && sudo chmod 600 /root/.ssh/authorized_keys && echo 'PermitRootLogin prohibit-password' | sudo tee /etc/ssh/sshd_config.d/00-kiwi-next-root.conf >/dev/null && (sudo systemctl restart ssh || sudo systemctl restart sshd) && echo Root habilitado." || goto :noconecta
ssh %SSHOPT% root@%IP% "echo Conectado." || goto :noconecta
:conectado

rem Si esta compilando, solo se muestra su pantalla. Si la pantalla quedo abierta pero
rem ya termino o se detuvo, se cierra para subir el proyecto otra vez con el arreglo.
ssh %SSHOPT% root@%IP% "if pgrep -f '^bash [^ ]*/[c]ompilar-todo[.]sh$' >/dev/null; then exit 0; fi; tmux kill-session -t kiwi 2>/dev/null; exit 1" >nul 2>&1
if errorlevel 2 goto :noconecta
if not errorlevel 1 goto :yacorre

echo [2/3] Subiendo el proyecto, menos de 1 minuto...
ssh %SSHOPT% root@%IP% "rm -rf /root/kiwi-next && mkdir -p /root/kiwi-next" || goto :noconecta
scp %SSHOPT% -q -r "%PROY%\scripts" "%PROY%\servidor" "%PROY%\patches" "%PROY%\flags" "%PROY%\config.env" root@%IP%:/root/kiwi-next/ || goto :nosube
if exist "%PROY%\mi-llave\*.keystore" (
  echo Subiendo tu llave de firma de la carpeta mi-llave...
  scp %SSHOPT% -q -r "%PROY%\mi-llave" root@%IP%:/root/kiwi-next/ || goto :nosube
)

echo [3/3] Arrancando la compilacion en el servidor...
echo.
ssh -t %SSHOPT% root@%IP% "bash /root/kiwi-next/servidor/abrir-sesion.sh"
goto :fin

:yacorre
echo Ya hay una compilacion abierta en el servidor. Te muestro su pantalla.
echo.
ssh -t %SSHOPT% root@%IP% "bash /root/kiwi-next/servidor/ver.sh 2>/dev/null || echo Todavia no hay nada en el servidor. Usa 1-subir-y-compilar.bat"
goto :fin

:nosube
echo.
echo No pude subir el proyecto al servidor.
pause
exit /b 1

:fin
echo.
echo Se cerro la conexion. Si la compilacion ya iba sola, sigue en el servidor.
echo Para mirarla: doble clic en 2-ver-progreso.bat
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
