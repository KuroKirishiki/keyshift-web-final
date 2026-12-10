import { games, byId, featured, genres, money, artwork } from './catalog.js';
import { storage } from './storage.js';

const $ = id => document.getElementById(id);
const base = { favorites: [], cart: {}, orders: [] };
const isProduct = id => Object.hasOwn(byId, id);
const validCart = cart => cart && typeof cart === 'object' && !Array.isArray(cart)
  && Object.entries(cart).every(([id, quantity]) => isProduct(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 5);
const validOrder = order => order && /^KS-[A-Z0-9-]+$/.test(order.id) && Number.isFinite(order.time)
  && Number.isFinite(order.total) && Array.isArray(order.lines)
  && order.lines.every(line => line && isProduct(line.id) && /^DEMO-[A-Z0-9-]+$/.test(line.key));
const disk = storage('keyshift-shop-v1', base, data =>
  data && Array.isArray(data.favorites) && data.favorites.every(isProduct) && validCart(data.cart)
  && Array.isArray(data.orders) && data.orders.every(validOrder), message => {
  $('storage-note').textContent = message;
  $('storage-note').hidden = false;
});
const state = disk.read();

const panel = $('panel');
const search = $('search');
const controls = ['platform', 'region', 'sort', 'deals'].map($);
let selectedGenre = 'Все';
let slide = 0;
let view = '';
let currentProduct = '';
let promo = false;
let checkoutEmail = '';
let toastTimer;
let invoker;

function notify(message) {
  $('toast').textContent = message;
  $('toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2600);
}

function price(game) {
  return `<strong>${money(game.price)}</strong>${game.discount ? `<del>${money(game.old)}</del><span class="sale">−${game.discount}%</span>` : ''}`;
}

function renderHero(restoreThumb = false) {
  const game = featured[slide];
  $('hero').innerHTML = `<img class="hero-art" alt="" src="${artwork(game, 'library_hero.jpg')}" fetchpriority="high">
    <div class="hero-copy"><p class="eyebrow"><span class="signal"></span> В ЦЕНТРЕ ВНИМАНИЯ</p>
      <h1>${game.title}</h1><p class="hero-desc">${game.headline}. ${game.description}</p>
      <div class="price">${price(game)}</div>
      <button class="primary" type="button" data-action="product" data-id="${game.id}">Смотреть игру <span aria-hidden="true">↗</span></button>
    </div><span class="hero-index" aria-hidden="true">${String(slide + 1).padStart(2, '0')} / ${String(featured.length).padStart(2, '0')}</span>`;
  $('hero').style.setProperty('--game-color', game.color);
  $('thumbs').innerHTML = featured.map((item, index) => `<button type="button" class="thumb" data-action="slide" data-id="${index}" aria-pressed="${index === slide}" aria-label="${item.title}" style="--game-color:${item.color}"><img alt="" src="${artwork(item)}"><span>${item.title}</span></button>`).join('');
  if (restoreThumb) $('thumbs').querySelector('[aria-pressed=true]').focus();
}

function card(game, offer = false) {
  const favorite = state.favorites.includes(game.id);
  return `<article class="card ${offer ? 'offer' : ''}">
    <button class="cover" type="button" data-action="product" data-id="${game.id}" aria-label="Подробнее: ${game.title}" style="--game-color:${game.color}">
      <span class="cover-fallback">${game.title}</span><img alt="" src="${artwork(game)}" loading="lazy">${offer ? `<span class="sale">−${game.discount}%</span>` : ''}
    </button>
    <button class="icon heart" type="button" aria-label="Избранное: ${game.title}" aria-pressed="${favorite}" data-action="favorite" data-id="${game.id}">${favorite ? '♥' : '♡'}</button>
    <div class="card-copy"><p class="meta">${game.platform} <span>·</span> ${game.region}</p>
      <h3><button type="button" class="title-button" data-action="product" data-id="${game.id}">${game.title}</button></h3>
      <div class="card-bottom"><div class="price">${offer ? `<strong>${money(game.price)}</strong><del>${money(game.old)}</del>` : price(game)}</div>
        <button type="button" class="add" data-action="add" data-id="${game.id}" aria-label="В корзину: ${game.title}">+</button>
      </div>
    </div>
  </article>`;
}

function renderOffers() {
  $('offers-list').innerHTML = [...games].sort((a, b) => b.discount - a.discount).slice(0, 4).map(game => card(game, true)).join('');
}

function renderCatalog() {
  const query = search.value.trim().toLocaleLowerCase('ru');
  const [platform, region, sort, deals] = controls;
  const filtered = games.filter(game => (selectedGenre === 'Все' || game.genre === selectedGenre)
    && (!platform.value || game.platform === platform.value) && (!region.value || game.region === region.value)
    && (!deals.checked || game.discount > 0) && game.title.toLocaleLowerCase('ru').includes(query));
  const order = { low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, discount: (a, b) => b.discount - a.discount };
  if (order[sort.value]) filtered.sort(order[sort.value]);
  $('result-count').textContent = 'Найдено: ' + filtered.length;
  $('products').innerHTML = filtered.length ? filtered.map(game => card(game)).join('')
    : '<div class="empty"><p>По заданным фильтрам игр нет.</p><button class="secondary" type="button" data-action="reset">Сбросить фильтры</button></div>';
  $('genres').querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === selectedGenre)));
}

function resetFilters() {
  search.value = '';
  selectedGenre = 'Все';
  $('platform').value = '';
  $('region').value = '';
  $('sort').value = 'popular';
  $('deals').checked = false;
}

function updateCounters() {
  const pairs = [[ $('fav-count'), state.favorites.length ], [ $('cart-count'), Object.values(state.cart).reduce((sum, quantity) => sum + quantity, 0) ]];
  for (const [node, count] of pairs) {
    node.textContent = count;
    node.hidden = count === 0;
  }
}

function syncFavorite(id) {
  const saved = state.favorites.includes(id);
  document.querySelectorAll('[data-action="favorite"][data-id="' + id + '"]').forEach(button => {
    button.setAttribute('aria-pressed', String(saved));
    button.textContent = saved ? '♥' : '♡';
  });
}

function cartTotals() {
  const entries = Object.entries(state.cart);
  const sum = entries.reduce((total, [id, quantity]) => total + byId[id].price * quantity, 0);
  const discount = promo ? Math.round(sum / 10) : 0;
  return { entries, sum, discount, total: sum - discount };
}

function show(name, id = '', trigger) {
  const wasOpen = panel.open;
  if (!wasOpen) invoker = trigger || document.activeElement;
  view = name;
  currentProduct = id;
  panel.classList.toggle('wide', name === 'product');
  const title = { favorites: 'Избранное', cart: 'Корзина', checkout: 'Оформление демозаказа', orders: 'Заказы и ключи', success: 'Демозаказ оформлен' };
  $('panel-title').textContent = name === 'product' ? byId[id].title : title[name];
  refreshPanel();
  if (!wasOpen) panel.showModal();
  else panel.querySelector('[data-action=close]').focus();
}

function refreshPanel() {
  const body = $('panel-content');
  if (view === 'product') {
    const game = byId[currentProduct];
    body.innerHTML = `<img class="product-art" alt="" src="${artwork(game)}">
      <p class="meta">${game.platform} · ${game.genre} · Стандартное издание</p><p>${game.description}</p>
      <dl class="facts"><div><dt>Платформа</dt><dd>${game.platform}</dd></div><div><dt>Регион активации</dt><dd>${game.region}</dd></div><div><dt>Формат</dt><dd>Демонстрационный ключ</dd></div></dl>
      <div class="price standout">${price(game)}</div><div class="button-row"><button type="button" class="primary" data-action="add" data-id="${game.id}">В корзину</button>
      <button type="button" class="secondary" data-action="buy" data-id="${game.id}">К демозаказу</button>
      <button type="button" class="icon" data-action="favorite" data-id="${game.id}" aria-label="Избранное: ${game.title}"></button></div>
      <p class="muted small">Проверьте платформу и регион до оформления.</p>`;
    syncFavorite(game.id);
  }
  if (view === 'favorites') {
    body.innerHTML = state.favorites.length ? `<div class="favorites-grid">${state.favorites.map(id => card(byId[id])).join('')}</div>` : empty('В избранном пока ничего нет.');
  }
  if (view === 'cart') {
    const {entries, sum, discount, total} = cartTotals();
    if (!entries.length) {
      body.innerHTML = empty('Корзина пока пуста.');
      return;
    }
    body.innerHTML = entries.map(([id, quantity]) => `<div class="cart-row">
      <button class="title-button" type="button" data-action="product" data-id="${id}">${byId[id].title}<small>${byId[id].platform} · ${byId[id].region}</small></button>
      <div class="quantity"><button aria-label="Уменьшить количество: ${byId[id].title}" type="button" class="secondary" data-action="minus" data-id="${id}" ${quantity === 1 ? 'disabled' : ''}>−</button><span>${quantity}</span><button aria-label="Увеличить количество: ${byId[id].title}" type="button" class="secondary" data-action="plus" data-id="${id}" ${quantity === 5 ? 'disabled' : ''}>+</button></div>
      <strong>${money(byId[id].price * quantity)}</strong><button type="button" class="quiet" data-action="remove" data-id="${id}" aria-label="Удалить: ${byId[id].title}">×</button></div>`).join('')
      + `<form id="promo-form" class="promo"><label>Учебный промокод <input name="promo" placeholder="KEY10" maxlength="24" ${promo ? 'value="KEY10"' : ''}></label><button class="secondary">Применить</button></form>
      <p class="muted small" id="promo-message">${promo ? 'Промокод KEY10 применён.' : 'Попробуйте KEY10 для скидки 10%.'}</p>
      <div class="totals"><span>Товары <b>${money(sum)}</b></span><span>Скидка <b>${money(discount)}</b></span><span>Итого <b>${money(total)}</b></span></div>
      <button type="button" class="primary full" data-action="checkout">Перейти к оформлению</button>`;
  }
  if (view === 'checkout') {
    body.innerHTML = `<form class="checkout" id="checkout-form">
      <p class="notice">Учебная оплата. Данные карты и реальные деньги не требуются.</p>
      <label>Email для демонстрации <input name="email" type="email" maxlength="120" placeholder="player@example.com" required></label>
      <button class="quiet" type="button" data-action="sample">Использовать тестовый адрес</button>
      <label class="check"><input name="agree" type="checkbox" required> Я оформляю демонстрационный заказ</label>
      <button type="submit" class="primary full">Подтвердить демозаказ · ${money(cartTotals().total)}</button>
      <button type="button" class="secondary" data-action="cart">Назад в корзину</button>
    </form>`;
    body.querySelector('[name=email]').value = checkoutEmail;
  }
  if (view === 'orders' || view === 'success') {
    const orders = view === 'success' ? state.orders.slice(0, 1) : state.orders;
    body.innerHTML = orders.length ? orders.map(order => `<section class="order">
      <h3>${order.id}</h3><p class="muted small">${new Date(order.time).toLocaleString('ru-RU')} · ${money(order.total)} · Демо</p>
      ${order.lines.map(line => `<div class="key-row"><span>${byId[line.id].title}</span><code tabindex="0">${line.key}</code><button type="button" class="secondary" data-action="copy" data-id="${line.key}">Копировать</button></div>`).join('')}</section>`).join('')
      + (view === 'success' ? '<button class="primary" type="button" data-action="orders">Все заказы</button>' : '') : empty('У вас пока нет заказов.');
  }
}

function empty(message) {
  return `<div class="empty"><p>${message}</p><button class="secondary" type="button" data-action="continue">Перейти в каталог</button></div>`;
}

function persist() {
  disk.write(state);
  updateCounters();
}

function changeQuantity(id, amount) {
  const quantity = (state.cart[id] || 0) + amount;
  if (quantity > 5) {
    notify('Можно добавить до пяти ключей одной игры.');
    return;
  }
  if (quantity <= 0) delete state.cart[id];
  else state.cart[id] = quantity;
  if (!Object.keys(state.cart).length) promo = false;
  persist();
}

function focusCartControl(action, id) {
  const available = (name, product) => panel.querySelector('[data-action="' + name + '"][data-id="' + product + '"]:enabled');
  (available(action, id) || available(action === 'plus' ? 'minus' : 'plus', id)
    || panel.querySelector('.cart-row button') || panel.querySelector('[data-action=continue]'))?.focus();
}

function submitOrder() {
  const {entries, total} = cartTotals();
  if (!entries.length) return show('cart');
  const stamp = crypto.randomUUID().slice(0, 8).toUpperCase();
  const lines = entries.flatMap(([id, quantity]) => Array.from({length: quantity}, (_, index) => ({
    id, key: 'DEMO-' + stamp + '-' + id.toUpperCase() + '-' + (index + 1)
  })));
  state.orders.unshift({id: 'KS-' + stamp, time: Date.now(), total, lines});
  state.cart = {};
  promo = false;
  checkoutEmail = '';
  persist();
  show('success');
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const {action, id} = button.dataset;
  switch (action) {
    case 'slide':
      slide = Number(id);
      renderHero(true);
      break;
    case 'prev':
    case 'next':
      slide = (slide + featured.length + (action === 'next' ? 1 : -1)) % featured.length;
      renderHero();
      break;
    case 'genre':
      selectedGenre = id;
      renderCatalog();
      break;
    case 'deals':
      resetFilters();
      $('deals').checked = true;
      $('sort').value = 'discount';
      renderCatalog();
      location.hash = 'catalog';
      break;
    case 'reset':
      resetFilters();
      renderCatalog();
      if (!button.isConnected) $('genres').querySelector('button').focus();
      break;
    case 'product':
      show(action, id, button);
      break;
    case 'favorites':
    case 'orders':
    case 'cart':
    case 'checkout':
      show(action, '', button);
      break;
    case 'favorite':
      if (state.favorites.includes(id)) state.favorites = state.favorites.filter(item => item !== id);
      else state.favorites.push(id);
      persist();
      syncFavorite(id);
      if (view === 'favorites') {
        refreshPanel();
        (panel.querySelector('.heart') || panel.querySelector('[data-action=continue]')).focus();
      }
      break;
    case 'add':
    case 'buy':
      if (action === 'buy' && state.cart[id]) {
        show('cart', '', button);
        break;
      }
      if ((state.cart[id] || 0) >= 5) {
        notify('Можно добавить до пяти ключей одной игры.');
        break;
      }
      changeQuantity(id, 1);
      if (action === 'buy') show('cart', '', button);
      else notify(byId[id].title + ' добавлена в корзину');
      break;
    case 'minus':
    case 'plus':
    case 'remove':
      changeQuantity(id, action === 'plus' ? 1 : action === 'minus' ? -1 : -state.cart[id]);
      refreshPanel();
      focusCartControl(action, id);
      break;
    case 'close':
    case 'continue':
      panel.close();
      if (action === 'continue') {
        invoker = $('catalog-title');
        invoker.tabIndex = -1;
        location.hash = 'catalog';
      }
      break;
    case 'sample':
      panel.querySelector('[name=email]').value = 'player@example.com';
      panel.querySelector('[name=email]').focus();
      break;
    case 'copy':
      try {
        await navigator.clipboard.writeText(id);
        button.textContent = 'Скопировано';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(button.previousElementSibling);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        button.textContent = 'Код выделен';
      }
      break;
  }
});

panel.addEventListener('close', () => {
  view = '';
  (invoker?.isConnected ? invoker : $('cart-count').parentElement).focus();
});
panel.addEventListener('click', event => {
  if (event.target !== panel) return;
  const bounds = panel.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) panel.close();
});
panel.addEventListener('input', event => {
  if (event.target.name === 'email') checkoutEmail = event.target.value;
});
panel.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.id === 'checkout-form') submitOrder();
  if (event.target.id === 'promo-form') {
    const input = event.target.elements.promo;
    const valid = input.value.trim().toUpperCase() === 'KEY10';
    promo = valid;
    refreshPanel();
    const newInput = $('promo-form').elements.promo;
    if (!valid) {
      newInput.value = input.value;
      newInput.setAttribute('aria-invalid', 'true');
      $('promo-message').textContent = 'Не удалось применить промокод. Попробуйте KEY10.';
    }
    newInput.setAttribute('aria-describedby', 'promo-message');
    newInput.focus();
  }
});

$('search-form').addEventListener('submit', event => {
  event.preventDefault();
  location.hash = 'catalog';
});
search.addEventListener('input', renderCatalog);
controls.forEach(control => control.addEventListener('change', renderCatalog));
$('genres').innerHTML = genres.map(genre => `<button type="button" class="chip" data-action="genre" data-id="${genre}">${genre}</button>`).join('');

document.addEventListener('error', event => {
  if (!(event.target instanceof HTMLImageElement) || !event.target.matches('.hero-art, .cover img, .thumb img, .product-art')) return;
  if (event.target.matches('.hero-art') && !event.target.dataset.fallback) {
    event.target.dataset.fallback = 'true';
    event.target.src = artwork(featured[slide]);
  } else {
    event.target.hidden = true;
  }
}, true);

renderHero();
renderOffers();
renderCatalog();
updateCounters();