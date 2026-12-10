(() => {
  'use strict';
  const products = Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
  const config = window.STORE_CONFIG || {};
  const categories = [
    'All products',
    'Cameras & Recording',
    'Kids’ Cameras',
    'Microphones & Audio',
    'Lighting & Studio',
    'Tripods & Stabilizers',
    'Smart Glasses & Wearables',
    'Creator Accessories'
  ].filter((category, index) => index === 0 || products.some(p => p.category === category));

  const $ = id => document.getElementById(id);
  const productGrid = $('productGrid');
  const productSearch = $('productSearch');
  const filterRow = $('filterRow');
  const cart = new Map();
  let activeCategory = 'All products';
  let visibleCount = 24;
  let selectedProduct = null;
  let toastTimeout;

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const getProduct = id => products.find(product => product.id === id);
  const whatsappConfigured = () => /^\d{8,15}$/.test(String(config.whatsappNumber || '').replace(/\s/g, ''));
  const whatsappUrl = message => `https://wa.me/${String(config.whatsappNumber).replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;

  function showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function requestWhatsApp(message) {
    if (!whatsappConfigured()) {
      showToast('Add your WhatsApp number in assets/js/config.js to enable ordering.');
      return false;
    }
    window.open(whatsappUrl(message), '_blank', 'noopener,noreferrer');
    return true;
  }

  function renderCategories() {
    const categoryNames = categories.filter(name => name !== 'All products');
    $('categoryGrid').innerHTML = categoryNames.map((name, index) => {
      const item = products.find(p => p.category === name);
      const count = products.filter(p => p.category === name).length;
      return `<button class="category-card" type="button" data-category="${escapeHtml(name)}" aria-label="Browse ${escapeHtml(name)}">
        <div class="category-image"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(name)} product" loading="lazy"></div>
        <div class="category-meta"><strong>${escapeHtml(name)}</strong><span aria-hidden="true">↗</span></div>
      </button>`;
    }).join('');
  }

  function renderFilters() {
    filterRow.innerHTML = categories.map(name => {
      const count = name === 'All products' ? products.length : products.filter(p => p.category === name).length;
      return `<button class="filter-chip${activeCategory === name ? ' active' : ''}" type="button" data-filter="${escapeHtml(name)}" aria-pressed="${activeCategory === name}">${escapeHtml(name)} <span>(${count})</span></button>`;
    }).join('');
  }

  function filteredProducts() {
    const term = productSearch.value.trim().toLowerCase();
    let result = products.filter(p => {
      const matchesCategory = activeCategory === 'All products' || p.category === activeCategory;
      const matchesSearch = !term || `${p.title} ${p.category} ${p.id}`.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
    const sort = $('sortProducts').value;
    if (sort === 'az') result = [...result].sort((a,b) => a.title.localeCompare(b.title));
    if (sort === 'za') result = [...result].sort((a,b) => b.title.localeCompare(a.title));
    return result;
  }

  function renderProducts() {
    const result = filteredProducts();
    const visible = result.slice(0, visibleCount);
    $('resultsCount').textContent = `${result.length} ${result.length === 1 ? 'product' : 'products'}${activeCategory !== 'All products' ? ` in ${activeCategory}` : ''}`;
    $('clearFilters').hidden = !(activeCategory !== 'All products' || productSearch.value.trim());
    $('emptyState').hidden = result.length !== 0;
    $('loadMore').parentElement.hidden = result.length <= visibleCount;
    productGrid.hidden = result.length === 0;
    productGrid.innerHTML = visible.map(product => `
      <article class="product-card">
        <div class="product-image-wrap" role="button" tabindex="0" data-view="${product.id}" aria-label="View ${escapeHtml(product.title)} details">
          <span class="product-category-tag">${escapeHtml(product.category)}</span>
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.alt)}" loading="lazy" decoding="async">
          <button class="quick-view" type="button" data-view="${product.id}" aria-label="Quick view ${escapeHtml(product.title)}">↗</button>
        </div>
        <div class="product-info">
          <h3>${escapeHtml(product.title)}</h3>
          <span class="product-id">${escapeHtml(product.id)}</span>
          <div class="product-price-row"><span class="price-request">Price on request</span><button class="add-button" type="button" data-add="${product.id}" aria-label="Add ${escapeHtml(product.title)} to basket">＋</button></div>
        </div>
      </article>`).join('');
  }

  function setCategory(name) {
    activeCategory = categories.includes(name) ? name : 'All products';
    visibleCount = 24;
    renderFilters();
    renderProducts();
  }

  function openModal(product) {
    if (!product) return;
    selectedProduct = product;
    $('modalImage').src = product.image;
    $('modalImage').alt = product.alt;
    $('modalCategory').textContent = product.category;
    $('modalTitle').textContent = product.title;
    $('modalId').textContent = product.id;
    $('productModal').hidden = false;
    document.body.classList.add('no-scroll');
    $('modalAdd').focus();
  }

  function closeModal() {
    $('productModal').hidden = true;
    if (!$('cartDrawer').classList.contains('open')) document.body.classList.remove('no-scroll');
  }

  function addToCart(id) {
    if (!getProduct(id)) return;
    cart.set(id, (cart.get(id) || 0) + 1);
    renderCart();
    showToast('Added to your basket');
  }

  function removeFromCart(id) {
    cart.delete(id);
    renderCart();
  }

  function renderCart() {
    let total = 0;
    cart.forEach(quantity => total += quantity);
    $('cartCount').textContent = total;
    $('drawerCount').textContent = `(${total})`;
    $('cartTotalItems').textContent = total;
    $('cartEmpty').hidden = total > 0;
    $('cartFooter').hidden = total === 0;
    $('cartItems').hidden = total === 0;
    $('cartItems').innerHTML = [...cart.entries()].map(([id, quantity]) => {
      const product = getProduct(id);
      if (!product) return '';
      return `<div class="cart-row"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.alt)}"><div><h4>${escapeHtml(product.title)}</h4><small>${escapeHtml(product.id)} · Qty ${quantity}</small></div><button class="remove-item" type="button" data-remove="${product.id}" aria-label="Remove ${escapeHtml(product.title)}">×</button></div>`;
    }).join('');
  }

  function openCart() {
    $('cartBackdrop').hidden = false;
    $('cartDrawer').classList.add('open');
    $('cartDrawer').setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }

  function closeCart() {
    $('cartDrawer').classList.remove('open');
    $('cartDrawer').setAttribute('aria-hidden', 'true');
    $('cartBackdrop').hidden = true;
    if ($('productModal').hidden) document.body.classList.remove('no-scroll');
  }

  function buildEnquiry() {
    const lines = [...cart.entries()].map(([id, quantity]) => {
      const product = getProduct(id);
      return product ? `• ${product.title} (${product.id}) — quantity ${quantity}` : '';
    }).filter(Boolean);
    return `Hello, I would like to enquire about these products from ${config.storeName || 'your store'}:\n\n${lines.join('\n')}\n\nPlease confirm current availability, exact model details, included items and pricing. Thank you.`;
  }

  // Store branding and contact details are deliberately editable rather than fabricated.
  const storeName = config.storeName || 'Creator Gear';
  $('brandName').textContent = storeName.toUpperCase();
  $('footerBrandName').textContent = storeName.toUpperCase();
  $('copyrightName').textContent = storeName;
  $('heroEyebrow').textContent = config.eyebrow || 'TOOLS FOR YOUR NEXT BIG IDEA';
  $('heroTagline').textContent = config.tagline || 'Build your setup. Bring your vision to life.';
  $('yearNow').textContent = new Date().getFullYear();
  $('contactDetails').textContent = config.email || config.phone
    ? [config.phone, config.email].filter(Boolean).join(' · ')
    : 'Add your business WhatsApp number or email in assets/js/config.js before publishing.';

  renderCategories();
  renderFilters();
  renderProducts();
  renderCart();

  filterRow.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (button) setCategory(button.dataset.filter);
  });

  $('categoryGrid').addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (button) {
      setCategory(button.dataset.category);
      $('catalogue').scrollIntoView({behavior:'smooth'});
    }
  });

  productGrid.addEventListener('click', event => {
    const add = event.target.closest('[data-add]');
    const view = event.target.closest('[data-view]');
    if (add) { event.stopPropagation(); addToCart(add.dataset.add); }
    else if (view) openModal(getProduct(view.dataset.view));
  });
  productGrid.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-view]')) {
      event.preventDefault(); openModal(getProduct(event.target.dataset.view));
    }
  });

  productSearch.addEventListener('input', () => { visibleCount = 24; renderProducts(); });
  $('sortProducts').addEventListener('change', renderProducts);
  $('loadMore').addEventListener('click', () => { visibleCount += 24; renderProducts(); });
  $('clearFilters').addEventListener('click', () => { productSearch.value = ''; $('sortProducts').value = 'featured'; setCategory('All products'); });
  $('emptyClear').addEventListener('click', () => { productSearch.value = ''; setCategory('All products'); });
  $('focusSearch').addEventListener('click', () => { $('catalogue').scrollIntoView({behavior:'smooth'}); window.setTimeout(() => productSearch.focus(), 450); });
  $('openCart').addEventListener('click', openCart);
  $('closeCart').addEventListener('click', closeCart);
  $('cartBackdrop').addEventListener('click', closeCart);
  $('continueShopping').addEventListener('click', () => { closeCart(); $('catalogue').scrollIntoView({behavior:'smooth'}); });
  $('cartItems').addEventListener('click', event => { const button = event.target.closest('[data-remove]'); if (button) removeFromCart(button.dataset.remove); });
  $('checkoutWhatsApp').addEventListener('click', () => requestWhatsApp(buildEnquiry()));
  $('contactWhatsApp').addEventListener('click', () => requestWhatsApp(`Hello, I would like to enquire about your products. Please share current availability and pricing. Thank you.`));
  $('modalWhatsApp').addEventListener('click', () => {
    if (selectedProduct) requestWhatsApp(`Hello, I would like to enquire about ${selectedProduct.title} (${selectedProduct.id}). Please confirm availability, exact model details, included items and pricing. Thank you.`);
  });
  $('modalAdd').addEventListener('click', () => { if (selectedProduct) { addToCart(selectedProduct.id); closeModal(); openCart(); } });
  $('productModal').addEventListener('click', event => { if (event.target === $('productModal') || event.target.closest('[data-close-modal]')) closeModal(); });
  $('mobileMenuToggle').addEventListener('click', () => {
    const open = $('mainNav').classList.toggle('open');
    $('mobileMenuToggle').setAttribute('aria-expanded', String(open));
  });
  $('mainNav').addEventListener('click', event => {
    if (event.target.closest('a')) { $('mainNav').classList.remove('open'); $('mobileMenuToggle').setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeModal(); closeCart(); $('mainNav').classList.remove('open'); $('mobileMenuToggle').setAttribute('aria-expanded', 'false'); }
  });
})();
