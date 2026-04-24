// ─── Elementos ───────────────────────────────────────────────
const uploadArea    = document.getElementById('uploadArea');
const fileInput     = document.getElementById('fileInput');
const statusBar     = document.getElementById('statusBar');
const statusText    = document.getElementById('statusText');
const couponSection = document.getElementById('couponSection');
const couponInner   = document.getElementById('couponInner');
const errorBox      = document.getElementById('errorBox');
const uploadCard    = document.getElementById('uploadCard');

// ─── Drag and drop ───────────────────────────────────────────
uploadArea.addEventListener('dragover', e => {
  e.preventDefault();
  uploadArea.style.borderColor = '#1a1916';
});

uploadArea.addEventListener('dragleave', () => {
  uploadArea.style.borderColor = '';
});

uploadArea.addEventListener('drop', e => {
  e.preventDefault();
  uploadArea.style.borderColor = '';
  const file = e.dataTransfer.files[0];
  if (file && file.type === 'application/pdf') {
    processFile(file);
  } else {
    showError('Selecione um arquivo PDF válido.');
  }
});

fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) processFile(fileInput.files[0]);
});

// ─── UI helpers ───────────────────────────────────────────────
function showStatus(msg) {
  statusBar.style.display = 'flex';
  statusText.textContent = msg;
  errorBox.style.display = 'none';
}

function showError(msg) {
  errorBox.style.display = 'block';
  errorBox.textContent = '⚠ ' + msg;
  statusBar.style.display = 'none';
}

function hideStatus() {
  statusBar.style.display = 'none';
}

function resetApp() {
  couponSection.style.display = 'none';
  uploadCard.style.display = 'block';
  fileInput.value = '';
  errorBox.style.display = 'none';
  statusBar.style.display = 'none';
}

// ─── Converter PDF para base64 ────────────────────────────────
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    reader.readAsDataURL(file);
  });
}

// ─── Processar PDF ────────────────────────────────────────────
async function processFile(file) {
  uploadCard.style.display = 'block';
  couponSection.style.display = 'none';
  showStatus('Lendo o PDF...');

  let base64;
  try {
    base64 = await fileToBase64(file);
  } catch (e) {
    showError('Não foi possível ler o arquivo. Tente novamente.');
    return;
  }

  showStatus('Extraindo dados com IA...');

  let parsed;
  try {
    // ✅ Chama o backend do Vercel — sem expor a chave da API
    const response = await fetch('/api/processar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64 })
    });

    const data = await response.json();

    if (!response.ok) {
      showError('Erro do servidor: ' + (data.error || response.status));
      return;
    }

    parsed = data;

  } catch (e) {
    showError('Sem conexão com o servidor:\n' + e.message);
    return;
  }

  showStatus('Gerando cupom...');
  renderCoupon(parsed);
  hideStatus();
  uploadCard.style.display = 'none';
  couponSection.style.display = 'block';
}

// ─── Helpers de valor ─────────────────────────────────────────
function parseBRL(str) {
  if (!str) return null;
  const n = parseFloat(String(str).replace(/[^\d,]/g, '').replace(',', '.'));
  return isNaN(n) ? null : n;
}

function fmtBRL(n) {
  return 'R$ ' + n.toFixed(2).replace('.', ',');
}

function calcSaldo(total, parcelas) {
  const t = parseBRL(total);
  if (!t || !parcelas || parcelas.length === 0) return null;
  const pago = parcelas.reduce((acc, p) => acc + (parseBRL(p.valor) || 0), 0);
  const rest = t - pago;
  return rest > 0.01 ? fmtBRL(rest) : null;
}

function nowStr() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
}

// ─── Renderizar cupom ─────────────────────────────────────────
function renderCoupon(d) {
  const saldo = calcSaldo(d.total, d.parcelas);

  const parcelasHtml = (d.parcelas && d.parcelas.length > 0)
    ? d.parcelas.map(p =>
        `<div class="c-row">
           <span class="key">${esc(p.forma || 'Pgto')} ${esc(p.data || '')}</span>
           <span>${esc(p.valor || '')}</span>
         </div>`
      ).join('')
    : `<div class="c-muted">Nenhum pagamento registrado</div>`;

  couponInner.innerHTML = `
    <div class="c-logo">${esc(d.empresa || 'CRC COURO').toUpperCase()}</div>
    <div class="c-tag">comprovante de serviço</div>

    <div class="c-center" style="margin-bottom:8px;">
      <span class="os-badge">OS Nº ${esc(d.os_numero || '---')}</span>
    </div>
    <div class="c-center c-muted" style="margin-bottom:4px;">Emitido: ${nowStr()}</div>

    <hr class="c-line">

    <div style="margin-bottom:8px;">
      <div class="c-section-title">Cliente</div>
      <div class="c-bold">${esc(d.cliente_nome || '---')}</div>
      ${d.cliente_telefone ? `<div class="c-muted">${esc(d.cliente_telefone)}</div>` : ''}
      ${d.cliente_email    ? `<div class="c-muted">${esc(d.cliente_email)}</div>`    : ''}
    </div>

    <hr class="c-line">

    <div style="margin-bottom:8px;">
      <div class="c-section-title">Objeto</div>
      <div>${esc(d.equipamento || '---')}</div>
      ${d.problema ? `<div class="c-muted" style="margin-top:2px;">Problema: ${esc(d.problema)}</div>` : ''}
    </div>

    <hr class="c-line">

    <div style="margin-bottom:8px;">
      <div class="c-section-title">Serviço</div>
      <div>${esc(d.servico || '---')}</div>
    </div>

    <hr class="c-line">

    <div class="c-row" style="margin-bottom:4px;">
      <span class="key">Entrada:</span>
      <span>${esc(d.data_entrada || '---')}</span>
    </div>

    <div class="prazo-box">
      <div class="c-row">
        <span class="c-bold">Retirada prevista:</span>
        <span class="c-bold">${esc(d.data_prevista || '---')}</span>
      </div>
    </div>

    <hr class="c-line">

    <div style="margin-bottom:4px;">
      <div class="c-section-title" style="margin-bottom:4px;">Pagamentos</div>
      ${parcelasHtml}
    </div>

    <hr class="c-solid">

    <div class="c-row c-big" style="margin-bottom:${saldo ? '4px' : '0'};">
      <span>TOTAL</span>
      <span>${esc(d.total || '---')}</span>
    </div>
    ${saldo ? `<div class="c-row saldo"><span>Saldo a pagar:</span><span>${saldo}</span></div>` : ''}

    <hr class="c-line">

    <div class="c-center c-muted" style="margin-top:4px;">Prazo de reclamação: 90 dias (CDC art. 26)</div>
    <div class="c-center c-muted" style="margin-top:2px;">Obrigado pela preferência!</div>
    <div class="c-center" style="margin-top:8px;font-size:9px;color:#999;">
      CRC COURO LTDA &bull; (11) 3044-5474
    </div>
  `;
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
