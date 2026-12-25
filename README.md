# Jueguito Navideño 🎄

Jueguitos pa' la familia, pa' jugar desde un solo celular en navidad.
Edición oriental (Cumaná · Maturín · Margarita) con yapa argentina.

Sitio estático sin dependencias ni build: HTML, CSS y JavaScript a secas.

## Juego 01 — Adivina tu Edad

1. Una persona se pone el celular en la frente, con la pantalla mirando pa'l grupo.
2. Alguien del grupo toca **¡EMPEZAR!** y aparece una edad secreta al azar (del 1 al 100).
3. La persona hace preguntas y el grupo contesta solo **SÍ o NO** durante **3 minutos**.
4. Si la achunta, alguien toca **¡LO ADIVINÓ!** → ¡Oh waoooooo! Te ganaste un arenque 🐟
   Si se cansan, tocan **SE RINDIÓ** → Te pasaste de pato, no te toca hallaca 🦆
   Si se acaba el tiempo → se te quemó la hallaca ⏰

El menú principal deja lugar para los próximos jueguitos (por ahora, dos ranuras
"Próximamente").

## Correr localmente

```bash
python3 -m http.server 8080 --directory public
# abrir http://localhost:8080
```

No hace falta npm ni compilar nada.

Para probar el final del tiempo sin esperar 3 minutos:
`http://localhost:8080/?dur=8` (acepta de 5 a 180 segundos).

## PWA (instalar en el celular)

Es una **PWA instalable**: se agrega al inicio del celular y funciona sin internet.

- `manifest.webmanifest`: nombre, `display: standalone`, colores e iconos.
- `icons/`: iconos PNG 192, 512, maskable 512 y `apple-touch-icon` 180
  (se regeneran con `python3 tools/make_icons.py`).
- `sw.js`: service worker con caché offline-first de todo el juego.
- En el menú aparece el botón **📲 Agregar al inicio**:
  - En Android/Chrome usa el diálogo nativo de instalación (`beforeinstallprompt`).
  - En iPhone/iPad (Safari) y demás navegadores abre una guía con los pasos.
- **Ojo**: si cambiás algo en `public/`, subí `VERSION` en `public/sw.js`
  (`v1` → `v2`) antes de desplegar, pa' que los celulares que ya lo instalaron
  bajen la versión nueva. El service worker sirve los archivos desde caché
  (cache-first); por eso el bump de versión es obligatorio.

## Estructura

```
public/                  ← esto es lo que se publica
  index.html             vistas: menú, preparación, partida y resultado
  styles.css             estilos, animaciones y responsive (vertical y acostado)
  app.js                 lógica de la ronda, sonidos, confeti, cielo y eventos
  sprites.js             arte pixelado en ASCII (paleta + sprites)
  manifest.webmanifest   manifiesto PWA
  sw.js                  service worker (caché offline)
  favicon.svg
  icons/                 iconos PWA e iOS (PNG generados)
  fonts/                 Press Start 2P y Pixelify Sans (OFL, auto-hospedadas)
tools/
  preview.html           catálogo de sprites pa' revisar el pixel art (no se publica)
  make_icons.py          genera los iconos PNG sin dependencias (no se publica)
```

## Detalles

- **Sin recursos externos**: fuentes auto-hospedadas, sin CDN ni rastreo. Carga rápida
  incluso con mala señal.
- **Sonidos**: sintetizados con WebAudio (sin archivos de audio). El botón 🔊/🔇
  guarda la preferencia en `localStorage`.
- **Pantalla despierta**: usa Screen Wake Lock durante la ronda cuando el navegador
  lo soporta.
- **Responsive**: pensado para celular en vertical; en horizontal (pantalla de frente
  al grupo) la partida se compacta para que entren número, reloj y botones.
- **Accesibilidad**: botones nativos, foco visible, `prefers-reduced-motion` desactiva
  las animaciones y el confeti.
- **Confeti**: canvas pixelado propio para la pantalla de victoria.
- **PWA**: manifest + iconos + service worker; instalable y jugable sin conexión.

## Deploy

Publicado como aplicación **Static** gratuita en [Seenode](https://seenode.com):
**https://jueguito-navidad.seenode.app**

- Repositorio: `Miguelecf/jueguito-navidad` (rama `main`)
- Directorio de publicación: `public`
- Comando de build: `echo "Jueguito listo"`
- Región: Chicago (`us-central`), paquete Static ($0)
- App ID en Seenode: `975829`

Ojo: la app no tiene auto-deploy; después de pushear hay que disparar un deploy
(`create_deployment` con `application_id: 975829`) y revisar el estado con
`get_deployments` (el `wait_for_deployment` de la API puede devolver 401).
El contenido de `public/` es exactamente lo que queda publicado.

## Próximos jueguitos

Para sumar otro juego al menú: agregar su tarjeta en `#view-menu` (sacando una de
las ranuras "Próximamente") y su vista/flujo en `index.html`, `styles.css` y `app.js`.
