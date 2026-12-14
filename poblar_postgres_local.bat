@echo off
chcp 65001 >nul
setlocal
title Poblar PostgreSQL Local - SuperMarket Express

set "PSQL="
for %%V in (19 18 17 16 15) do (
    if not defined PSQL if exist "C:\Program Files\PostgreSQL\%%V\bin\psql.exe" (
        set "PSQL=C:\Program Files\PostgreSQL\%%V\bin\psql.exe"
    )
)
set "SQL_FILE=%~dp0schema_and_data_postgres.sql"
set "ENV_FILE=%~dp0backend\.env"
set "DB_NAME=supermarket_db"

if not defined PSQL (
    echo [ERROR] No se encontro psql.exe en C:\Program Files\PostgreSQL\15..19\bin.
    pause
    exit /b 1
)
echo Usando psql: "%PSQL%"

echo ============================================================
echo   Poblado de PostgreSQL 16 Local - SuperMarket Express
echo ============================================================
echo.
set /p "PGPASSWORD=Ingresa la contrasena de tu usuario 'postgres' local: "
set "PGCLIENTENCODING=UTF8"

echo.
echo [1/3] Creando base de datos '%DB_NAME%' (si no existe)...
"%PSQL%" -U postgres -h localhost -p 5432 -d postgres -tc "SELECT 1 FROM pg_database WHERE datname = '%DB_NAME%'" | findstr /C:"1" >nul
if errorlevel 1 (
    "%PSQL%" -U postgres -h localhost -p 5432 -d postgres -c "CREATE DATABASE %DB_NAME%;"
    if errorlevel 1 (
        echo [ERROR] No se pudo conectar o crear la base de datos. Revisa la contrasena.
        pause
        exit /b 1
    )
) else (
    echo Base de datos '%DB_NAME%' ya existe, se usara esa misma.
)

echo.
echo [2/3] Ejecutando schema_and_data_postgres.sql...
"%PSQL%" -U postgres -h localhost -p 5432 -d %DB_NAME% -v ON_ERROR_STOP=1 -f "%SQL_FILE%"
if errorlevel 1 (
    echo [ERROR] Hubo un problema al ejecutar el script SQL.
    pause
    exit /b 1
)

echo.
echo [3/3] Generando backend\.env para que Spring Boot se conecte automaticamente...
(
    echo PORT=8081
    echo DB_URL=jdbc:postgresql://localhost:5432/%DB_NAME%
    echo DB_USER=postgres
    echo DB_PASS=%PGPASSWORD%
    echo MAIL_ENABLED=false
) > "%ENV_FILE%"

echo.
echo ============================================================
echo   LISTO! Tablas creadas y pobladas en '%DB_NAME%':
echo ============================================================
"%PSQL%" -U postgres -h localhost -p 5432 -d %DB_NAME% -c "\dt"
echo.
echo Archivo de configuracion creado en: %ENV_FILE%
echo Ahora puedes correr el backend desde IntelliJ IDEA (SupermarketApiApplication).
echo.
pause
