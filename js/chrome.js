import { gameUrl, platforms, platformUrl } from './catalog.js';

const icons = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  account: '<circle cx="12" cy="8" r="3.3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  cart: '<path d="M2 3h3l3 12h11l3-9H6M9 20h.01M18 20h.01"/>',
  heart: '<path d="M20.8 5.9a5.3 5.3 0 0 0-7.5 0L12 7.2l-1.3-1.3a5.3 5.3 0 1 0-7.5 7.5l8.8 8 8.8-8a5.3 5.3 0 0 0 0-7.5Z"/>',
  steam: '<circle cx="17.5" cy="6.5" r="4"/><circle cx="7.5" cy="17" r="3.1"/><path d="m10.5 16 7 1-3-7M1.5 15l4 2m4.7-2.8 4.1-5.3"/>',
  xbox: '<circle cx="12" cy="12" r="9"/><path d="M5.2 6.1c4.3 0 10.1 4.7 13.4 12.2M18.8 6.1c-4.3 0-10.1 4.7-13.4 12.2"/>',
  playstation: '<path d="M10 19V4l5 1.8c1.8.7 2.8 1.7 2.8 3.7 0 1.5-.8 2.8-2.5 2.1l-1.8-.6M7.5 14l-4.3 1.6c-1.3.5-.8 1.5.4 1.9l4.3 1.3m6.6-4.2 5.5-.4c1.9.4 2.2 1.4.4 2l-7.3 2.6"/>',
};
export const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const logo = '<img src="./assets/store-icon.svg" alt="" width="32" height="32"><span>KEYSHIFT<span class="dot">.</span></span>';
const current = (value, page) => value === page ? ' aria-current="page"' : '';

export function mountChrome(page) {
  const localCatalog = page === 'catalog';
  document.getElementById('site-header').innerHTML = `<div class="wrap header-inner">
    <a class="logo" href="./" aria-label="Keyshift, главная">${logo}</a>
    <nav class="nav" aria-label="Основное меню">
      <a href="./#catalog">Каталог</a><a href="./#offers">Скидки</a><a href="./about.html"${current('about', page)}>О сайте</a>
    </nav>
    <form class="search" role="search" method="get" action="./" id="search-form">
      <div class="search-icon">${icon('search')}</div><input id="search" name="q" type="search" placeholder="Найти игру" aria-label="Поиск по названию" autocomplete="off">
    </form>
    <div class="header-actions">
      <button type="button" class="icon" data-action="favorites" aria-label="Избранное">${icon('heart')}<span class="counter" id="fav-count" hidden></span></button>
      <a class="icon" href="./account.html" aria-label="Аккаунт"${current('account', page)}>${icon('account')}</a>
      <button type="button" class="icon" data-action="cart" aria-label="Корзина">${icon('cart')}<span class="counter" id="cart-count" hidden></span></button>
    </div>
  </div>
  <div class="platform-strip"><nav class="wrap platform-nav" aria-label="Игровые платформы">
    <a href="./#catalog" data-platform="">Все игры</a>
    ${platforms.map(platform => `<a href="${platformUrl(platform)}" data-platform="${platform}">${icon(platform.toLowerCase())}${platform}</a>`).join('')}
  </nav></div>`;

  document.getElementById('site-footer').innerHTML = `<div class="wrap footer-inner">
    <a class="logo" href="./">${logo}</a><p>Учебная витрина. Цены, оплата и ключи демонстрационные.</p>
    <a href="./about.html">О сайте ↗</a>
  </div>`;
  document.body.insertAdjacentHTML('beforeend', `<dialog id="panel" aria-labelledby="panel-title"><div class="panel-top"><h2 id="panel-title"></h2><button class="icon" type="button" data-action="close" aria-label="Закрыть">×</button></div><div id="panel-content"></div></dialog>
    <div id="toast" class="toast" role="status"></div>`);
  if (!localCatalog) document.getElementById('search-form').addEventListener('submit', event => {
    event.preventDefault();
    const query = document.getElementById('search').value.trim();
    location.href = './?q=' + encodeURIComponent(query) + '#catalog';
  });
}

export function coverLink(game, art, sale = '') {
  return `<a class="cover" href="${gameUrl(game)}" aria-label="Подробнее: ${game.title}" style="--game-color:${game.color}">
    <span class="cover-fallback">${game.title}</span><img alt="" src="${art}" loading="lazy">${sale}</a>`;
}