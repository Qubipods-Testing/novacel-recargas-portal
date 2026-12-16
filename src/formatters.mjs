export function normalizarTelefono(valor) {
  return String(valor ?? "").replace(/\D/g, "").slice(0, 12);
}

export function formatearMoneda(monto) {
  const num = Number(monto ?? 0);
  return `$${num.toFixed(2)}`;
}

export function formatearTelefono(msisdn) {
  const limpio = normalizarTelefono(msisdn);
  if (limpio.length === 10) {
    return `${limpio.slice(0, 3)} ${limpio.slice(3, 6)} ${limpio.slice(6)}`;
  }
  return limpio;
}

export function resumirEstadoLinea(estado) {
  switch (estado) {
    case "activa":
      return { etiqueta: "Línea activa", clase: "ok", permiteRecarga: true };
    case "suspendida":
      return { etiqueta: "Suspendida", clase: "warn", permiteRecarga: false };
    case "bloqueada":
      return { etiqueta: "Bloqueada", clase: "danger", permiteRecarga: false };
    default:
      return { etiqueta: estado ?? "Desconocido", clase: "muted", permiteRecarga: false };
  }
}

export function construirResumenCompra(paquete, linea) {
  if (!paquete) return null;
  return {
    titulo: paquete.nombre,
    totalPagar: formatearMoneda(paquete.precio),
    saldoNuevo: linea ? formatearMoneda(linea.saldo + paquete.saldoAcreditado) : null,
    datosNuevos: linea ? `${(linea.datosGb + paquete.datosGb).toFixed(1)} GB` : null,
    vigencia: `${paquete.vigenciaDias} días`
  };
}

export function tieneSaldoBajo(saldo, umbral = 2) {
  return Number(saldo ?? 0) < umbral;
}
