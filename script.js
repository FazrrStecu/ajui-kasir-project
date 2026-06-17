// ==========================================
// DATA MOCKUP DATABASE BARANG (SIMULASI BARCODE)
// ==========================================
// Silakan ganti/tambah kode barcode di bawah ini sesuka hati untuk dicoba!
const DATABASE_BARANG = {
    "899123456789": { nama: "Indomie Goreng Spesial", harga: 3500 },
    "8999999195811": { nama: "Aqua Botol 600ml", harga: 5000 },
    "123456": { nama: "Kopi Susu Premium Cup", harga: 18000 },
    "777": { nama: "Rokok Sampoerna Mild 16", harga: 35000 },
    "01234567": { nama: "Coca Cola Zero Sugar", harga: 8500 }
};

// ==========================================
// SOUND EFFECT (BEEP KASIR ASLI)
// ==========================================
// Menggunakan Audio Context Browser (Tanpa perlu file audio eksternal)
function playBeepSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(1200, audioCtx.currentTime); // Frekuensi beep kasir garing (1200Hz)
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime); // Volume

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.start();
        // Durasi beep pendek kasir (0.08 detik)
        oscillator.stop(audioCtx.currentTime + 0.08); 
    } catch (e) {
        console.error("Gagal memutar suara beep (Butuh interaksi user pertama kali):", e);
    }
}

// ==========================================
// STATE UTAMA APLIKASI
// ==========================================
let keranjang = [];
let html5QrcodeScanner = null;
let isScanning = false;

// ==========================================
// DOM ELEMENTS
// ==========================================
const btnToggleScan = document.getElementById('btn-toggle-scan');
const scannerPlaceholder = document.getElementById('scanner-placeholder');
const laserLine = document.getElementById('laser');
const cartList = document.getElementById('cart-list');
const cartEmpty = document.getElementById('cart-empty');
const summarySubtotal = document.getElementById('summary-subtotal');
const summaryTax = document.getElementById('summary-tax');
const summaryTotal = document.getElementById('summary-total');
const btnClear = document.getElementById('btn-clear');
const btnCheckout = document.getElementById('btn-checkout');

// Info deteksi terakhir
const scanResultEmpty = document.getElementById('scan-result-empty');
const scanResultContent = document.getElementById('scan-result-content');
const resBarcode = document.getElementById('res-barcode');
const resNama = document.getElementById('res-nama');
const resHarga = document.getElementById('res-harga');

// ==========================================
// SISTEM SCANNER KAMERA
// ==========================================
function startScanning() {
    scannerPlaceholder.classList.add('opacity-0');
    laserLine.classList.add('animate-[bounce_2s_infinite]');
    laserLine.classList.remove('opacity-0');

    html5QrcodeScanner = new Html5Qrcode("reader");
    
    // Konfigurasi meminta Kamera Belakang (facingMode: environment)
    const config = { 
        fps: 15, 
        qrbox: { width: 250, height: 150 }, // Kotak target pemindaian barcode panjang
        aspectRatio: 1.777778
    };

    html5QrcodeScanner.start(
        { facingMode: "environment" }, // Memaksa kamera belakang asli HP
        config,
        onScanSuccess
    ).catch(err => {
        console.error("Gagal membuka kamera belakang:", err);
        alert("Gagal membuka kamera belakang. Pastikan Anda memberikan izin akses kamera.");
        stopScanning();
    });

    btnToggleScan.innerHTML = `<i class="fa-solid fa-stop mr-1.5"></i> Matikan Kamera`;
    btnToggleScan.classList.replace('bg-indigo-600', 'bg-rose-600');
    btnToggleScan.classList.replace('hover:bg-indigo-500', 'hover:bg-rose-500');
    isScanning = true;
}

function stopScanning() {
    if (html5QrcodeScanner) {
        html5QrcodeScanner.stop().then(() => {
            html5QrcodeScanner = null;
            resetScannerUI();
        }).catch(err => console.error("Gagal menghentikan scanner:", err));
    } else {
        resetScannerUI();
    }
}

function resetScannerUI() {
    scannerPlaceholder.classList.remove('opacity-0');
    laserLine.classList.remove('animate-[bounce_2s_infinite]');
    laserLine.classList.add('opacity-0');
    btnToggleScan.innerHTML = `<i class="fa-solid fa-camera mr-1.5"></i> Mulai Scan`;
    btnToggleScan.classList.replace('bg-rose-600', 'bg-indigo-600');
    btnToggleScan.classList.replace('hover:bg-rose-500', 'hover:bg-indigo-500');
    isScanning = false;
    document.getElementById('reader').innerHTML = ""; // Bersihkan element canvas internal
}

// Jalankan fungsi ini saat barcode berhasil dibaca
function onScanSuccess(decodedText, decodedResult) {
    // Bunyi Beep Kasir Seketika!
    playBeepSound();

    // Berikan efek flash hijau smooth pada box kamera saat berhasil scan
    const readerElement = document.getElementById('reader');
    readerElement.style.boxShadow = "inset 0 0 40px rgba(16, 185, 129, 0.5)";
    setTimeout(() => readerElement.style.boxShadow = "none", 400);

    // Cari barang di database mockup kita
    const barcodeData = decodedText.trim();
    let barang = DATABASE_BARANG[barcodeData];

    // Jika barang tidak ada di db, kita buat simulasi barang random otomatis agar demo tetap jalan memukau!
    if (!barang) {
        barang = {
            nama: `Barang Misteri Kode #${barcodeData.slice(-4)}`,
            harga: Math.floor(Math.random() * 9 + 1) * 5000 // Rp 5.000 s/d Rp 45.000
        };
    }

    // Tampilkan data hasil scan terakhir di Card Bawah Kamera
    scanResultEmpty.classList.add('hidden');
    scanResultContent.classList.remove('hidden');
    resBarcode.innerText = barcodeData;
    resNama.innerText = barang.nama;
    resHarga.innerText = formatRupiah(barang.harga);

    // Masukkan ke dalam daftar list belanja kasir
    addToCart(barcodeData, barang.nama, barang.harga);
    showToast(`Ditambahkan: ${barang.nama}`);

    // Beri delay jeda 1.5 detik sebelum kamera bisa membaca barcode yang sama agar tidak double input instan
    html5QrcodeScanner.pause();
    setTimeout(() => {
        if(isScanning && html5QrcodeScanner) html5QrcodeScanner.resume();
    }, 1500);
}

// ==========================================
// CORE LOGIC KERANJANG KASIR
// ==========================================
function addToCart(barcode, nama, harga) {
    const itemExisting = keranjang.find(item => item.barcode === barcode);

    if (itemExisting) {
        itemExisting.qty += 1;
    } else {
        keranjang.push({ barcode, nama, harga, qty: 1 });
    }

    renderCart();
}

function updateQty(barcode, change) {
    const item = keranjang.find(item => item.barcode === barcode);
    if (!item) return;

    item.qty += change;
    if (item.qty <= 0) {
        keranjang = keranjang.filter(i => i.barcode !== barcode);
    }
    renderCart();
}

function renderCart() {
    if (keranjang.length === 0) {
        cartEmpty.classList.remove('hidden');
        // Kosongkan list inner HTML kecuali template kosongnya
        const children = Array.from(cartList.children);
        children.forEach(child => {
            if (child.id !== 'cart-empty') child.remove();
        });
    } else {
        cartEmpty.classList.add('hidden');
        
        // Bersihkan item lama
        const children = Array.from(cartList.children);
        children.forEach(child => {
            if (child.id !== 'cart-empty') child.remove();
        });

        // Loop dan buat element baris belanja premium
        keranjang.forEach(item => {
            const itemRow = document.createElement('div');
            itemRow.className = "flex justify-between items-center bg-slate-800/40 border border-slate-700/30 p-4 rounded-2xl hover:bg-slate-800/60 transition-all duration-200 animate-[fadeIn_0.2s_ease-out]";
            itemRow.innerHTML = `
                <div class="flex-1 min-w-0 pr-4">
                    <h4 class="text-sm font-semibold text-white truncate">${item.nama}</h4>
                    <p class="text-xs text-slate-400 font-mono mt-0.5">${item.barcode} • ${formatRupiah(item.harga)}</p>
                </div>
                <div class="flex items-center gap-4">
                    <div class="flex items-center bg-slate-950 rounded-xl p-1 border border-slate-800">
                        <button onclick="updateQty('${item.barcode}', -1)" class="w-7 h-7 flex items-center justify-center text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all">-</button>
                        <span class="w-8 text-center text-xs font-bold text-indigo-400">${item.qty}</span>
                        <button onclick="updateQty('${item.barcode}', 1)" class="w-7 h-7 flex items-center justify-center text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all">+</button>
                    </div>
                    <span class="text-sm font-bold text-slate-200 min-w-[80px] text-right">${formatRupiah(item.harga * item.qty)}</span>
                </div>
            `;
            cartList.appendChild(itemRow);
        });
    }

    calculateTotal();
}

function calculateTotal() {
    const subtotal = keranjang.reduce((sum, item) => sum + (item.harga * item.qty), 0);
    const pajak = Math.round(subtotal * 0.11); // PPN 11%
    const total = subtotal + pajak;

    summarySubtotal.innerText = formatRupiah(subtotal);
    summaryTax.innerText = formatRupiah(pajak);
    summaryTotal.innerText = formatRupiah(total);
}

// ==========================================
// UTILITIES / FITUR TAMBAHAN UI
// ==========================================
function formatRupiah(angka) {
    return 'Rp ' + angka.toLocaleString('id-ID');
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    document.getElementById('toast-msg').innerText = msg;
    toast.className = toast.className.replace('translate-y-24 opacity-0', 'translate-y-0 opacity-100');
    setTimeout(() => {
        toast.className = toast.className.replace('translate-y-0 opacity-100', 'translate-y-24 opacity-0');
    }, 2500);
}

// Live Jam Digital Realtime
setInterval(() => {
    const now = new Date();
    document.getElementById('clock').innerText = now.toTimeString().split(' ')[0];
}, 1000);

// ==========================================
// EVENT LISTENERS
// ==========================================
btnToggleScan.addEventListener('click', () => {
    if (isScanning) {
        stopScanning();
    } else {
        startScanning();
    }
});

btnClear.addEventListener('click', () => {
    if(keranjang.length === 0) return;
    if(confirm("Apakah Anda yakin ingin mengosongkan keranjang belanja?")) {
        keranjang = [];
        renderCart();
        scanResultEmpty.classList.remove('hidden');
        scanResultContent.classList.add('hidden');
        showToast("Keranjang berhasil dikosongkan");
    }
});

btnCheckout.addEventListener('click', () => {
    if(keranjang.length === 0) {
        alert("Keranjang masih kosong, silahkan scan barang terlebih dahulu!");
        return;
    }
    alert(`Transaksi Berhasil!\nTotal Akhir: ${summaryTotal.innerText}\n\nTerima kasih telah menggunakan SmartCashier Pro.`);
    keranjang = [];
    renderCart();
    scanResultEmpty.classList.remove('hidden');
    scanResultContent.classList.add('hidden');
});
