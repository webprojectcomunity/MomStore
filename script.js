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
  let cleanNumber = String(rawHarga).replace(/[^0-9]/g, '');
  if (!cleanNumber) return String(rawHarga);
  return "Rp " + Number(cleanNumber).toLocaleString('id-ID');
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

// ================= SLIDER HERO (FADE-IN WHITE DARI GOOGLE DRIVE) =================
function initHeroSlider(products) {
  const trackEl = document.getElementById("heroProductCards");
  const dotsEl = document.getElementById("sliderDots");
  if (!trackEl || products.length === 0) return;

  const perSlide = window.innerWidth <= 480 ? 2 : 4;
  currentPerSlide = perSlide;
  currentSlideIndex = 0;

  sliderPages = [];
  for (let i = 0; i < products.length; i += perSlide) {
    sliderPages.push(products.slice(i, i + perSlide));
  }

  dotsEl.innerHTML = "";
  sliderPages.forEach((_, idx) => {
    const dot = document.createElement("span");
    dot.className = "slider-dot" + (idx === 0 ? " active" : "");
    dot.onclick = () => changeHeroSlide(idx);
    dotsEl.appendChild(dot);
  });

  renderSlideContent(0);

  if (sliderInterval) clearInterval(sliderInterval);
  sliderInterval = setInterval(() => {
    const nextIndex = (currentSlideIndex + 1) % sliderPages.length;
    changeHeroSlide(nextIndex);
  }, 4000);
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

  whiteOverlay.classList.add("fading");

  setTimeout(() => {
    currentSlideIndex = targetIndex;
    renderSlideContent(currentSlideIndex);
    whiteOverlay.classList.remove("fading");
  }, 420);
}

// ================= KATALOG & PENCARIAN =================
function renderProducts(list) {
  const gridEl = document.getElementById("productGrid");
  gridEl.innerHTML = "";

  if (list.length === 0) {
    gridEl.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: #6b7280; padding: 32px 0; font-size: 14px;">Menu yang dicari tidak ditemukan.</p>`;
    return;
  }

  list.forEach(item => {
    productsDataStore[item.id_produk] = item;

    const formattedPrice = formatRupiah(item.harga);
    const card = document.createElement("div");
    card.className = "product-card";
    card.onclick = () => pilihProduk(item.id_produk);

    card.innerHTML = `
      <img src="${item.gambar || 'https://via.placeholder.com/150'}" alt="${item.nama}" onerror="this.src='https://via.placeholder.com/150'">
      <div class="product-title">${item.nama}</div>
      <div class="product-price">${formattedPrice}</div>
      <div class="product-desc">${item.deskripsi || ''}</div>
      <button type="button" class="btn-select">Pesan Sekarang</button>
    `;
    gridEl.appendChild(card);
  });
}

function filterProduk() {
  const inputDesktop = document.getElementById("searchInput");
  const keyword = (inputDesktop ? inputDesktop.value : "").toLowerCase().trim();
  bukaKatalog();

  const filtered = allProductsList.filter(item =>
    item.nama.toLowerCase().includes(keyword) ||
    (item.deskripsi && item.deskripsi.toLowerCase().includes(keyword))
  );
  renderProducts(filtered);
}

function filterProdukMobile() {
  const inputMobile = document.getElementById("mobileSearchInput");
  const keyword = (inputMobile ? inputMobile.value : "").toLowerCase().trim();
  bukaKatalog();

  const filtered = allProductsList.filter(item =>
    item.nama.toLowerCase().includes(keyword) ||
    (item.deskripsi && item.deskripsi.toLowerCase().includes(keyword))
  );
  renderProducts(filtered);
}

function scrollToProducts() {
  document.getElementById("katalog-section").scrollIntoView({ behavior: "smooth" });
}

// Load Produk dari Apps Script / Spreadsheet (Fallback Google Drive)
async function loadProducts() {
  const loadingEl = document.getElementById("loading");

  try {
    const response = await fetch(`${SCRIPT_URL}?action=getProducts`);
    const result = await response.json();
    loadingEl.style.display = "none";

    if (result.success && result.data && result.data.length > 0) {
      allProductsList = result.data;
    } else {
      allProductsList = [
        { id_produk: "PRD-0001", nama: "Ayam geprek Cabe hijau", deskripsi: "Nikmati kelezatan otentik Ayam Penyet kami! Diracik dengan bumbu rempah pilihan.", harga: "Rp.20.000", gambar: "https://drive.google.com/thumbnail?id=18MssuYdM7HxTOQbx2x2IQ-UFr71dZ1zs&sz=w1000" },
        { id_produk: "PRD-0002", nama: "Mie goreng", deskripsi: "Nikmati kelezatan Mie Goreng Nusantara dengan perpaduan bumbu rempah otentik.", harga: "Rp.20.000", gambar: "https://drive.google.com/thumbnail?id=1coFeNL205zumr4P_jjwEUGGNllDAdfxY&sz=w1000" },
        { id_produk: "PRD-0003", nama: "Ayam Bakar", deskripsi: "Ayam Bakar: Bumbu Meresap, Sambalnya Bikin Mantap! Daging Empuk.", harga: "Rp.25.000", gambar: "https://drive.google.com/thumbnail?id=1ixmPLoJw7QJvZc3Qv-4IFvx8trH_MAIK&sz=w1000" },
        { id_produk: "PRD-0004", nama: "Kuetiau", deskripsi: "Rasakan sensasi kelezatan Kwetiau Goreng dengan bumbu rempah rahasia.", harga: "Rp.20.000", gambar: "https://drive.google.com/thumbnail?id=1oMy9xtaacYDMosp4eumSX6A6pxVvHTfL&sz=w1000" },
        { id_produk: "PRD-0005", nama: "Berger ayam Plus Telur", deskripsi: "Roti lembut berpadu dengan daging juicy dan saus lumer di mulut.", harga: "Rp.23.000", gambar: "https://drive.google.com/thumbnail?id=1FPv-co9s6VzaywNjf2fykEfvsDZ25Apg&sz=w1000" },
        { id_produk: "PRD-0006", nama: "Tela Tela", deskripsi: "Cemilan kriuk dan gurih! Tela-Tela Crispy luar garing dalam lembut.", harga: "Rp.10.000", gambar: "https://drive.google.com/thumbnail?id=16WMKweLk3NjjJTlPl2ypl62ROZk5kNS-&sz=w1000" },
        { id_produk: "PRD-0007", nama: "Mie Ayam", deskripsi: "Mie Ayam Spesial. Mienya kenyal, topping ayam melimpah.", harga: "Rp.20.000", gambar: "https://drive.google.com/thumbnail?id=1mUETurddyu7-Zq43wStjGq8655Dmcjwg&sz=w1000" },
        { id_produk: "PRD-0008", nama: "Nasi Goreng Kampung", deskripsi: "Gurihnya kaldu dipadu pedas cabai hijau/merah bikin semangat balik lagi.", harga: "Rp.22.000", gambar: "https://drive.google.com/thumbnail?id=17GOg5i2HMTrnpDAT7vrG3xjOEiXRxKWU&sz=w1000" },
        { id_produk: "PRD-0009", nama: "Mie Rebus", deskripsi: "Nasi Mie Rebus porsi mantap, kuah medok, rasa juara.", harga: "Rp.20.000", gambar: "https://drive.google.com/thumbnail?id=13G0_mz-cIUP-LfGXl7n42k4FisNx2nEb&sz=w1000" },
        { id_produk: "PRD-0010", nama: "Lontong Sayur", deskripsi: "Kuah santan kental, gurih, dan berasa bumbu rempah Asli.", harga: "Rp.15.000", gambar: "https://drive.google.com/thumbnail?id=1-WJMUHXigUWC6w8Zs9YjGUrjxfYnD3qM&sz=w1000" },
        { id_produk: "PRD-0011", nama: "Gado-gado", deskripsi: "Sayuran segar dipadu bumbu kacang gurih, kental, dan legit.", harga: "Rp.20.000", gambar: "https://drive.google.com/thumbnail?id=1wDuPWmUkG0gri6D3T9WXW5MQAf3bJQsS&sz=w1000" },
        { id_produk: "PRD-0012", nama: "Dimsum", deskripsi: "Dimsum ayam udang siap manjain lidahmu hari ini. Dibuat dari daging pilihan.", harga: "Rp.25.000", gambar: "https://drive.google.com/thumbnail?id=1ZKQzCwEU1uxWrUFV1krXbvtO9bEbfpyM&sz=w1000" }
      ];
    }

    renderProducts(allProductsList);
    initHeroSlider(allProductsList);

  } catch (error) {
    console.error(error);
    loadingEl.innerText = "Gagal memuat data produk.";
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
