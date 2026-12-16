# APRENDOINGLES
Aplicación web ligera (HTML + CSS + JS puro + Cloudflare Pages Functions) para aprender inglés desde nivel 0 usando voz en el navegador y Gemini.

## Probar en local (Chrome o Edge)
1. Abre PowerShell en `C:\APRENDOINGLES`.
2. Ejecuta `python -m http.server 8080`.
3. Abre `http://localhost:8080`.

## Configurar Gemini en Cloudflare Pages
1. Sube la carpeta a GitHub y conéctala en Cloudflare Pages (Framework preset: `None`, Build output directory: `.`).
2. En **Settings -> Environment variables**, añade `GEMINI_API_KEY` como variable secreta y redespliega.
