// =====================
// VARIÁVEIS GLOBAIS
// =====================
let carrinho = [];
let produtosGlobais = [];
let currentProductDetail = null;
let ratingChart = null;

// Elementos / modais Bootstrap
const cartModalEl = document.getElementById('cartModal');
const cartModal = new bootstrap.Modal(cartModalEl);
const productDetailModalEl = document.getElementById('productDetailModal');
const productDetailModal = new bootstrap.Modal(productDetailModalEl);

// DOM shortcuts
const DOM = {
  produtoCard: document.getElementById('produto-card'),
  cartItemsList: document.getElementById('cart-items-list'),
  cartTotal: document.getElementById('cart-total'),
  cartCount: document.getElementById('cart-count'),
  checkoutBtn: document.getElementById('checkout-btn'),
  qrCodeArea: document.getElementById('qr-code-area'),
  qrImage: document.getElementById('qrcode-image'),
  pixPayloadCode: document.getElementById('pix-payload-code'),

  // product detail
  detailImage: document.getElementById('detail-image'),
  detailTitle: document.getElementById('detail-title'),
  detailPrice: document.getElementById('detail-price'),
  detailDesc: document.getElementById('detail-description'),
  detailStock: document.getElementById('detail-stock'),
  detailRating: document.getElementById('detail-rating'),
  qtyMinus: document.getElementById('qty-minus'),
  qtyPlus: document.getElementById('qty-plus'),
  qtyInput: document.getElementById('detail-quantity'),
  detailAddBtn: document.getElementById('detail-add-to-cart-btn'),
  ratingCanvas: document.getElementById('ratingComparisonChart'),

  // contact form
  contactForm: document.getElementById('contactForm'),
};

// Mock pix template (placeholder {AMOUNT})
const MOCK_PIX_TEMPLATE = "00020126330014BR.GOV.BCB.PIX01113504000053039865{AMOUNT}5802BR5925SEU TUDOJA LTDA6008BRASILIA62070503***6304E6BF";

// =====================
// UTIL
// =====================
function formatCurrencyBR(value) {
  return Number(value).toFixed(2);
}

// =====================
// CARRINHO - UI
// =====================
function updateCartUI() {
  let total = 0;
  let totalItens = 0;

  DOM.cartItemsList.innerHTML = '';

  if (carrinho.length === 0) {
    DOM.cartItemsList.innerHTML = '<p class="text-center text-danger fw-semibold">O carrinho está vazio.</p>';
    DOM.checkoutBtn.style.display = 'none';
  } else {
    DOM.checkoutBtn.style.display = 'inline-block';

    carrinho.forEach(item => {
      const subtotal = item.price * item.quantity;
      total += subtotal;
      totalItens += item.quantity;

      const itemEl = document.createElement('div');
      itemEl.className = 'cart-item';
      itemEl.innerHTML = `
        <img src="${item.thumbnail}" alt="${item.title}" class="cart-thumb">
        <div class="flex-grow-1">
          <div class="fw-semibold">${item.title}</div>
          <div class="small text-muted">R$ ${formatCurrencyBR(item.price)} x ${item.quantity}</div>
        </div>
        <div class="text-end">
          <div class="mb-2"><strong>R$ ${formatCurrencyBR(subtotal)}</strong></div>
          <div class="d-flex gap-1 justify-content-end">
            <button class="btn btn-sm btn-outline-secondary btn-remove-one" data-id="${item.id}">-</button>
            <button class="btn btn-sm btn-outline-secondary btn-add-one" data-id="${item.id}">+</button>
            <button class="btn btn-sm btn-outline-danger btn-remove-full" data-id="${item.id}">Remover</button>
          </div>
        </div>
      `;
      DOM.cartItemsList.appendChild(itemEl);
    });
  }

  DOM.cartTotal.textContent = formatCurrencyBR(total);
  DOM.cartCount.textContent = totalItens;

  setupCartControls();
}

function addItemToCart(product, quantity = 1) {
  const existing = carrinho.find(i => i.id === product.id);
  if (existing) existing.quantity += quantity;
  else carrinho.push({ ...product, quantity });

  updateCartUI();
}

// configura listeners dos botões dinamicamente criados no carrinho
function setupCartControls() {
  document.querySelectorAll('.btn-add-one').forEach(btn => {
    btn.onclick = () => {
      const id = Number(btn.dataset.id);
      const item = carrinho.find(i => i.id === id);
      if (item) { item.quantity++; updateCartUI(); }
    };
  });

  document.querySelectorAll('.btn-remove-one').forEach(btn => {
    btn.onclick = () => {
      const id = Number(btn.dataset.id);
      const idx = carrinho.findIndex(i => i.id === id);
      if (idx > -1) {
        if (carrinho[idx].quantity > 1) carrinho[idx].quantity--;
        else carrinho.splice(idx, 1);
        updateCartUI();
      }
    };
  });

  document.querySelectorAll('.btn-remove-full').forEach(btn => {
    btn.onclick = () => {
      const id = Number(btn.dataset.id);
      carrinho = carrinho.filter(i => i.id !== id);
      updateCartUI();
    };
  });
}

// =====================
// PRODUTOS: fetch & render
// =====================
async function fetchAndRenderProducts() {
  DOM.produtoCard.innerHTML = `<div class="col-12 text-center py-4">Carregando produtos...</div>`;
  try {
    const res = await fetch('https://dummyjson.com/products');
    const data = await res.json();
    produtosGlobais = data.products || [];

    if (!produtosGlobais.length) {
      DOM.produtoCard.innerHTML = `<div class="col-12 text-center text-danger">Nenhum produto encontrado.</div>`;
      return;
    }

    // render cards (max 30)
    const slice = produtosGlobais.slice(0, 30);
    DOM.produtoCard.innerHTML = slice.map(p => `
      <article class="col-12 col-sm-6 col-md-4 col-lg-3 d-flex">
        <div class="card card-item-individual w-100">
          <img src="${p.thumbnail}" class="card-img-top" alt="${p.title}">
          <div class="card-body d-flex flex-column">
            <h3 class="card-title h6">${p.title}</h3>
            <p class="card-text">${p.description}</p>
            <div class="mt-auto">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <div class="price">R$ ${formatCurrencyBR(p.price)}</div>
                <div class="rating-stars">${renderStars(p.rating)}</div>
              </div>
              <div class="d-grid">
                <button class="btn btn-success btn-comprar" data-id="${p.id}">Comprar</button>
              </div>
            </div>
          </div>
        </div>
      </article>
    `).join('');

    // attach product button handlers
    document.querySelectorAll('.btn-comprar').forEach(btn => {
      btn.onclick = () => {
        const id = Number(btn.dataset.id);
        const produto = produtosGlobais.find(x => x.id === id);
        if (produto) openProductDetailModal(produto);
      };
    });

  } catch (err) {
    console.error(err);
    DOM.produtoCard.innerHTML = `<div class="col-12 text-center text-danger">Erro ao carregar produtos.</div>`;
  }
}

// render stars (HTML)
function renderStars(rating) {
  const rounded = Math.round(rating * 2) / 2;
  let html = '';
  for (let i = 1; i <= 5; i++) {
    if (rounded >= i) html += '<i class="bi bi-star-fill text-warning"></i>';
    else if (rounded >= i - 0.5) html += '<i class="bi bi-star-half text-warning"></i>';
    else html += '<i class="bi bi-star text-muted"></i>';
  }
  return `${html} <span class="small ms-1 text-muted">(${rating.toFixed(1)})</span>`;
}

// =====================
// PRODUCT DETAIL modal
// =====================
function openProductDetailModal(produto) {
  currentProductDetail = produto;
  DOM.detailImage.src = produto.thumbnail;
  DOM.detailTitle.textContent = produto.title;
  DOM.detailPrice.textContent = `R$ ${formatCurrencyBR(produto.price)}`;
  DOM.detailDesc.textContent = produto.description;
  DOM.detailStock.textContent = `Em estoque: ${produto.stock} unidades`;
  DOM.detailRating.innerHTML = renderStars(produto.rating);
  DOM.qtyInput.value = 1;

  gerarGraficoComparativo(produto);

  productDetailModal.show();
}

// quantidade +/- handlers
DOM.qtyPlus.onclick = () => {
  const max = currentProductDetail?.stock ?? 99;
  let val = Number(DOM.qtyInput.value);
  if (val < max) DOM.qtyInput.value = val + 1;
};
DOM.qtyMinus.onclick = () => {
  let val = Number(DOM.qtyInput.value);
  if (val > 1) DOM.qtyInput.value = val - 1;
};

DOM.detailAddBtn.onclick = () => {
  if (!currentProductDetail) return;
  const qty = Math.max(1, Number(DOM.qtyInput.value));
  const productToAdd = {
    id: currentProductDetail.id,
    title: currentProductDetail.title,
    price: currentProductDetail.price,
    thumbnail: currentProductDetail.thumbnail
  };
  addItemToCart(productToAdd, qty);
  productDetailModal.hide();
};

// =====================
// GRÁFICO (Chart.js)
// =====================
function gerarGraficoComparativo(produto) {
  if (!DOM.ratingCanvas) return;
  if (ratingChart) ratingChart.destroy();

  const labels = produtosGlobais.map(p => p.title);
  const data = produtosGlobais.map(p => p.rating);
  const background = produtosGlobais.map(p => p.id === produto.id ? 'rgba(39,174,96,0.85)' : 'rgba(200,200,200,0.45)');

  ratingChart = new Chart(DOM.ratingCanvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Avaliação',
        data,
        backgroundColor: background,
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, max: 5 } }
    }
  });
}

// =====================
// CHECKOUT / QR CODE
// =====================
function gerarPixPayload(totalBR) {
  // totalBR é string "12.34"
  return MOCK_PIX_TEMPLATE.replace('{AMOUNT}', totalBR.replace('.', ''));
}

document.getElementById('open-cart-btn').onclick = () => cartModal.show();

DOM.checkoutBtn.onclick = () => {
  if (carrinho.length === 0) return alert('Seu carrinho está vazio.');

  DOM.qrImage.innerHTML = '';
  DOM.qrPayloadText = '';

  const total = DOM.cartTotal.textContent; // "123.45"
  const pixPayload = gerarPixPayload(total);
  DOM.pixPayloadCode.textContent = pixPayload;

  new QRCode(DOM.qrImage, {
    text: pixPayload,
    width: 180,
    height: 180,
    correctLevel: QRCode.CorrectLevel.H
  });

  DOM.qrCodeArea.style.display = 'block';
  alert(`QR Code de pagamento gerado para R$ ${total} (simulação).`);

  // simula conclusão do pagamento e limpeza do carrinho
  DOM.checkoutBtn.disabled = true;
  setTimeout(() => {
    alert('Pagamento simulado concluído! Carrinho esvaziado.');
    carrinho = [];
    updateCartUI();
    DOM.qrCodeArea.style.display = 'none';
    DOM.checkoutBtn.disabled = false;
    cartModal.hide();
  }, 4500);
};

// =====================
// MAPA (Leaflet)
// =====================
function initializeMap() {
  try {
    const initialLat = -23.55052;
    const initialLng = -46.633308;
    const zoomLevel = 13;

    const map = L.map('mapid').setView([initialLat, initialLng], zoomLevel);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    L.marker([initialLat, initialLng]).addTo(map)
      .bindPopup('<strong>TudoJá</strong><br>Ponto central (simulação)').openPopup();

    setTimeout(() => { map.invalidateSize(); }, 300);
  } catch (e) {
    console.warn('Erro inicializando mapa', e);
  }
}

// =====================
// CONTATO (formulário)
// =====================
DOM.contactForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  // validação básica do bootstrap
  if (!DOM.contactForm.checkValidity()) {
    DOM.contactForm.classList.add('was-validated');
    return;
  }

  DOM.contactForm.reset();
  DOM.contactForm.classList.remove('was-validated');
  bootstrap.Modal.getInstance(document.getElementById('contactModal')).hide();
  alert('Informações enviadas com sucesso! Entraremos em contato em breve.');
});

// =====================
// INICIALIZAÇÃO
// =====================
document.addEventListener('DOMContentLoaded', () => {
  updateCartUI();
  fetchAndRenderProducts();
  initializeMap();

  // init accessibility helpers
  document.querySelectorAll('button').forEach(btn => {
    if (!btn.getAttribute('type')) btn.setAttribute('type','button');
  });
});
