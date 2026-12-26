@echo off
chcp 65001 >nul
title Créer les voix des personnages
cd /d "%~dp0"
echo Création des voix de Pistache, Caramel et Lila avec Google.
echo Seules les phrases qui manquent sont enregistrées.
echo.
where python >nul 2>nul
if %errorlevel%==0 (
  python creer_voix.py %*
  goto :fin
)
where py >nul 2>nul
if %errorlevel%==0 (
  py creer_voix.py %*
  goto :fin
)
echo Python est introuvable. Installez-le depuis https://www.python.org puis relancez.
:fin
pause
