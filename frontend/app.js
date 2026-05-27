const API = 'http://localhost:5002/api';
let token = localStorage.getItem('token');
let userRole = localStorage.getItem('userRole');
let cart = JSON.parse(localStorage.getItem('cart') || '[]');

window.onload = () => {
  updateNav();
  showPage('shop');
  loadProducts();
};

function updateNav() {
  const loggedIn = !!token;
  document.getElementById('nav-login').style.display = loggedIn ? 'none' : 'block';
  document.getElementById('nav-logout').style.display = loggedIn ? 'block' : 'none';
  document.getElementById('nav-cart').style.display = loggedIn ? 'block' : 'none';
  document.getElementById('nav-orders').style.display = loggedIn ? 'block' : 'none';
  document.getElementById('nav-admin').style.display = (loggedIn && userRole === 'admin') ? 'block' : 'none';
  updateCartCount();
}

function updateCartCount() {
  const total = cart.reduce((s, i) => s + i.quantity, 0);
  document.getElementById('cart-count').textContent = total;
}

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
  document.getElementById('page-' + page).style.display = 'block';
  if (page === 'shop') loadProducts();
  if (page === 'cart') renderCart();
  if (page === 'orders') loadOrders();
  if (page === 'admin') { loadAdminProducts(); }
}

function showTab(tab) {
  document.getElementById('login-form').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? 'block' : 'none';
  document.querySelectorAll('.auth-tabs .tab-btn').forEach((b, i) => {
    b.classList.toggle('active', (tab === 'login' && i === 0) || (tab === 'register' && i === 1));
  });
}

async function register() {
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  const role = document.getElementById('reg-role').value;
  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role })
    });
    const data = await res.json();
    if (!res.ok) return document.getElementById('auth-error').textContent = data.message;
    saveAuth(data);
  } catch { document.getElementById('auth-error').textContent = 'Server error'; }
}

async function login() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return document.getElementById('auth-error').textContent = data.message;
    saveAuth(data);
  } catch { document.getElementById('auth-error').textContent = 'Server error'; }
}

function saveAuth(data) {
  token = data.token;
  userRole = data.role;
  localStorage.setItem('token', token);
  localStorage.setItem('userRole', userRole);
  localStorage.setItem('userName', data.name);
  updateNav();
  showPage('shop');
}

function logout() {
  token = null; userRole = null; cart = [];
  localStorage.clear();
  updateNav();
  showPage('auth');
}

async function loadProducts() {
  const search = document.getElementById('search-input')?.value || '';
  const category = document.getElementById('category-filter')?.value || '';
  let url = `${API}/products?`;
  if (search) url += `search=${search}&`;
  if (category) url += `category=${category}`;
  try {
    const res = await fetch(url);
    const products = await res.json();
    const grid = document.getElementById('products-grid');
    if (!products.length) { grid.innerHTML = '<p style="color:#888;text-align:center;padding:40px">No products found</p>'; return; }
    grid.innerHTML = products.map(p => `
      <div class="product-card">
        <div class="product-img">${p.image ? `<img src="${p.image}" style="width:100%;height:100%;object-fit:cover"/>` : getCategoryEmoji(p.category)}</div>
        <div class="product-body">
          <span class="category-badge">${p.category}</span>
          <h3>${p.name}</h3>
          <p>${p.description}</p>
          <div class="product-footer">
            <div>
              <div class="price">₹${p.price}</div>
              <div class="${p.stock > 0 ? 'stock' : 'out-stock'}">${p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</div>
            </div>
            <button class="add-cart-btn" onclick="addToCart('${p._id}','${p.name}',${p.price})" ${p.stock === 0 ? 'disabled style="opacity:0.4"' : ''}>Add to Cart</button>
          </div>
        </div>
      </div>
    `).join('');
  } catch (err) { console.log(err); }
}

function getCategoryEmoji(cat) {
  const map = { Electronics: '📱', Clothing: '👕', Books: '📚', Home: '🏠', Sports: '⚽' };
  return map[cat] || '🛍️';
}

function addToCart(id, name, price) {
  if (!token) { showPage('auth'); return; }
  const existing = cart.find(i => i.id === id);
  if (existing) existing.quantity++;
  else cart.push({ id, name, price, quantity: 1 });
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  alert(`${name} added to cart!`);
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const summary = document.getElementById('cart-summary');
  if (!cart.length) { container.innerHTML = '<p style="text-align:center;color:#888;padding:40px">Your cart is empty</p>'; summary.innerHTML = ''; return; }
  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <p>₹${item.price} each</p>
      </div>
      <div class="cart-item-controls">
        <button class="qty-btn" onclick="changeQty('${item.id}',-1)">-</button>
        <span class="qty-num">${item.quantity}</span>
        <button class="qty-btn" onclick="changeQty('${item.id}',1)">+</button>
        <span style="font-weight:700">₹${item.price * item.quantity}</span>
        <button class="remove-btn" onclick="removeFromCart('${item.id}')">Remove</button>
      </div>
    </div>
  `).join('');
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  summary.innerHTML = `
    <div class="cart-summary">
      <div class="cart-total">Total: ₹${total}</div>
      <button class="btn-primary" onclick="openCheckout()">Proceed to Checkout</button>
    </div>
  `;
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) cart = cart.filter(i => i.id !== id);
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  renderCart();
}

function openCheckout() {
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  document.getElementById('checkout-total').innerHTML = `<div class="checkout-total">Total: ₹${total}</div>`;
  document.getElementById('checkout-modal').style.display = 'flex';
}

function closeModal() { document.getElementById('checkout-modal').style.display = 'none'; }

async function placeOrder() {
  const address = document.getElementById('checkout-address').value;
  if (!address.trim()) return alert('Please enter delivery address');
  const items = cart.map(i => ({ product: i.id, name: i.name, price: i.price, quantity: i.quantity }));
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  try {
    const res = await fetch(`${API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': token },
      body: JSON.stringify({ items, total, address })
    });
    if (res.ok) {
      cart = [];
      localStorage.setItem('cart', JSON.stringify(cart));
      updateCartCount();
      closeModal();
      alert('Order placed successfully!');
      showPage('orders');
    }
  } catch (err) { alert('Error placing order'); }
}

async function loadOrders() {
  try {
    const res = await fetch(`${API}/orders/my`, { headers: { 'Authorization': token } });
    const orders = await res.json();
    const list = document.getElementById('orders-list');
    if (!orders.length) { list.innerHTML = '<p style="text-align:center;color:#888;padding:40px">No orders yet</p>'; return; }
    list.innerHTML = orders.map(o => `
      <div class="order-card">
        <div class="order-header">
          <div>
            <div style="font-weight:600">Order #${o._id.slice(-8).toUpperCase()}</div>
            <div class="order-id">${new Date(o.createdAt).toLocaleDateString()}</div>
          </div>
          <span class="status-badge status-${o.status}">${o.status.charAt(0).toUpperCase() + o.status.slice(1)}</span>
        </div>
        <div style="font-size:13px;color:#888;margin-bottom:8px">${o.items.map(i => `${i.name} x${i.quantity}`).join(', ')}</div>
        <div style="font-weight:700;color:#f59e0b">Total: ₹${o.total}</div>
        <div style="font-size:12px;color:#aaa;margin-top:4px">Delivery to: ${o.address}</div>
      </div>
    `).join('');
  } catch (err) { console.log(err); }
}

async function loadAdminProducts() {
  try {
    const res = await fetch(`${API}/products`);
    const products = await res.json();
    document.getElementById('admin-products-list').innerHTML = products.map(p => `
      <div class="admin-product-row">
        <div>
          <strong>${p.name}</strong> — ₹${p.price} — Stock: ${p.stock} — <span style="color:#888">${p.category}</span>
        </div>
        <button class="delete-btn" onclick="deleteProduct('${p._id}')">Delete</button>
      </div>
    `).join('');
  } catch (err) { console.log(err); }
}

async function addProduct() {
  const body = {
    name: document.getElementById('p-name').value,
    description: document.getElementById('p-desc').value,
    price: Number(document.getElementById('p-price').value),
    stock: Number(document.getElementById('p-stock').value),
    category: document.getElementById('p-cat').value,
    image: document.getElementById('p-img').value
  };
  if (!body.name || !body.price) return alert('Fill in required fields');
  try {
    const res = await fetch(`${API}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': token },
      body: JSON.stringify(body)
    });
    if (res.ok) { alert('Product added!'); loadAdminProducts(); loadProducts(); }
    else { const d = await res.json(); alert(d.message); }
  } catch (err) { alert('Error'); }
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  await fetch(`${API}/products/${id}`, { method: 'DELETE', headers: { 'Authorization': token } });
  loadAdminProducts();
}

function showAdminTab(tab) {
  document.getElementById('admin-products').style.display = tab === 'products' ? 'block' : 'none';
  document.getElementById('admin-orders').style.display = tab === 'orders' ? 'block' : 'none';
  document.querySelectorAll('.admin-tabs .tab-btn').forEach((b, i) => {
    b.classList.toggle('active', (tab === 'products' && i === 0) || (tab === 'orders' && i === 1));
  });
  if (tab === 'orders') loadAdminOrders();
}

async function loadAdminOrders() {
  try {
    const res = await fetch(`${API}/orders`, { headers: { 'Authorization': token } });
    const orders = await res.json();
    document.getElementById('admin-orders-list').innerHTML = orders.map(o => `
      <div class="order-card">
        <div class="order-header">
          <div>
            <strong>Order #${o._id.slice(-8).toUpperCase()}</strong>
            <div class="order-id">${o.user?.name || 'User'} — ${new Date(o.createdAt).toLocaleDateString()}</div>
          </div>
          <select class="status-select" onchange="updateOrderStatus('${o._id}', this.value)">
            ${['pending','processing','shipped','delivered','cancelled'].map(s =>
              `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`
            ).join('')}
          </select>
        </div>
        <div style="font-size:13px;color:#888">${o.items.map(i => `${i.name} x${i.quantity}`).join(', ')}</div>
        <div style="font-weight:700;color:#f59e0b;margin-top:6px">₹${o.total}</div>
      </div>
    `).join('');
  } catch (err) { console.log(err); }
}

async function updateOrderStatus(id, status) {
  await fetch(`${API}/orders/${id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': token },
    body: JSON.stringify({ status })
  });
}
