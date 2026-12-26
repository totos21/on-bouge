@echo off
chcp 65001 >nul
title La grande aventure
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  python serveur.py
  goto :fin
)
where py >nul 2>nul
if %errorlevel%==0 (
  py serveur.py
  goto :fin
)
echo Python est introuvable. Installez-le depuis https://www.python.org puis relancez.
:fin
pause
