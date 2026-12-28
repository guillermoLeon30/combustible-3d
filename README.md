# Sistema de combustible en 3D

Visor web del modelo `../MODELO_3D/MODELO_COMBUSTIBLE.blend`, hecho con three.js y Vite.

- `pnpm install`: instala lo necesario (solo la primera vez).
- `pnpm dev`: abre el visor en tu computadora mientras lo editas.
- `pnpm build`: genera la carpeta `dist`, que es la web estática.
- `pnpm preview`: muestra `dist` tal como quedaría en un servidor.
- `pnpm modelo`: vuelve a exportar el `.blend` a `src/modelo.glb`. Guarda antes en Blender.

Cada cambio que se sube a `main` se publica solo en GitHub Pages.

`dist` se puede copiar a cualquier servidor web. No funciona abriendo `index.html` con doble clic, porque el navegador bloquea los módulos en `file://`.

Los textos de las fichas y los largos de cable están en `src/datos.js`. No se actualizan solos si cambias el modelo.
