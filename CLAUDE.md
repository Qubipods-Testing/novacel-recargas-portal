# NovaCel Portal de Recargas · Reglas del repositorio

- Runtime: Node.js 20+ con módulos ESM (`"type": "module"`), sin dependencias externas de npm.
- Verificación obligatoria antes de abrir PR: `npm run check && npm test`.
- Funciones puras de formato y cálculo viven en `src/formatters.mjs`; interfaz web en `src/public/`.
- Mantener la estética oscura limpia y mensajes de error claros en español para el cliente final.
