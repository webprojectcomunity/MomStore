const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzMaKB9zAWbxHQnOwUJdhACpgaJyF38_hzN8UUhM0jUrvtyQThvBmYF05ZlqH8lbmd1/exec";
const ADMIN_WA = "6282174407973";

let productsDataStore = {};
let allProductsList = [];
let currentSelectedProduct = null;

// Variabel Slider Hero (Fade-In White)
let sliderPages = [];
let currentSlideIndex = 0;
let sliderInterval = null;
let currentPerSlide = window.innerWidth <= 480 ? 2 : 4;

// Variasi gradien warna label kemasan tray (seperti pada desain referensi)
const trayThemes = [
  "linear-gradient(180deg, #4e2c17 0%, #6b3e23 100%)",
  "linear-gradient(180deg, #c96818 0%, #e0822d 100%)",
  "linear-gradient(180deg, #d9a718 0%, #e8b923 100%)",
  "linear-gradient(180deg, #8c2122 0%, #ad3233 100%)"
];

// Helper memformat harga Rupiah
function formatRupiah(rawHarga) {
  if (!rawHarga) return "Rp 0";
  let cleanNumber = String(rawHarga).replace(/[^0-9]/g, "");
  if (!cleanNumber) return String(rawHarga);
  return "Rp " + Number(cleanNumber).toLocaleString("id-ID");
}

// Helper membuka WhatsApp (kompatibel di browser bawaan ponsel & desktop)
function bukaLinkWhatsApp(pesan) {
  const encodedPesan = encodeURIComponent(pesan);
  const urlWaMe = `https://wa.me/${ADMIN_WA}?text=${encodedPesan}`;
  const urlWaScheme = `whatsapp://send?phone=${ADMIN_WA}&text=${encodedPesan}`;

  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

  if (isMobile) {
    window.location.href = urlWaScheme;

    setTimeout(() => {
      if (!document.hidden) {
        window.location.href = urlWaMe;
      }
    }, 1200);
  } else {
    window.open(urlWaMe, "_blank", "noopener,noreferrer");
  }
}

// Tombol "Hubungi" di header langsung mengarah ke WhatsApp admin
function hubungiAdminWA(pesanCustom = "Halo Admin MOM FROZZEN, saya ingin bertanya/memesan menu.") {
  bukaLinkWhatsApp(pesanCustom);
}

// ================= POPUP PREVIEW GAMBAR & NARASI PRODUK =================
function bukaPreviewGambar(idProduk) {
  const item = productsDataStore[idProduk];
  const modalEl = document.getElementById("imagePreviewModal");
  const imgEl = document.getElementById("previewModalImg");
  const titleEl = document.getElementById("previewModalTitle");
  const priceEl = document.getElementById("previewModalPrice");
  const metaEl = document.getElementById("previewModalMeta");
  const descEl = document.getElementById("previewModalDesc");
  const orderBtnEl = document.getElementById("previewModalOrderBtn");

  if (!item || !modalEl || !imgEl) return;

  const imgSrc = item.gambar || "https://via.placeholder.com/600";
  imgEl.src = imgSrc;
  imgEl.alt = item.nama || "Pratinjau Produk";
  imgEl.onerror = function () {
    this.src = "https://via.placeholder.com/600";
  };

  if (titleEl) {
    titleEl.textContent = item.nama || "Produk";
  }
  if (priceEl) {
    priceEl.textContent = formatRupiah(item.harga);
  }
  if (metaEl) {
    metaEl.textContent = item.id_produk ? `Kode Produk: ${item.id_produk}` : "";
  }
  if (descEl) {
    descEl.textContent = item.deskripsi || "Tidak ada deskripsi tambahan untuk produk ini.";
  }
  if (orderBtnEl) {
    orderBtnEl.onclick = () => {
      tutupPreviewGambar();
      pilihProduk(item.id_produk);
    };
  }

  modalEl.classList.add("active");
  modalEl.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function tutupPreviewGambar(event) {
  if (event && event.target && event.target.id !== "imagePreviewModal") {
    return;
  }
  const modalEl = document.getElementById("imagePreviewModal");
  const imgEl = document.getElementById("previewModalImg");

  if (modalEl) {
    modalEl.classList.remove("active");
    modalEl.setAttribute("aria-hidden", "true");
  }
  if (imgEl) {
    imgEl.src = "";
  }
  document.body.style.overflow = "";
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    const modalEl = document.getElementById("imagePreviewModal");
    if (modalEl && modalEl.classList.contains("active")) {
      tutupPreviewGambar();
    }
  }
});

// ================= SLIDER HERO (FADE-IN WHITE DARI GOOGLE DRIVE) =================
function initHeroSlider(products) {
  const trackEl = document.getElementById("heroProductCards");
  const dotsEl = document.getElementById("sliderDots");
  if (!trackEl) return;

  if (sliderInterval) {
    clearInterval(sliderInterval);
    sliderInterval = null;
  }

  if (!Array.isArray(products) || products.length === 0) {
    sliderPages = [];
    currentSlideIndex = 0;
    trackEl.innerHTML = "";
    if (dotsEl) dotsEl.innerHTML = "";
    return;
  }

  const perSlide = window.innerWidth <= 480 ? 2 : 4;
  currentPerSlide = perSlide;
  currentSlideIndex = 0;

  sliderPages = [];
  for (let i = 0; i < products.length; i += perSlide) {
    sliderPages.push(products.slice(i, i + perSlide));
  }

  if (dotsEl) {
    dotsEl.innerHTML = "";
    sliderPages.forEach((_, idx) => {
      const dot = document.createElement("span");
      dot.className = "slider-dot" + (idx === 0 ? " active" : "");
      dot.onclick = () => changeHeroSlide(idx);
      dotsEl.appendChild(dot);
    });
  }

  renderSlideContent(0);

  if (sliderPages.length > 1) {
    sliderInterval = setInterval(() => {
      const nextIndex = (currentSlideIndex + 1) % sliderPages.length;
      changeHeroSlide(nextIndex);
    }, 4000);
  }
}

window.addEventListener("resize", () => {
  const newPerSlide = window.innerWidth <= 480 ? 2 : 4;
  if (newPerSlide !== currentPerSlide && allProductsList.length > 0) {
    initHeroSlider(allProductsList);
  }
});

function renderSlideContent(index) {
  const trackEl = document.getElementById("heroProductCards");
  const items = sliderPages[index] || [];

  trackEl.innerHTML = items.map((item, idx) => {
    const bgStyle = trayThemes[idx % trayThemes.length];
    return `
      <div class="hero-tray-card" onclick="pilihProduk('${item.id_produk}')" title="Pesan ${item.nama}">
        <div class="hero-tray-inner">
          <div class="hero-tray-label" style="background: ${bgStyle};">
            <div>
              <span class="hero-tray-brand-pill">MOM <span>FROZZEN</span></span>
              <h3 class="hero-tray-title">${item.nama}</h3>
            </div>
            <div class="hero-tray-footer">
              <span class="hero-tray-halal">H</span>
              <button
                type="button"
                class="hero-tray-buy-btn"
                onclick="event.stopPropagation(); pilihProduk('${item.id_produk}')"
              >+ Beli</button>
            </div>
          </div>
          <div class="hero-tray-photo-wrap">
            <img class="hero-tray-photo" src="${item.gambar}" alt="${item.nama}" onerror="this.src='https://via.placeholder.com/200x150?text=Menu'">
          </div>
        </div>
      </div>
    `;
  }).join("");

  document.querySelectorAll(".slider-dot").forEach((dot, idx) => {
    dot.classList.toggle("active", idx === index);
  });
}

function changeHeroSlide(targetIndex) {
  if (targetIndex === currentSlideIndex || sliderPages.length <= 1) return;
  const whiteOverlay = document.getElementById("whiteFadeOverlay");

  if (!whiteOverlay) {
    currentSlideIndex = targetIndex;
    renderSlideContent(currentSlideIndex);
    return;
  }

  whiteOverlay.classList.add("fading");

  setTimeout(() => {
    currentSlideIndex = targetIndex;
    renderSlideContent(currentSlideIndex);
    whiteOverlay.classList.remove("fading");
  }, 420);
}

// ================= KATALOG & PENCARIAN =================
function renderProducts(list, isEmptyCatalog = false) {
  const gridEl = document.getElementById("productGrid");
  if (!gridEl) return;
  gridEl.innerHTML = "";

  if (!Array.isArray(list) || list.length === 0) {
    const pesan = isEmptyCatalog ? "Produk kosong" : "Menu yang dicari tidak ditemukan.";
    gridEl.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: #6b7280; padding: 32px 0; font-size: 14px; font-weight: 600;">${pesan}</p>`;
    return;
  }

  list.forEach(item => {
    productsDataStore[item.id_produk] = item;

    const formattedPrice = formatRupiah(item.harga);
    const card = document.createElement("div");
    card.className = "product-card";
    card.onclick = () => pilihProduk(item.id_produk);

    card.innerHTML = `
      <img src="${item.gambar || 'https://via.placeholder.com/150'}" alt="${item.nama}" title="Klik untuk melihat gambar penuh & detail" onclick="event.stopPropagation(); bukaPreviewGambar('${item.id_produk}')" onerror="this.src='https://via.placeholder.com/150'">
      <div class="product-title">${item.nama}</div>
      <div class="product-price">${formattedPrice}</div>
      <div class="product-desc">${item.deskripsi || ""}</div>
      <button type="button" class="btn-select">Pesan Sekarang</button>
    `;
    gridEl.appendChild(card);
  });
}

function filterProduk() {
  const inputDesktop = document.getElementById("searchInput");
  const keyword = (inputDesktop ? inputDesktop.value : "").toLowerCase().trim();
  bukaKatalog();

  if (allProductsList.length === 0) {
    renderProducts([], true);
    return;
  }

  const filtered = allProductsList.filter(item =>
    item.nama.toLowerCase().includes(keyword) ||
    (item.deskripsi && item.deskripsi.toLowerCase().includes(keyword))
  );
  renderProducts(filtered, false);
}

function filterProdukMobile() {
  const inputMobile = document.getElementById("mobileSearchInput");
  const keyword = (inputMobile ? inputMobile.value : "").toLowerCase().trim();
  bukaKatalog();

  if (allProductsList.length === 0) {
    renderProducts([], true);
    return;
  }

  const filtered = allProductsList.filter(item =>
    item.nama.toLowerCase().includes(keyword) ||
    (item.deskripsi && item.deskripsi.toLowerCase().includes(keyword))
  );
  renderProducts(filtered, false);
}

function scrollToProducts() {
  document.getElementById("katalog-section").scrollIntoView({ behavior: "smooth" });
}

// Load Produk dari Apps Script / Spreadsheet
async function loadProducts() {
  const loadingEl = document.getElementById("loading");
  productsDataStore = {};

  try {
    const response = await fetch(`${SCRIPT_URL}?action=getProducts`);
    const result = await response.json();
    if (loadingEl) loadingEl.style.display = "none";

    if (result && result.success && Array.isArray(result.data) && result.data.length > 0) {
      allProductsList = result.data;
      renderProducts(allProductsList, false);
      initHeroSlider(allProductsList);
    } else {
      allProductsList = [];
      renderProducts([], true);
      initHeroSlider([]);
    }
  } catch (error) {
    console.error(error);
    if (loadingEl) loadingEl.style.display = "none";
    allProductsList = [];
    renderProducts([], true);
    initHeroSlider([]);
  }
}

// ================= PEMINDAHAN HALAMAN & FORM PEMESANAN =================
function pilihProduk(idProduk) {
  const item = productsDataStore[idProduk];
  if (!item) return;

  currentSelectedProduct = item;

  const formattedPrice = formatRupiah(item.harga);
  const boxEl = document.getElementById("selectedProductBox");
  boxEl.innerHTML = `
    <img src="${item.gambar || 'https://via.placeholder.com/150'}" alt="${item.nama}" onerror="this.src='https://via.placeholder.com/150'">
    <div class="selected-product-info">
      <h3>${item.nama}</h3>
      <div class="price">${formattedPrice}</div>
      <div class="id-tag">Kode Produk: <strong>${item.id_produk}</strong></div>
    </div>
  `;

  document.getElementById("page-katalog").classList.remove("active");
  document.getElementById("page-pemesanan").classList.add("active");

  document.getElementById("katalog-section").scrollIntoView({ behavior: "smooth" });
}

function bukaKatalog() {
  document.getElementById("page-pemesanan").classList.remove("active");
  document.getElementById("page-katalog").classList.add("active");
}

// KIRIM PESANAN KE WHATSAPP
function kirimKeWA() {
  const nama = document.getElementById("nama").value.trim();
  const jumlah = document.getElementById("jumlah").value;
  const alamat = document.getElementById("alamat").value.trim();
  const catatan = document.getElementById("catatan").value.trim() || "-";

  if (!currentSelectedProduct) {
    alert("Produk tidak ditemukan! Silakan pilih kembali dari katalog.");
    bukaKatalog();
    return;
  }
  if (!nama || !alamat) {
    alert("Silakan lengkapi nama dan alamat pengiriman Anda!");
    return;
  }

  const formattedPrice = formatRupiah(currentSelectedProduct.harga);

  const pesan =
    `Halo Admin, saya ingin memesan produk berikut:\n\n` +
    `*ID Produk:* ${currentSelectedProduct.id_produk}\n` +
    `*Produk:* ${currentSelectedProduct.nama}\n` +
    `*Harga Satuan:* ${formattedPrice}\n` +
    `*Jumlah:* ${jumlah}\n\n` +
    `*Data Pemesan:*\n` +
    `- *Nama:* ${nama}\n` +
    `- *Alamat:* ${alamat}\n` +
    `- *Catatan:* ${catatan}\n\n` +
    `Mohon diinfokan total pembayaran dan nomor rekeningnya. Terima kasih!`;

  bukaLinkWhatsApp(pesan);
}

// Toggle Menu Mobile
document.getElementById("mobileMenuBtn").addEventListener("click", () => {
  document.getElementById("mobileMenu").classList.toggle("hidden");
});

window.onload = loadProducts;
