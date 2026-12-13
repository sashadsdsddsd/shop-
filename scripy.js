const STORAGE_KEY = 'aurelia_cart_v1';
const CURRENCY_SYMBOL = '$';

function getCart() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
        console.error('Помилка читання кошика:', err);
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    updateCartCounter(cart);
}

function parsePrice(priceText) {
    const digitsOnly = (priceText || '').replace(/[^\d]/g, '');
    return Number(digitsOnly) || 0;
}

function formatPrice(amount) {
    const formatted = Math.round(Number(amount) || 0)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return `${formatted} ${CURRENCY_SYMBOL}`;
}

function updateCartCounter(cart = getCart()) {
    const totalQty = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
    const cartLinks = document.querySelectorAll('.nav-links a[href*="cart"]');

    cartLinks.forEach((link) => {
        link.textContent = `Кошик (${totalQty})`;
    });
}

function showToast(message) {
    let toast = document.querySelector('.aurelia-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'aurelia-toast';
        Object.assign(toast.style, {
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            backgroundColor: '#1F1F1F',
            color: '#FFFFFF',
            border: '1px solid #C5A059',
            padding: '14px 20px',
            fontSize: '13px',
            letterSpacing: '0.5px',
            zIndex: '9999',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.18)',
            opacity: '0',
            transform: 'translateY(10px)',
            transition: 'opacity 0.25s ease, transform 0.25s ease',
            maxWidth: '340px'
        });
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
    });

    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
    }, 2400);
}

function addToCartFromCard(card) {
    if (!card) return;

    const title = card.querySelector('.product-title')?.textContent.trim() || 'Прикраса AURELIA';
    const category = card.querySelector('.product-category')?.textContent.trim() || '';
    const priceText = card.querySelector('.product-price')?.textContent.trim() || '0';
    const img = card.querySelector('.product-img')?.getAttribute('src') || '';
    const price = parsePrice(priceText);

    const cart = getCart();
    const existingItem = cart.find((item) => item.title === title && item.price === price);

    if (existingItem) {
        existingItem.qty += 1;
    } else {
        cart.push({
            id: `${title}-${price}`,
            title,
            category,
            price,
            img,
            qty: 1
        });
    }

    saveCart(cart);
    showToast(`Додано до кошика: ${title}`);
}

function initAddToCartButtons() {
    document.addEventListener('click', (event) => {
        const btn = event.target.closest('.product-card .btn, .product-card button, .product-card a.btn');
        if (!btn) return;

        const card = btn.closest('.product-card');
        if (!card) return;

        if (btn.tagName === 'A') {
            event.preventDefault();
        }
        addToCartFromCard(card);
    });
}

function initCatalogFilters() {
    const filterTags = document.querySelectorAll('.catalog-filters .filter-tag');
    const cards = document.querySelectorAll('.products-grid .product-card');

    if (!filterTags.length || !cards.length) return;

    filterTags.forEach((tag) => {
        tag.addEventListener('click', () => {
            filterTags.forEach((t) => t.classList.remove('active'));
            tag.classList.add('active');

            const selectedCategory = tag.textContent.trim().toLowerCase();
            const showAll = selectedCategory === 'усі прикраси' || selectedCategory === 'усі';

            cards.forEach((card) => {
                const cardCategory = (card.querySelector('.product-category')?.textContent || '')
                    .trim()
                    .toLowerCase();

                if (showAll || cardCategory === selectedCategory) {
                    card.style.display = '';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
}

function updateCartSummary(cart) {
    const summaryBox = document.querySelector('.cart-summary');
    if (!summaryBox) return;

    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    const rows = summaryBox.querySelectorAll('.summary-row');
    if (rows[0]) {
        const spans = rows[0].querySelectorAll('span');
        if (spans[0]) spans[0].textContent = `Товари (${totalQty} шт.)`;
        if (spans[1]) spans[1].textContent = formatPrice(totalAmount);
    }

    const totalSpans = summaryBox.querySelectorAll('.summary-total span');
    if (totalSpans[1]) {
        totalSpans[1].textContent = formatPrice(totalAmount);
    }
}

function renderCartPage() {
    const itemsContainer = document.querySelector('.cart-items');
    if (!itemsContainer) return;

    const cart = getCart();
    updateCartSummary(cart);

    if (cart.length === 0) {
        itemsContainer.innerHTML = `
            <div style="text-align: center; padding: 28px 12px;">
                <p style="color: #6E6A63; margin-bottom: 18px;">Ваш кошик наразі порожній.</p>
                <a href="catolog.html" class="btn btn-outline">Перейти до каталогу</a>
            </div>
        `;
        return;
    }

    itemsContainer.innerHTML = cart
        .map(
            (item, index) => `
            <div class="cart-item" data-index="${index}">
                <div class="cart-item-info">
                    <img src="${item.img}" alt="${item.title}">
                    <div>
                        ${item.category ? `<span class="product-category">${item.category}</span>` : ''}
                        <h3>${item.title}</h3>
                        <p class="product-price" style="margin-bottom: 0;">${formatPrice(item.price)}</p>
                    </div>
                </div>

                <div class="cart-qty" style="display: flex; align-items: center; gap: 12px;">
                    <input type="number" min="1" max="99" value="${item.qty}" aria-label="Кількість">
                    <button
                        type="button"
                        class="remove-item-btn"
                        title="Видалити товар"
                        style="background: transparent; border: 1px solid #E6E0D6; color: #6E6A63; padding: 6px 10px; cursor: pointer; font-size: 12px;"
                    >✕</button>
                </div>
            </div>
        `
        )
        .join('');

    itemsContainer.querySelectorAll('.cart-item').forEach((row) => {
        const index = Number(row.dataset.index);
        const qtyInput = row.querySelector('input[type="number"]');
        const removeBtn = row.querySelector('.remove-item-btn');

        qtyInput?.addEventListener('change', () => {
            let newQty = parseInt(qtyInput.value, 10);
            if (isNaN(newQty) || newQty < 1) {
                newQty = 1;
            }
            const currentCart = getCart();
            if (currentCart[index]) {
                currentCart[index].qty = newQty;
                saveCart(currentCart);
                renderCartPage();
            }
        });

        removeBtn?.addEventListener('click', () => {
            const currentCart = getCart();
            currentCart.splice(index, 1);
            saveCart(currentCart);
            renderCartPage();
            showToast('Товар видалено з кошика');
        });
    });
}

function initCheckoutForm() {
    const form = document.querySelector('.checkout-form');
    if (!form) return;

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const cart = getCart();

        if (cart.length === 0) {
            showToast('Спочатку додайте прикрасу до кошика');
            return;
        }

        const inputs = form.querySelectorAll('input');
        const customerName = inputs[0]?.value.trim() || 'Клієнте';
        const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

        saveCart([]);
        renderCartPage();
        form.reset();

        alert(
            `Дякуємо, ${customerName}! Ваше замовлення на суму ${formatPrice(totalAmount)} прийнято. Менеджер AURELIA зв'яжеться з вами для підтвердження.`
        );
    });
}

document.addEventListener('DOMContentLoaded', () => {
    updateCartCounter();
    initAddToCartButtons();
    initCatalogFilters();
    renderCartPage();
    initCheckoutForm();
});
