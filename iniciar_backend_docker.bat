@echo off
title SuperMarket Express - Backend + PostgreSQL (Docker)
cd /d "%~dp0"
echo Levantando PostgreSQL + Backend Spring Boot en http://localhost:8081 ...
echo (Asegurate de tener Docker Desktop abierto)
docker compose up --build
pause
