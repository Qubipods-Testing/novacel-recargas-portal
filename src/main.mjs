import { crearServidorPortal } from "./server.mjs";

const PORT = Number(process.env.PORT ?? 4101);
const server = crearServidorPortal();

server.listen(PORT, () => {
  console.log(`NovaCel Portal de Recargas en http://localhost:${PORT}`);
});
