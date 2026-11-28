
document.addEventListener("DOMContentLoaded", function () {
    const searchInput = document.getElementById("inputModalSearch");
    const searchResults = document.getElementById("searchResults");
    if (!searchInput || !searchResults) return;

    const categories = [
        "mens-shirts", "mens-shoes", "mens-watches",
        "womens-dresses", "womens-shoes", "womens-watches",
        "womens-bags", "womens-jewellery", "tops", "sunglasses"
    ];

    let searchProducts = [];

    fetch("https://dummyjson.com/products?limit=194")
        .then(res => res.json())
        .then(data => {
            searchProducts = (data.products || []).filter(p => categories.includes(p.category));
        })
        .catch(err => console.log(err));

    searchInput.addEventListener("input", function () {
        const keyword = this.value.trim().toLowerCase();
        searchResults.innerHTML = "";

        if (!keyword) {
            searchResults.style.display = "none";
            return;
        }

        const matches = searchProducts.filter(p => p.title.toLowerCase().includes(keyword));
        if (matches.length === 0) {
            searchResults.innerHTML = "<a href='#'>No products found</a>";
        } else {
            matches.forEach(p => {
                const item = document.createElement("a");
                item.href = "shop-single.html?id=" + p.id;
                item.textContent = p.title + " - $" + p.price;
                searchResults.appendChild(item);
            });
        }
        searchResults.style.display = "block";
    });

    document.addEventListener("click", function (e) {
        if (!e.target.closest(".nav-search-wrapper")) {
            searchResults.style.display = "none";
        }
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            searchResults.style.display = "none";
        }
    });
});

// Shopping Cart (localStorage-backed, works across all pages)
(function () {
    const CART_KEY = "zay_cart";

    function getCart() {
        try {
            return JSON.parse(localStorage.getItem(CART_KEY)) || [];
        } catch {
            return [];
        }
    }

    function saveCart(cart) {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
        updateCartBadge();
    }

    function updateCartBadge() {
        const cart = getCart();
        const totalQty = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
        const cartIcon = document.querySelector(".fa-cart-arrow-down");
        if (cartIcon && cartIcon.nextElementSibling) {
            cartIcon.nextElementSibling.textContent = totalQty;
        }
    }

    function addToCart(product, qty = 1) {
        if (!product || !product.id) return;
        const cart = getCart();
        const existing = cart.find(item => String(item.id) === String(product.id));
        if (existing) {
            existing.qty += qty;
        } else {
            cart.push({
                id: product.id,
                title: product.title,
                price: Number(product.price) || 0,
                image: product.image || product.thumbnail || "",
                qty: qty
            });
        }
        saveCart(cart);
    }

    function ensureCartModal() {
        if (document.getElementById("zayCartModal")) return;
        const modalHtml = `
            <div class="modal fade" id="zayCartModal" tabindex="-1" aria-hidden="true">
                <div class="modal-dialog modal-lg modal-dialog-scrollable">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Your Shopping Cart</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div class="modal-body" id="zayCartBody"></div>
                        <div class="modal-footer justify-content-between">
                            <strong id="zayCartTotal">Total: $0.00</strong>
                            <div>
                                <button type="button" class="btn btn-outline-danger btn-sm me-2" id="zayClearCart">Clear Cart</button>
                                <button type="button" class="btn btn-success btn-sm" id="zayCheckoutBtn">Checkout</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
        document.body.insertAdjacentHTML("beforeend", modalHtml);

        document.getElementById("zayClearCart").addEventListener("click", function () {
            saveCart([]);
            renderCartModal();
        });

        document.getElementById("zayCheckoutBtn").addEventListener("click", function () {
            const cart = getCart();
            if (cart.length === 0) return;
            window.location.href = "checkout.html";
        });
    }

    function renderCartModal() {
        ensureCartModal();
        const cart = getCart();
        const body = document.getElementById("zayCartBody");
        const totalEl = document.getElementById("zayCartTotal");

        if (cart.length === 0) {
            body.innerHTML = `<p class="text-center text-muted my-4">Your cart is empty.</p>`;
            totalEl.textContent = "Total: $0.00";
            return;
        }

        let total = 0;
        body.innerHTML = cart.map(item => {
            const subtotal = item.price * item.qty;
            total += subtotal;
            return `
                <div class="d-flex align-items-center justify-content-between border-bottom py-2">
                    <div class="d-flex align-items-center" style="min-width: 0; flex: 1;">
                        <img src="${item.image}" alt="${item.title}" style="width: 48px; height: 48px; object-fit: contain;" class="me-3">
                        <div class="text-truncate">
                            <a href="shop-single.html?id=${item.id}" class="text-dark text-decoration-none fw-bold">${item.title}</a>
                            <div class="text-muted small">$${item.price.toFixed(2)} each</div>
                        </div>
                    </div>
                    <div class="d-flex align-items-center ms-3">
                        <button class="btn btn-outline-secondary btn-sm cart-qty-btn" data-id="${item.id}" data-delta="-1">-</button>
                        <span class="mx-2">${item.qty}</span>
                        <button class="btn btn-outline-secondary btn-sm cart-qty-btn" data-id="${item.id}" data-delta="1">+</button>
                        <button class="btn btn-outline-danger btn-sm ms-2 cart-remove-btn" data-id="${item.id}">&times;</button>
                    </div>
                </div>`;
        }).join("");

        totalEl.textContent = `Total: $${total.toFixed(2)}`;

        body.querySelectorAll(".cart-qty-btn").forEach(btn => {
            btn.addEventListener("click", function () {
                const id = this.dataset.id;
                const delta = Number(this.dataset.delta);
                const updated = getCart().map(item => {
                    if (String(item.id) === String(id)) {
                        item.qty += delta;
                    }
                    return item;
                }).filter(item => item.qty > 0);
                saveCart(updated);
                renderCartModal();
            });
        });

        body.querySelectorAll(".cart-remove-btn").forEach(btn => {
            btn.addEventListener("click", function () {
                const id = this.dataset.id;
                saveCart(getCart().filter(item => String(item.id) !== String(id)));
                renderCartModal();
            });
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        updateCartBadge();

        // Open cart modal when clicking navbar cart icon
        const cartIcon = document.querySelector(".fa-cart-arrow-down");
        if (cartIcon) {
            const cartLink = cartIcon.closest("a");
            if (cartLink) {
                cartLink.addEventListener("click", function (e) {
                    e.preventDefault();
                    renderCartModal();
                    const modal = new bootstrap.Modal(document.getElementById("zayCartModal"));
                    modal.show();
                });
            }
        }

        // Handle "Add To Cart" on shop-single.html
        const addSingleBtn = document.querySelector('button[value="addtocard"]');
        if (addSingleBtn) {
            addSingleBtn.addEventListener("click", function (e) {
                e.preventDefault();
                const id = new URLSearchParams(window.location.search).get("id") || 1;
                const title = (document.getElementById("product-title") || {}).innerText || "Product";
                const priceText = ((document.getElementById("product-price") || {}).innerText || "0").replace("$", "");
                const image = (document.getElementById("product-image") || {}).src || "";
                const qty = parseInt((document.getElementById("var-value") || {}).innerText || "1", 10) || 1;
                addToCart({ id, title, price: parseFloat(priceText), image }, qty);
                renderCartModal();
                const modal = new bootstrap.Modal(document.getElementById("zayCartModal"));
                modal.show();
            });
        }

        // Handle cart-plus icon clicks on product cards (shop.html / shop-single.html)
        document.addEventListener("click", function (e) {
            const plusIcon = e.target.closest(".fa-cart-plus");
            if (!plusIcon) return;
            const link = plusIcon.closest("a");
            const card = plusIcon.closest(".product-wap");
            if (!link || !card) return;
            e.preventDefault();

            const href = link.getAttribute("href") || "";
            const idMatch = href.match(/id=(\d+)/);
            const id = idMatch ? idMatch[1] : Date.now();
            const titleEl = card.querySelector(".card-body a.h3");
            const priceEl = card.querySelector(".card-body p");
            const imgEl = card.querySelector("img.card-img");

            const title = titleEl ? titleEl.innerText.trim() : "Product";
            const price = priceEl ? parseFloat(priceEl.innerText.replace("$", "")) : 0;
            const image = imgEl ? imgEl.src : "";

            addToCart({ id, title, price, image }, 1);
        });
    });
})();
