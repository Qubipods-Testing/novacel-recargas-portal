import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizarTelefono,
  formatearMoneda,
  formatearTelefono,
  resumirEstadoLinea,
  construirResumenCompra,
  tieneSaldoBajo
} from "../src/formatters.mjs";
import { crearServidorPortal } from "../src/server.mjs";

test("formateadores normalizan teléfono, moneda y estado de línea", () => {
  assert.equal(normalizarTelefono("555-010-1001"), "5550101001");
  assert.equal(formatearTelefono("5550101001"), "555 010 1001");
  assert.equal(formatearMoneda(10), "$10.00");
  assert.equal(resumirEstadoLinea("activa").permiteRecarga, true);
  assert.equal(resumirEstadoLinea("suspendida").permiteRecarga, false);
});

test("construirResumenCompra proyecta saldo y datos resultantes", () => {
  const resumen = construirResumenCompra(
    { nombre: "Recarga $10", precio: 10, saldoAcreditado: 10, datosGb: 0.5, vigenciaDias: 30 },
    { saldo: 12.5, datosGb: 3.2 }
  );
  assert.equal(resumen.totalPagar, "$10.00");
  assert.equal(resumen.saldoNuevo, "$22.50");
  assert.equal(resumen.datosNuevos, "3.7 GB");
});

test("servidor del portal responde /health y la página principal", async () => {
  const server = crearServidorPortal({ apiUrl: "http://localhost:4100" });
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  try {
    const health = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(health.status, 200);
    const home = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.match(html, /NovaCel/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("tieneSaldoBajo identifica líneas con saldo menor a $2", () => {
  assert.equal(tieneSaldoBajo(1.75), true);
  assert.equal(tieneSaldoBajo(2.0), false);
});
