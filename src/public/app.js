const API_URL = window.NOVACEL_CONFIG?.apiUrl ?? "http://localhost:4100";

let lineaActual = null;
let paqueteSeleccionado = null;
let paquetes = [];

const apiStatus = document.getElementById("apiStatus");
const lookupForm = document.getElementById("lookupForm");
const msisdnInput = document.getElementById("msisdnInput");
const lineCard = document.getElementById("lineCard");
const lookupError = document.getElementById("lookupError");
const packagesGrid = document.getElementById("packagesGrid");
const summaryBody = document.getElementById("summaryBody");
const confirmBtn = document.getElementById("confirmBtn");
const txFeedback = document.getElementById("txFeedback");
const historyList = document.getElementById("historyList");
const refreshHistoryBtn = document.getElementById("refreshHistoryBtn");

function fmtMoney(v) {
  return `$${Number(v ?? 0).toFixed(2)}`;
}

async function verificarBackend() {
  try {
    const res = await fetch(`${API_URL}/health`);
    if (!res.ok) throw new Error();
    apiStatus.textContent = "Backend conectado · API 4100";
    apiStatus.className = "api-pill online";
  } catch {
    apiStatus.textContent = "Backend sin conexión";
    apiStatus.className = "api-pill offline";
  }
}

async function cargarPaquetes() {
  try {
    const res = await fetch(`${API_URL}/api/paquetes`);
    const data = await res.json();
    paquetes = data.paquetes ?? [];
    renderPaquetes();
  } catch {
    packagesGrid.innerHTML = `<div class="alert alert-danger">No se pudo cargar el catálogo de paquetes.</div>`;
  }
}

function renderPaquetes() {
  packagesGrid.innerHTML = paquetes
    .map((pkg) => {
      const selected = paqueteSeleccionado?.id === pkg.id ? "selected" : "";
      const etiquetaTipo = pkg.tipo === "paquete" ? "Paquete 5G" : "Saldo libre";
      return `
        <button type="button" class="pkg-card ${selected}" data-pkg-id="${pkg.id}">
          <span class="badge ok">${etiquetaTipo}</span>
          <strong>${pkg.nombre}</strong>
          <div class="pkg-price">${fmtMoney(pkg.precio)}</div>
          <div class="pkg-desc">${pkg.descripcion}</div>
        </button>
      `;
    })
    .join("");

  for (const btn of packagesGrid.querySelectorAll("[data-pkg-id]")) {
    btn.addEventListener("click", () => {
      paqueteSeleccionado = paquetes.find((p) => p.id === btn.dataset.pkgId) ?? null;
      renderPaquetes();
      renderResumen();
    });
  }
}

function renderLinea() {
  if (!lineaActual) {
    lineCard.classList.add("hidden");
    return;
  }
  const badgeClass =
    lineaActual.estado === "activa" ? "ok" : lineaActual.estado === "suspendida" ? "warn" : "danger";
  lineCard.classList.remove("hidden");
  lineCard.innerHTML = `
    <div>
      <strong>${lineaActual.titular}</strong>
      <div style="font-size:13px; color:#94a3b8; margin-top:2px;">
        ${lineaActual.msisdn} · ${lineaActual.plan}
        <span class="badge ${badgeClass}" style="margin-left:6px;">${lineaActual.estado.toUpperCase()}</span>
      </div>
    </div>
    <div class="line-meta">
      <div><span>Saldo</span><strong>${fmtMoney(lineaActual.saldo)} ${Number(lineaActual.saldo) < 2 ? `<span class=\"badge warn\" style=\"margin-left:4px;\">Saldo bajo</span>` : ""}</strong></div>
      <div><span>Datos</span><strong>${Number(lineaActual.datosGb).toFixed(1)} GB</strong></div>
    </div>
  `;
}

function renderResumen() {
  txFeedback.className = "hidden";
  if (!lineaActual || !paqueteSeleccionado) {
    summaryBody.className = "summary-empty";
    summaryBody.textContent = "Consulta una línea y selecciona un paquete para continuar.";
    confirmBtn.disabled = true;
    return;
  }

  const bloqueada = lineaActual.estado !== "activa";
  summaryBody.className = "";
  summaryBody.innerHTML = `
    <div class="summary-row"><span>Línea</span><strong>${lineaActual.msisdn}</strong></div>
    <div class="summary-row"><span>Producto</span><strong>${paqueteSeleccionado.nombre}</strong></div>
    <div class="summary-row"><span>Vigencia</span><strong>${paqueteSeleccionado.vigenciaDias} días</strong></div>
    <div class="summary-row"><span>Total a cobrar</span><strong>${fmtMoney(paqueteSeleccionado.precio)}</strong></div>
    ${
      bloqueada
        ? `<div class="alert alert-danger">Esta línea está ${lineaActual.estado}. Solicita reactivación en CRM.</div>`
        : ""
    }
  `;
  confirmBtn.disabled = bloqueada;
}

async function consultarLinea(msisdn) {
  lookupError.classList.add("hidden");
  try {
    const res = await fetch(`${API_URL}/api/lineas/${encodeURIComponent(msisdn)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message ?? "Error consultando la línea");
    lineaActual = data.linea;
    renderLinea();
    renderResumen();
  } catch (err) {
    lineaActual = null;
    renderLinea();
    renderResumen();
    lookupError.textContent = err.message;
    lookupError.classList.remove("hidden");
  }
}

async function cargarHistorial() {
  try {
    const res = await fetch(`${API_URL}/api/recargas`);
    const data = await res.json();
    const items = (data.recargas ?? []).slice(0, 6);
    historyList.innerHTML = items
      .map(
        (tx) => `
          <li class="history-item">
            <div>
              <strong>${tx.concepto}</strong>
              <small>${tx.msisdn} · ${tx.id} · ${tx.canal}</small>
            </div>
            <strong>${fmtMoney(tx.monto)}</strong>
          </li>
        `
      )
      .join("");
  } catch {
    historyList.innerHTML = `<li class="summary-empty">Sin datos disponibles.</li>`;
  }
}

lookupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  consultarLinea(msisdnInput.value.trim());
});

for (const chip of document.querySelectorAll(".chip")) {
  chip.addEventListener("click", () => {
    msisdnInput.value = chip.dataset.msisdn;
    consultarLinea(chip.dataset.msisdn);
  });
}

confirmBtn.addEventListener("click", async () => {
  if (!lineaActual || !paqueteSeleccionado) return;
  confirmBtn.disabled = true;
  try {
    const res = await fetch(`${API_URL}/api/recargas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        msisdn: lineaActual.msisdn,
        paqueteId: paqueteSeleccionado.id,
        canal: "portal_web"
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message ?? "No se pudo completar la recarga");

    lineaActual = { ...lineaActual, ...data.linea };
    renderLinea();
    renderResumen();
    txFeedback.className = "alert alert-ok";
    txFeedback.innerHTML = `<strong>Recarga aplicada (${data.transaccion.id})</strong><br/>Nuevo saldo: ${fmtMoney(
      data.linea.saldo
    )} · Datos: ${Number(data.linea.datosGb).toFixed(1)} GB`;
    await cargarHistorial();
  } catch (err) {
    txFeedback.className = "alert alert-danger";
    txFeedback.textContent = err.message;
    confirmBtn.disabled = false;
  }
});

refreshHistoryBtn.addEventListener("click", cargarHistorial);

verificarBackend();
cargarPaquetes();
cargarHistorial();
