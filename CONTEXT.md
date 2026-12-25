# CONTEXT — jueguito-navidad

## Estado actual (2026-12-24)

- Juego estático **Jueguito Navideño** con su primer juego: **Adivina tu Edad**.
- **PWA instalable**: manifest, iconos PNG (192/512/maskable/Apple), service worker
  `sw.js` con caché offline-first (`jueguito-v1`) y botón «📲 Agregar al inicio» en
  el menú (diálogo nativo en Android/Chrome, guía paso a paso en iOS/otros).
- Publicado y funcionando en **https://jueguito-navidad.seenode.app**
  (Seenode Static, gratis, región Chicago `us-central`, app ID `975829`).
- Repo: https://github.com/Miguelecf/jueguito-navidad (público, rama `main`).
- Probado en local y en producción con Playwright CLI: menú → preparación →
  cuenta regresiva 3-2-1 → partida de 3:00 → victoria / rendición / tiempo agotado,
  confeti, silenciar sonido, responsive 320–1280 px y horizontal 844×390.
- Probado PWA en local: service worker activo y controlando la página, los 13
  archivos en caché, recarga y ronda completa **sin internet** funcionando.
- Sin dependencias, sin build: HTML + CSS + JS planos en `public/`.

## Cómo está armado

- `public/index.html`: 4 vistas (`#view-menu`, `#view-prep`, `#view-game`,
  `#view-result`) que se muestran/ocultan con `hidden`.
- `public/app.js`: máquina de estados de la ronda (fases `idle | countdown |
  playing | result`), edades aleatorias 1–100 sin repetir la anterior, frases en
  pools (`WIN_FLAVORS`, `LOSE_FLAVORS`, `TIMEOUT_FLAVORS`, sin repetir la última),
  sonidos sintetizados con WebAudio, confeti en canvas, cielo estrellado, Wake Lock.
- `public/sprites.js`: paleta + sprites ASCII (pelícano, hallaca, arenque, pato,
  mate, reloj, turrón, empanada, estrella, regalo, chivo, palmera).
- `public/manifest.webmanifest`, `public/sw.js`, `public/icons/`: PWA
  (los iconos se generan con `python3 tools/make_icons.py`).
- `public/styles.css`: estilos, fuentes auto-hospedadas en `public/fonts/`,
  animaciones, diálogo de instalación y media query para celular acostado
  (`max-height: 520px`).
- `tools/preview.html`: catálogo de sprites para revisar el arte (no se publica).

## Decisiones

- **Frases núcleo fijas** por resultado: victoria = «¡Oh waoooooo! / ¡Te ganaste un
  arenque!»; rendición = «¡Te pasaste de pato! / No te toca hallaca»; tiempo agotado =
  «¡Se acabó el tiempo! / No te toca hallaca». Las frases familiares extra rotan
  por resultado (naguará, chamo, mi pana, turrón de coco, La Restinga, Guarapiche,
  empanada de cazón, etc.).
- **Voz**: voseo argentino en las instrucciones + léxico oriental venezolano en las
  frases; identidad visual: noche tropical, banderitas Venezuela + Argentina,
  hallaca/turrón/mate, pixel art.
- **Parámetro `?dur=5..180`**: acorta la ronda para probar el final del tiempo; no se
  menciona en la UI.
- **Los emojis de reacción** cambian según el resultado: 🎉🤣🐟 (gana), 😂🦆😭
  (pierde), ⏰😱🔥 (se acaba el tiempo).
- **PWA offline-first**: `sw.js` cachea todo en `jueguito-v1` y sirve cache-first;
  **al cambiar `public/` hay que subir `VERSION` en `sw.js`** y redeployar.

## Deploy (Seenode)

- `application_type: static`, `publish_directory: public`,
  `build_command: echo "Jueguito listo"`, rama `main`, paquete gratuito Static.
- **No hay auto-deploy**: tras cada push hay que llamar
  `create_deployment({ application_id: 975829 })` y consultar el estado con
  `get_deployments` (`wait_for_deployment` devolvió 401 aunque el deploy quedó
  SUCCESSFUL). Verificar después con `curl` a `https://jueguito-navidad.seenode.app/`.
- `tools/` no se publica (verificado: `/tools/preview.html` da 404).

## Trabajo en curso

- Nada pendiente. PWA recién desplegada; verificar en el celular de Miguel que el
  botón «Agregar al inicio» funcione en su navegador (en Android/Chrome sale el
  diálogo nativo; en iPhone abre la guía de Compartir → Agregar a inicio).

## Próximo paso

- Si Miguel reporta algo de la instalación en su celular, revisar ahí (manifest,
  service worker o pasos de iOS).
- Cuando Miguel sume otro jueguito, reemplazar una tarjeta «Próximamente» del menú
  por el nuevo flujo y agregar su vista en `index.html`, `styles.css` y `app.js`.
  Recuerda subir `VERSION` en `public/sw.js` y agregar assets nuevos a `ASSETS`.
- Si pide otra región para la app, borrar/crear en Frankfurt (`eu-central`).
