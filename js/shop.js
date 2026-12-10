import { byId, money, artwork, gameUrl } from './catalog.js';
import { coverLink, mountChrome } from './chrome.js?v=1.3.0';
import { mountCatalog } from './catalog-view.js?v=1.3.0';
import { mountGame } from './game-page.js?v=1.3.0';
import { storage } from './storage.js';

const $ = id => document.getElementById(id);
const page = document.body.dataset.page;
mountChrome(page);

const base = { favorites: [], cart: {}, orders: [], displayName: '', promo: false };
const isProduct = id => Object.hasOwn(byId, id);
const validCart = cart => cart && typeof cart === 'object' && !Array.isArray(cart)
  && Object.entries(cart).every(([id, quantity]) => isProduct(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 5);
const validOrder = order => order && /^KS-[A-Z0-9-]+$/.test(order.id) && Number.isFinite(order.time)
  && Number.isFinite(order.total) && Array.isArray(order.lines)
  && order.lines.every(line => line && isProduct(line.id) && /^DEMO-[A-Z0-9-]+$/.test(line.key));
const disk = storage('keyshift-shop-v1', base, data =>
  data && Array.isArray(data.favorites) && data.favorites.every(isProduct) && validCart(data.cart)
  && Array.isArray(data.orders) && data.orders.every(validOrder)
  && (data.displayName === undefined || (typeof data.displayName === 'string' && data.displayName.length <= 36))
  && (data.promo === undefined || typeof data.promo === 'boolean'), message => {
  $('storage-note').textContent = message;
  $('storage-note').hidden = false;
});
let state = {...base, ...disk.read()};

const panel = $('panel');
let view = '';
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

function card(game, offer = false) {
  const favorite = state.favorites.includes(game.id);
  const added = Boolean(state.cart[game.id]);
  const sale = offer ? `<span class="sale">−${game.discount}%</span>` : '';
  return `<article class="card ${offer ? 'offer' : ''}">
    ${coverLink(game, artwork(game), sale)}
    <button class="icon heart" type="button" aria-label="Избранное: ${game.title}" aria-pressed="${favorite}" data-action="favorite" data-id="${game.id}">${favorite ? '♥' : '♡'}</button>
    <div class="card-copy"><p class="meta">${game.platform} <span>·</span> ${game.region}</p>
      <h3><a class="title-button" href="${gameUrl(game)}">${game.title}</a></h3>
      <div class="card-bottom"><div class="price">${offer ? `<strong>${money(game.price)}</strong><del>${money(game.old)}</del>` : price(game)}</div>
        <button type="button" class="add" data-action="add" data-id="${game.id}" data-added="${added}" aria-label="${cartLabel(game, added)}">${added ? '✓' : '+'}</button>
      </div>
    </div>
  </article>`;
}

function cartLabel(game, added) {
  return (added ? 'В корзине. Открыть корзину: ' : 'В корзину: ') + game.title;
}

function syncCartButtons() {
  document.querySelectorAll('[data-action=add]').forEach(button => {
    const game = byId[button.dataset.id];
    const added = Boolean(state.cart[game.id]);
    const content = button.classList.contains('game-add') ? (added ? '✓ В корзине' : 'В корзину') : (added ? '✓' : '+');
    if (button.textContent !== content) button.textContent = content;
    button.dataset.added = String(added);
    button.setAttribute('aria-label', cartLabel(game, added));
  });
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
  const discount = state.promo ? Math.round(sum / 10) : 0;
  return { entries, sum, discount, total: sum - discount };
}

function show(name, trigger) {
  const wasOpen = panel.open;
  if (!wasOpen) invoker = trigger || document.activeElement;
  view = name;
  const titles = { favorites: 'Избранное', cart: 'Корзина', checkout: 'Оформление демозаказа', success: 'Демозаказ оформлен' };
  $('panel-title').textContent = titles[name];
  refreshPanel();
  if (!wasOpen) panel.showModal();
  else panel.querySelector('[data-action=close]').focus();
}

function refreshPanel() {
  const body = $('panel-content');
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
      <a class="title-button" href="${gameUrl(byId[id])}">${byId[id].title}<small>${byId[id].platform} · ${byId[id].region}</small></a>
      <div class="quantity"><button aria-label="Уменьшить количество: ${byId[id].title}" type="button" class="secondary" data-action="minus" data-id="${id}" ${quantity === 1 ? 'disabled' : ''}>−</button><span>${quantity}</span><button aria-label="Увеличить количество: ${byId[id].title}" type="button" class="secondary" data-action="plus" data-id="${id}" ${quantity === 5 ? 'disabled' : ''}>+</button></div>
      <strong>${money(byId[id].price * quantity)}</strong><button type="button" class="quiet" data-action="remove" data-id="${id}" aria-label="Удалить: ${byId[id].title}">×</button></div>`).join('')
      + `<form id="promo-form" class="promo"><label>Учебный промокод <input name="promo" placeholder="KEY10" maxlength="24" ${state.promo ? 'value="KEY10"' : ''}></label><button class="secondary">Применить</button></form>
      <p class="muted small" id="promo-message">${state.promo ? 'Промокод KEY10 применён.' : 'Попробуйте KEY10 для скидки 10%.'}</p>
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
  if (view === 'success') {
    body.innerHTML = orderMarkup(state.orders[0]) + '<a href="./account.html#orders" class="primary">Все заказы в аккаунте</a>';
  }
}

function orderMarkup(order) {
  return `<article class="order">
    <h3>${order.id}</h3><p class="muted small">${new Date(order.time).toLocaleString('ru-RU')} · ${money(order.total)} · Демо</p>
    ${order.lines.map(line => `<div class="key-row"><a class="text-link" href="${gameUrl(byId[line.id])}">${byId[line.id].title}</a><code tabindex="0">${line.key}</code><button type="button" class="secondary" data-action="copy" data-id="${line.key}">Копировать</button></div>`).join('')}</article>`;
}

function empty(message) {
  return `<div class="empty"><p>${message}</p><a class="secondary" href="./#catalog" data-action="continue">Перейти в каталог</a></div>`;
}

function renderAccount(previous) {
  if (page !== 'account') return;
  const name = state.displayName || 'Гость Keyshift';
  $('account-welcome').textContent = name;
  $('account-avatar').textContent = Array.from(name)[0].toLocaleUpperCase('ru');
  $('order-total').textContent = state.orders.length;
  $('favorite-total').textContent = state.favorites.length;
  if (!previous || previous.orders !== state.orders.length) {
    $('account-orders').innerHTML = state.orders.length ? state.orders.map(orderMarkup).join('') : empty('У вас пока нет заказов.');
  }
  if (!previous || previous.favorites !== state.favorites.join()) {
    $('account-favorites').innerHTML = state.favorites.length ? state.favorites.map(id => card(byId[id])).join('') : empty('В избранном пока ничего нет.');
  }
}

function accountCounts() {
  return {orders: state.orders.length, favorites: state.favorites.join()};
}

function persist(previous = accountCounts()) {
  const written = disk.write(state);
  updateCounters();
  renderAccount(previous);
  syncCartButtons();
  return written;
}

function changeQuantity(id, amount) {
  const quantity = (state.cart[id] || 0) + amount;
  if (quantity > 5) return;
  if (quantity <= 0) delete state.cart[id];
  else state.cart[id] = quantity;
  if (!Object.keys(state.cart).length) state.promo = false;
  persist();
}

function focusCartControl(action, id) {
  const available = name => panel.querySelector('[data-action="' + name + '"][data-id="' + id + '"]:enabled');
  (available(action) || available(action === 'plus' ? 'minus' : 'plus')
    || panel.querySelector('.cart-row .title-button') || panel.querySelector('.empty a'))?.focus();
}

function submitOrder() {
  const {entries, total} = cartTotals();
  if (!entries.length) return show('cart');
  const stamp = crypto.randomUUID().slice(0, 8).toUpperCase();
  const lines = entries.flatMap(([id, quantity]) => Array.from({length: quantity}, (_, index) => ({
    id, key: 'DEMO-' + stamp + '-' + id.toUpperCase() + '-' + (index + 1)
  })));
  const previous = accountCounts();
  state.orders.unshift({id: 'KS-' + stamp, time: Date.now(), total, lines});
  state.cart = {};
  state.promo = false;
  checkoutEmail = '';
  persist(previous);
  show('success');
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const {action, id} = button.dataset;
  switch (action) {
    case 'favorites':
    case 'cart':
    case 'checkout':
      show(action, button);
      break;
    case 'favorite': {
      const previous = accountCounts();
      if (state.favorites.includes(id)) state.favorites = state.favorites.filter(item => item !== id);
      else state.favorites.push(id);
      persist(previous);
      syncFavorite(id);
      if (view === 'favorites') {
        refreshPanel();
        (panel.querySelector('.heart') || panel.querySelector('.empty a'))?.focus();
      } else if (!button.isConnected) {
        ($('account-favorites').querySelector('.heart') || $('account-favorites').querySelector('.empty a'))?.focus();
      }
      break;
    }
    case 'add':
      if (state.cart[id]) {
        show('cart', button);
        break;
      }
      changeQuantity(id, 1);
      notify(byId[id].title + ' — в корзине');
      break;
    case 'minus':
    case 'plus':
    case 'remove':
      changeQuantity(id, action === 'plus' ? 1 : action === 'minus' ? -1 : -state.cart[id]);
      refreshPanel();
      focusCartControl(action, id);
      break;
    case 'continue':
      if (page === 'catalog' && panel.open) {
        event.preventDefault();
        invoker = $('catalog-title');
        invoker.tabIndex = -1;
        panel.close();
        location.hash = 'catalog';
        $('catalog').scrollIntoView();
      }
      break;
    case 'close':
      panel.close();
      break;
    case 'sample':
      panel.querySelector('[name=email]').value = 'player@example.com';
      checkoutEmail = 'player@example.com';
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
    state.promo = valid;
    persist();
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

document.addEventListener('error', event => {
  if (!(event.target instanceof HTMLImageElement)) return;
  if (event.target.matches('.cover img, .thumb img, .game-hero-art')) event.target.hidden = true;
}, true);

if (page === 'catalog') mountCatalog({card, price});
if (page === 'game') {
  mountGame({card, price});
  document.querySelectorAll('[data-action=favorite]').forEach(button => syncFavorite(button.dataset.id));
}
if (page === 'account') {
  $('profile-name').value = state.displayName;
  renderAccount();
  $('profile-form').addEventListener('submit', event => {
    event.preventDefault();
    state.displayName = $('profile-name').value.trim();
    $('profile-name').value = state.displayName;
    $('profile-status').textContent = persist() ? 'Имя сохранено.' : 'Имя действует до обновления страницы.';
  });
}
function refreshSavedState() {
  const prior = state;
  const previous = accountCounts();
  state = {...base, ...disk.read()};
  updateCounters();
  syncCartButtons();
  new Set([...prior.favorites, ...state.favorites]).forEach(syncFavorite);
  renderAccount(previous);
  if (panel.open && view !== 'checkout' && view !== 'success') refreshPanel();
  if (page === 'account' && document.activeElement !== $('profile-name')) $('profile-name').value = state.displayName;
}
window.addEventListener('pageshow', event => { if (event.persisted) refreshSavedState(); });
window.addEventListener('storage', event => {
  if (!event.key || event.key === 'keyshift-shop-v1') refreshSavedState();
});
updateCounters();
syncCartButtons();