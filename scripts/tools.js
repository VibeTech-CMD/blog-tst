import { STORAGE_KEYS } from "./data.js";

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => (t.hidden = true), 3500);
}

// Tema sincronizado com o portal
const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
document.documentElement.setAttribute("data-theme", savedTheme);
document.getElementById("theme-toggle").addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem(STORAGE_KEYS.theme, next);
});

// =========================================================================
// FERRAMENTA 1: CALCULADORA DE ZONA LIVRE DE QUEDA (ZLQ — NR-35)
// =========================================================================
function updateZlq() {
  const lanyard = Math.max(0, Number(document.getElementById("zlq-lanyard").value) || 0);
  const absorber = Math.max(0, Number(document.getElementById("zlq-absorber").value) || 0);
  const worker = Math.max(0, Number(document.getElementById("zlq-worker").value) || 0);
  const margin = Math.max(0, Number(document.getElementById("zlq-margin").value) || 0);
  const available = Math.max(0, Number(document.getElementById("zlq-available").value) || 0);
  const factor = Number(document.getElementById("zlq-anchor").value);

  const zlq = Number((lanyard + absorber + worker + margin).toFixed(2));
  const isSafeHeight = available >= zlq;
  const isCriticalFactor = factor === 2;

  let statusClass = "res-ok";
  let statusTitle = "✓ Zona Livre de Queda Compatível";
  let advice = "A altura livre disponível atende ao conjunto informado. Confirme sempre a resistência do ponto de ancoragem e o plano de resgate (NR-35).";

  if (!isSafeHeight) {
    statusClass = "res-danger";
    statusTitle = "⚠ ALERTA: Altura Insuficiente (Risco de Impacto no Piso!)";
    advice = `Faltam ${(zlq - available).toFixed(2)} m de vão livre. Substitua o talabarte comum por trava-quedas retrátil certificado ou eleve o ponto de ancoragem.`;
  } else if (isCriticalFactor) {
    statusClass = "res-warn";
    statusTitle = "⚠ ATENÇÃO: Fator de Queda 2 (Crítico)";
    advice = "Embora o vão livre comporte a ZLQ, ancorar na altura dos pés multiplica a força de impacto. Reprojete a ancoragem acima da cabeça sempre que possível.";
  }

  document.getElementById("zlq-result").innerHTML = `
    <div class="res-banner ${statusClass}">
      <strong>${statusTitle}</strong>
      <div class="res-metrics">
        <span>ZLQ Mínima Exigida: <strong>${zlq.toFixed(2)} m</strong></span>
        <span>Vão Disponível: <strong>${available.toFixed(2)} m</strong></span>
        <span>Fator de Queda: <strong>${factor === 0 ? "< 1 (Ideal)" : factor}</strong></span>
      </div>
      <p>${advice}</p>
    </div>
  `;
}

document.getElementById("zlq-form").addEventListener("input", updateZlq);
updateZlq();

// =========================================================================
// FERRAMENTA 2: MATRIZ DE RISCO 5x5 (PGR / NR-01)
// =========================================================================
function updateRiskMatrix() {
  const prob = Number(document.getElementById("risk-prob").value) || 1;
  const sev = Number(document.getElementById("risk-sev").value) || 1;
  const score = prob * sev;

  let level = "Trivial";
  let cls = "res-ok";
  let action = "Risco controlado. Manter os controles atuais e orientações rotineiras.";

  if (score >= 17) {
    level = "Intolerável (Crítico)";
    cls = "res-danger";
    action = "PARALISAR / NÃO INICIAR a atividade. Exige eliminação ou controle de engenharia imediato antes de liberar o trabalho (Direito de Recusa / NR-01).";
  } else if (score >= 10) {
    level = "Substancial (Alto)";
    cls = "res-danger";
    action = "Ação urgente: implantar barreiras físicas (EPC), Permissão de Trabalho (PT), bloqueio LOTO e supervisão dedicada antes da execução.";
  } else if (score >= 5) {
    level = "Moderado";
    cls = "res-warn";
    action = "Aplicar medidas administrativas, APR detalhada, treinamento específico e EPIs certificados com CA válido.";
  } else if (score >= 3) {
    level = "Tolerável";
    cls = "res-ok";
    action = "Monitorar periodicamente no PGR e reforçar boas práticas no diálogo de segurança.";
  }

  document.getElementById("risk-result").innerHTML = `
    <div class="res-banner ${cls}">
      <strong>Nível de Risco: ${level} (Índice ${score} / 25)</strong>
      <div class="res-metrics">
        <span>Probabilidade: <strong>${prob}</strong></span>
        <span>Severidade: <strong>${sev}</strong></span>
      </div>
      <p>${action}</p>
    </div>
  `;
}

document.getElementById("risk-form").addEventListener("change", updateRiskMatrix);
updateRiskMatrix();

// =========================================================================
// MODAL DE SOLICITAÇÃO DE FERRAMENTAS PRO
// =========================================================================
const proModal = document.getElementById("pro-access-modal");
document.querySelectorAll("[data-request-tool]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById("pro-tool-name").textContent = btn.dataset.requestTool;
    proModal.hidden = false;
  });
});

document.getElementById("close-pro-modal").addEventListener("click", () => (proModal.hidden = true));
document.getElementById("pro-access-form").addEventListener("submit", (e) => {
  e.preventDefault();
  e.target.reset();
  proModal.hidden = true;
  showToast("✓ Cadastro registrado! Avisaremos por e-mail assim que esta ferramenta for liberada.");
});
