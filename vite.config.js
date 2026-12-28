import {defineConfig} from 'vite';

// base relativa: la carpeta dist funciona en cualquier ruta del servidor
export default defineConfig({base: './', build: {chunkSizeWarningLimit: 900}});
