
const API_URL = "https://dummyjson.com/products?limit=100";
const FALLBACK_URL = "data/contoh-produk.json"; // dipakai jika fetch ke API gagal

const gridEl = document.getElementById("grid");
const stateArea = document.getElementById("stateArea");
const countTag = document.getElementById("countTag");
const searchInput = document.getElementById("searchInput");

let allProducts = [];

function formatUSD(num) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(num);
}

function renderLoading() {
  gridEl.innerHTML = "";
  stateArea.innerHTML = `
    <div class="loading-row">
      <span class="spinner"></span>
      <span>mengambil data dari API…</span>
    </div>
  `;
  countTag.textContent = "memuat data…";
}

function renderError(message) {
  gridEl.innerHTML = "";
  stateArea.innerHTML = `
    <div class="error-box">
      <span class="label">Gagal memuat data</span>
      <p>${message}</p>
      <button class="retry-btn" id="retryBtn">Coba lagi</button>
    </div>
  `;
  countTag.textContent = "0 produk";
  document.getElementById("retryBtn").addEventListener("click", loadProducts);
}

function renderEmpty() {
  stateArea.innerHTML = `<div class="empty-box">Tidak ada produk yang cocok dengan pencarianmu.</div>`;
}

function renderFallbackNote() {
  stateArea.innerHTML = `<div class="fallback-note">⚠ API tidak dapat dihubungi — menampilkan data contoh lokal (data/contoh-produk.json).</div>`;
}

function productCard(p) {
  const hasDiscount = p.discountPercentage && p.discountPercentage > 0;
  const lowStock = p.stock !== undefined && p.stock <= 10;
  return `
    <div class="card">
      <div class="thumb">
        <img src="${p.thumbnail}" alt="${p.title}" loading="lazy"
             onerror="this.style.display='none'">
        <div class="price-tag">${formatUSD(p.price)}</div>
        ${hasDiscount ? `<div class="discount-badge">-${Math.round(p.discountPercentage)}%</div>` : ""}
      </div>
      <div class="card-body">
        <span class="category-stamp">${p.category}</span>
        <h3>${p.title}</h3>
        <p class="brand">${p.brand ? p.brand : "—"}</p>
        <div class="meta-row">
          <span class="rating">★ ${p.rating ?? "—"}</span>
          <span class="stock ${lowStock ? "low" : ""}">${p.stock !== undefined ? p.stock + " stok" : ""}</span>
        </div>
      </div>
    </div>
  `;
}

function renderProducts(list) {
  if (list.length === 0) {
    gridEl.innerHTML = "";
    renderEmpty();
    return;
  }
  gridEl.innerHTML = list.map(productCard).join("");
}

function applySearch() {
  const q = searchInput.value.trim().toLowerCase();
  const filtered = !q
    ? allProducts
    : allProducts.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q)) ||
          p.category.toLowerCase().includes(q)
      );
  countTag.innerHTML = `<strong>${filtered.length}</strong> / ${allProducts.length} produk`;
  renderProducts(filtered);
}

// Coba ambil data contoh lokal sebagai cadangan bila fetch ke API gagal
async function loadFallbackData() {
  try {
    const res = await fetch(FALLBACK_URL);
    if (!res.ok) throw new Error("File data contoh tidak ditemukan.");
    const data = await res.json();
    return Array.isArray(data.products) ? data.products : data;
  } catch (e) {
    return null;
  }
}

async function loadProducts() {
  renderLoading();
  searchInput.disabled = true;

  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(`Server merespons dengan status ${response.status} (${response.statusText}).`);
    }

    const data = await response.json();

    if (!data.products || !Array.isArray(data.products)) {
      throw new Error("Format data dari API tidak sesuai yang diharapkan.");
    }

    allProducts = data.products;
    stateArea.innerHTML = "";
    searchInput.disabled = false;
    searchInput.value = "";
    applySearch();
  } catch (err) {
    // Coba fallback ke data contoh lokal sebelum menampilkan error penuh
    const fallback = await loadFallbackData();

    if (fallback && fallback.length > 0) {
      allProducts = fallback;
      searchInput.disabled = false;
      searchInput.value = "";
      renderFallbackNote();
      applySearch();
      return;
    }

    const message =
      err instanceof TypeError
        ? "Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi."
        : err.message;
    renderError(message);
  }
}

searchInput.addEventListener("input", applySearch);

loadProducts();