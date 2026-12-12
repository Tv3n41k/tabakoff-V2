document.addEventListener('DOMContentLoaded', () => {
    const ageModal = document.getElementById('age-verification');
    const mainContent = document.getElementById('main-content');
    const ageForm = document.getElementById('age-form');
    const birthDateInput = document.getElementById('birth-date');
    const errorMsg = document.getElementById('age-error-msg');
    const btnLeave = document.getElementById('age-leave');

    // Ставим максимальную дату (сегодня) в календаре
    const todayStr = new Date().toISOString().split('T')[0];
    if (birthDateInput) {
        birthDateInput.setAttribute('max', todayStr);
    }

    function unlockSite() {
        if (errorMsg) errorMsg.classList.remove('error-text-visible');
        if (ageModal) ageModal.style.display = 'none';
        if (mainContent) mainContent.classList.remove('content-hidden');
        localStorage.setItem('tabakoff_age_verified', 'true');
    }

    // Проверяем, подтверждал ли пользователь возраст ранее
    if (localStorage.getItem('tabakoff_age_verified') === 'true') {
        unlockSite();
    }

    // Обработка формы проверки возраста
    if (ageForm) {
        ageForm.addEventListener('submit', (e) => {
            e.preventDefault();

            if (!birthDateInput || !birthDateInput.value) return;

            // Надёжный парсинг YYYY-MM-DD без сдвигов часовых поясов
            const [year, month, day] = birthDateInput.value.split('-').map(Number);
            const today = new Date();

            let age = today.getFullYear() - year;
            const monthDiff = (today.getMonth() + 1) - month;
            const dayDiff = today.getDate() - day;

            if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
                age--;
            }

            if (age >= 18 && year >= 1920) {
                unlockSite();
            } else {
                if (errorMsg) errorMsg.classList.add('error-text-visible');
            }
        });
    }

    // Кнопка "Покинуть сайт"
    if (btnLeave) {
        btnLeave.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = 'https://google.com';
        });
    }

    // ==========================================
    // ОТКРЫТИЕ И ЗАКРЫТИЕ ЛИСТОВ С ТОВАРАМИ
    // ==========================================
    const categoryCards = document.querySelectorAll('.category-card');
    const backButtons = document.querySelectorAll('.btn-back');
    const sheets = document.querySelectorAll('.products-sheet');

    function closeAllSheets() {
        sheets.forEach(sheet => sheet.classList.remove('sheet-open'));
        document.body.style.overflow = '';
    }

    categoryCards.forEach(card => {
        card.addEventListener('click', () => {
            const categoryType = card.getAttribute('data-category');
            const targetSheet = document.getElementById(`sheet-${categoryType}`);
            if (targetSheet) {
                targetSheet.classList.add('sheet-open');
                document.body.style.overflow = 'hidden';
            }
        });
    });

    backButtons.forEach(btn => {
        btn.addEventListener('click', closeAllSheets);
    });

    sheets.forEach(sheet => {
        sheet.addEventListener('click', (e) => {
            if (e.target === sheet) {
                closeAllSheets();
            }
        });
    });

    // Закрытие по клавише Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllSheets();
        }
    });

    // ==========================================
    // ЗАГРУЗКА ТОВАРОВ + ПОИСК И ФИЛЬТР НАЛИЧИЯ
    // ==========================================
    const TG_USERNAME = 'tabakoff_spot'; // Можно заменить на любой ник в Telegram

       // ==========================================
    // ЛОГИКА СПИСКА БРОНИ (КОРЗИНЫ)
    // ==========================================
    let bookingCart = JSON.parse(localStorage.getItem('tabakoff_cart') || '[]');

    const cartFloatBtn = document.getElementById('cart-float-btn');
    const cartCountBadge = document.getElementById('cart-count');
    const cartModal = document.getElementById('cart-modal');
    const cartCloseBtn = document.getElementById('cart-close-btn');
    const cartItemsList = document.getElementById('cart-items-list');
    const cartClearBtn = document.getElementById('cart-clear-btn');
    const cartSendTg = document.getElementById('cart-send-tg');

    function saveCart() {
        localStorage.setItem('tabakoff_cart', JSON.stringify(bookingCart));
        updateCartUI();
    }

    function addToCart(item) {
        const existing = bookingCart.find(el => el.name === item.name);
        if (existing) {
            existing.qty += 1;
        } else {
            bookingCart.push({
                name: item.name,
                status: item.status || 'В наличии',
                qty: 1
            });
        }
        saveCart();
    }

    function updateCartUI() {
        const totalQty = bookingCart.reduce((sum, item) => sum + item.qty, 0);
        if (cartCountBadge) cartCountBadge.textContent = totalQty;

        if (!cartItemsList) return;
        cartItemsList.innerHTML = '';

        if (bookingCart.length === 0) {
            cartItemsList.innerHTML = '<p style="color: #777; text-align: center; padding: 24px 0;">Список пока пуст. Добавьте товары из каталога!</p>';
            if (cartSendTg) cartSendTg.style.display = 'none';
            if (cartClearBtn) cartClearBtn.style.display = 'none';
            return;
        }

        if (cartSendTg) cartSendTg.style.display = 'inline-flex';
        if (cartClearBtn) cartClearBtn.style.display = 'inline-block';

        bookingCart.forEach((item, index) => {
            const isAvail = item.status.toLowerCase() === 'в наличии';
            const color = isAvail ? '#00ffaa' : '#ff2a2a';

            const row = document.createElement('div');
            row.className = 'cart-item-row';
            row.innerHTML = `
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <span class="cart-item-status" style="color: ${color};">${item.status}</span>
                </div>
                <div class="cart-item-controls">
                    <button class="btn-qty" data-action="dec" data-idx="${index}">−</button>
                    <span style="font-weight: 700; min-width: 20px; text-align: center;">${item.qty}</span>
                    <button class="btn-qty" data-action="inc" data-idx="${index}">+</button>
                    <button class="btn-qty" data-action="del" data-idx="${index}" style="color: #ff2a2a; margin-left: 6px;">✕</button>
                </div>
            `;
            cartItemsList.appendChild(row);
        });

                const lines = bookingCart.map((el, i) => `${i + 1}. ${el.name} — ${el.qty} шт. (${el.status})`);
        const fullMsg = `Привет! Хочу уточнить наличие и забронировать:\n\n${lines.join('\n')}`;
        if (cartSendTg) {
            cartSendTg.href = `https://t.me{encodeURIComponent(window.location.href)}&text=${encodeURIComponent(fullMsg)}`;
        }

    }

    if (cartItemsList) {
        cartItemsList.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-qty');
            if (!btn) return;
            const idx = Number(btn.getAttribute('data-idx'));
            const action = btn.getAttribute('data-action');

            if (action === 'inc') bookingCart[idx].qty += 1;
            if (action === 'dec') {
                bookingCart[idx].qty -= 1;
                if (bookingCart[idx].qty <= 0) bookingCart.splice(idx, 1);
            }
            if (action === 'del') bookingCart.splice(idx, 1);

            saveCart();
        });
    }

    if (cartFloatBtn && cartModal) {
        cartFloatBtn.addEventListener('click', () => {
            closeAllSheets();
            cartModal.classList.add('sheet-open');
            document.body.style.overflow = 'hidden';
        });
    }

    if (cartCloseBtn && cartModal) {
        cartCloseBtn.addEventListener('click', () => {
            cartModal.classList.remove('sheet-open');
            document.body.style.overflow = '';
        });
    }

    if (cartClearBtn) {
        cartClearBtn.addEventListener('click', () => {
            bookingCart = [];
            saveCart();
        });
    }
    if (cartClearBtn) {
        cartClearBtn.addEventListener('click', () => {
            bookingCart = [];
            saveCart();
        });
    }

    // ВСТАВЛЯЕШЬ СЮДА:
    const cartCopyBtn = document.getElementById('cart-copy-btn');
    if (cartCopyBtn) {
        cartCopyBtn.addEventListener('click', () => {
            if (bookingCart.length === 0) return;
            const lines = bookingCart.map((el, i) => `${i + 1}. ${el.name} — ${el.qty} шт. (${el.status})`);
            const fullMsg = `Привет! Хочу уточнить наличие и забронировать:\n\n${lines.join('\n')}`;
            
            navigator.clipboard.writeText(fullMsg).then(() => {
                const oldText = cartCopyBtn.textContent;
                cartCopyBtn.textContent = '✓ СКОПИРОВАНО';
                cartCopyBtn.style.borderColor = '#00ffaa';
                cartCopyBtn.style.color = '#00ffaa';
                setTimeout(() => {
                    cartCopyBtn.textContent = oldText;
                    cartCopyBtn.style.borderColor = '';
                    cartCopyBtn.style.color = '';
                }, 1500);
            });
        });
    }

    updateCartUI();

    updateCartUI();

    function renderCards(grid, items) {
        grid.innerHTML = '';

        if (!items || items.length === 0) {
            grid.innerHTML = '<p style="color: #888; grid-column: 1 / -1; text-align: center; padding: 30px 0;">По вашему запросу ничего не найдено</p>';
            return;
        }

        items.forEach(item => {
            const card = document.createElement('div');
            card.className = 'product-card';

            const isAvailable = item.status && item.status.toLowerCase() === 'в наличии';
            const statusColor = isAvailable ? '#00ffaa' : '#ff2a2a';
            const btnText = isAvailable ? 'УЗНАТЬ ЦЕНУ →' : 'ПОД ЗАКАЗ →';

            const msgText = isAvailable
                ? `Привет! Подскажите, пожалуйста, актуальную цену и наличие: ${item.name}`
                : `Привет! Можно ли оформить под заказ: ${item.name}?`;
            const encodedText = encodeURIComponent(msgText);
            const tgOrderUrl = `https://t.me{TG_USERNAME}?text=${encodedText}`;

            card.innerHTML = `
                <div class="product-badge">${item.badge || 'TOP'}</div>
                <h4>${item.name}</h4>
                <p class="prod-desc">${item.desc}</p>
                <div class="prod-footer" style="flex-direction: column; align-items: stretch; gap: 10px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span class="prod-price" style="font-size: 13px; color: ${statusColor}; text-transform: uppercase; font-weight: 700;">
                            ${item.status || 'В НАЛИЧИИ'}
                        </span>
                        <button type="button" class="btn-add-list">+ В СПИСОК</button>
                    </div>
                    <a href="${tgOrderUrl}" target="_blank" rel="noopener noreferrer" class="btn-order-tg" style="border-color: ${statusColor}; color: ${statusColor}; text-align: center;">
                        ${btnText}
                    </a>
                </div>
            `;

            const addBtn = card.querySelector('.btn-add-list');
            addBtn.addEventListener('click', () => {
                addToCart(item);
                addBtn.textContent = '✓ ДОБАВЛЕНО';
                addBtn.classList.add('added');
                setTimeout(() => {
                    addBtn.textContent = '+ В СПИСОК';
                    addBtn.classList.remove('added');
                }, 1000);
            });

            grid.appendChild(card);
        });
    }


        function loadProductsDynamic() {
        fetch('products.json')
            .then(response => {
                if (!response.ok) throw new Error('Не удалось загрузить products.json');
                return response.json();
            })
            .then(data => {
                // Собираем общий массив всех товаров для 6-й карточки
                const allCombined = [];
                Object.keys(data).forEach(cat => {
                    if (Array.isArray(data[cat])) {
                        allCombined.push(...data[cat]);
                    }
                });

                const fullData = {
                    ...data,
                    all: allCombined
                };

                Object.keys(fullData).forEach(category => {
                    const sheet = document.getElementById(`sheet-${category}`);
                    if (!sheet) return;

                    const container = sheet.querySelector('.sheet-container');
                    const grid = sheet.querySelector('.products-grid');
                    if (!grid || !container) return;

                    const allItems = fullData[category];

                    // Проверяем, чтобы панель поиска не дублировалась
                    if (!container.querySelector('.sheet-controls')) {
                        const controlsBar = document.createElement('div');
                        controlsBar.className = 'sheet-controls';
                        controlsBar.style.cssText = 'display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 24px; align-items: center;';
                        controlsBar.innerHTML = `
                            <input type="text" class="sheet-search" placeholder="Поиск по названию или описанию..." 
                                style="flex: 1; min-width: 220px; padding: 12px 16px; background: #111; border: 1px solid #333; border-radius: 8px; color: #fff; font-family: inherit; outline: none;">
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; color: #ccc; font-size: 14px; user-select: none;">
                                <input type="checkbox" class="sheet-only-avail" style="accent-color: #ff0000; width: 16px; height: 16px;">
                                Только в наличии
                            </label>
                        `;

                        container.insertBefore(controlsBar, grid);

                        const searchInput = controlsBar.querySelector('.sheet-search');
                        const availCheckbox = controlsBar.querySelector('.sheet-only-avail');

                        function applyFilters() {
                            const query = searchInput.value.trim().toLowerCase();
                            const onlyAvail = availCheckbox.checked;

                            const filtered = allItems.filter(item => {
                                const matchesName = item.name.toLowerCase().includes(query) ||
                                    (item.desc && item.desc.toLowerCase().includes(query));
                                const matchesAvail = !onlyAvail || (item.status && item.status.toLowerCase() === 'в наличии');
                                return matchesName && matchesAvail;
                            });

                            renderCards(grid, filtered);
                        }

                        searchInput.addEventListener('input', applyFilters);
                        availCheckbox.addEventListener('change', applyFilters);
                    }

                    renderCards(grid, allItems);
                });
            })
            .catch(error => console.error('Ошибка сборки карточек:', error));
    }


    loadProductsDynamic();

    // ==========================================
    // ПЛАВНЫЙ СКРОЛЛ ДЛЯ КНОПКИ КАТАЛОГА
    // ==========================================
    const btnAction = document.querySelector('.btn-action');
    if (btnAction) {
        btnAction.addEventListener('click', (e) => {
            e.preventDefault();
            const targetID = btnAction.getAttribute('href');
            const targetSection = document.querySelector(targetID);
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    }
});
