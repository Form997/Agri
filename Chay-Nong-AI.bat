@echo off
chcp 65001 >nul
title Nong AI - May chu du lieu cuc bo (http://localhost:8765)
echo Dang khoi dong Nong AI va ket noi thu muc du-lieu...
echo Hay giu cua so nay mo khi su dung ung dung.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8765 -OpenBrowser
