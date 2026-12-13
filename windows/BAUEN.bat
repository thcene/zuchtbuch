@echo off
chcp 65001 >nul
echo === Zuchtbuch.exe bauen ===
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js fehlt. Bitte von https://nodejs.org die LTS-Version installieren und diese Datei nochmal starten.
  pause
  exit /b 1
)

rem Liegt dieser Ordner im GitHub-Ordner (windows\), die aktuelle App von dort holen
if not exist app mkdir app
if exist "..\Canna-bank_Zuchtbuch.html" copy /y "..\Canna-bank_Zuchtbuch.html" app\ >nul
if exist "..\Canna-bank_Duengerplan.html" copy /y "..\Canna-bank_Duengerplan.html" app\ >nul

call npm install --loglevel=error --no-fund --no-audit
if errorlevel 1 goto fehler
call npm run build --loglevel=error
if errorlevel 1 goto fehler
rem Zwischenordner und Hilfsdateien wegraeumen, damit nur die eine exe bleibt (spart ca. 200 MB)
if exist dist\win-unpacked rmdir /s /q dist\win-unpacked
if exist dist\.icon-ico rmdir /s /q dist\.icon-ico
del /q dist\*.yml dist\*.yaml dist\*.blockmap dist\Zuchtbuch-Setup.exe 2>nul
echo.
echo Fertig! Im Ordner dist liegt nur noch:
echo   Zuchtbuch.exe  = portabel, ohne Installation
pause
exit /b 0
:fehler
echo.
echo Das hat nicht geklappt. Bitte die Fehlermeldung oben an Claude schicken.
pause
exit /b 1
