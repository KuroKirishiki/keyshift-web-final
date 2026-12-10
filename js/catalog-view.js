import { artwork, featured, games, gameUrl, genres, platforms } from './catalog.js';
import { icon } from './chrome.js';
import { mediaFor } from './media.js';

export function mountCatalog({card, price}) {
  const $ = id => document.getElementById(id);
  const search = $('search');
  const platform = $('platform');
  const region = $('region');
  const sort = $('sort');
  const deals = $('deals');
  const order = { low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, discount: (a, b) => b.discount - a.discount };
  let selectedGenre = 'Все';
  let slide = 0;
  const shelfNames = {Steam: 'Ключи для ПК', Xbox: 'Игры для Xbox', PlayStation: 'Игры для PlayStation'};

  function renderHero() {
    const game = featured[slide];
    const fallback = mediaFor(game.app).screenshots[0].large;
    $('hero').innerHTML = `<div class="hero-copy">
        <p class="eyebrow"><span class="signal"></span> В ЦЕНТРЕ ВНИМАНИЯ</p>
        <h1>${game.title}</h1>
        <div class="hero-meta"><span>${game.platform}</span><span>${game.genre}</span></div>
        <p class="hero-desc">${game.headline}. <span>${game.description}</span></p>
        <div class="hero-buy"><div class="price">${price(game)}</div>
          <a class="primary" href="${gameUrl(game)}">Смотреть игру <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <div class="hero-media" style="--game-color:${game.color}">
        <img class="hero-art" alt="" src="${artwork(game, 'library_hero.jpg')}" data-fallback="${fallback}" fetchpriority="high">
        <span class="hero-index" aria-hidden="true">${String(slide + 1).padStart(2, '0')} / ${String(featured.length).padStart(2, '0')}</span>
      </div>`;
    $('thumbs').querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.id) === slide));
    });
  }

  const searchable = value => value.toLocaleLowerCase('ru').replace(/[’']/g, '');

  function renderCatalog() {
    const query = searchable(search.value.trim());
    const filtered = games.filter(game => (selectedGenre === 'Все' || game.genre === selectedGenre)
      && (!platform.value || game.platform === platform.value) && (!region.value || game.region === region.value)
      && (!deals.checked || game.discount > 0) && searchable(game.title).includes(query));
    if (order[sort.value]) filtered.sort(order[sort.value]);
    $('catalog-title').textContent = platform.value ? 'Игры для ' + platform.value : 'Каталог игр';
    $('result-count').textContent = 'Найдено: ' + filtered.length;
    $('products').innerHTML = filtered.length ? filtered.map(game => card(game)).join('')
      : '<div class="empty"><p>По заданным фильтрам игр нет.</p><button class="secondary" type="button" data-catalog="reset">Сбросить фильтры</button></div>';
    $('genres').querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === selectedGenre)));
    document.querySelectorAll('.platform-nav [data-platform]').forEach(link => {
      if (link.dataset.platform === platform.value) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function resetFilters() {
    search.value = '';
    selectedGenre = 'Все';
    platform.value = '';
    region.value = '';
    sort.value = 'popular';
    deals.checked = false;
  }

  function readUrl() {
    const query = new URLSearchParams(location.search);
    const requested = query.get('platform');
    platform.value = platforms.includes(requested) ? requested : '';
    search.value = query.get('q') || '';
  }

  function writeFilterUrl(push = false) {
    const url = new URL(location.href);
    if (platform.value) url.searchParams.set('platform', platform.value);
    else url.searchParams.delete('platform');
    if (search.value.trim()) url.searchParams.set('q', search.value.trim());
    else url.searchParams.delete('q');
    if (push) url.hash = 'catalog';
    if (url.href !== location.href) history[push ? 'pushState' : 'replaceState'](null, '', url);
  }

  function goToCatalog() {
    writeFilterUrl(true);
    $('catalog').scrollIntoView();
  }

  readUrl();
  $('genres').innerHTML = genres.map(genre => `<button type="button" class="chip" data-catalog="genre" data-id="${genre}">${genre}</button>`).join('');
  $('platform-shelf').innerHTML = platforms.map(name => `<a href="./?platform=${name}#catalog" data-platform="${name}" class="platform-tile ${name.toLowerCase()}">${icon(name.toLowerCase())}<span><strong>${name}</strong><small>${shelfNames[name]}</small></span><i aria-hidden="true">↗</i></a>`).join('');
  $('offers-list').innerHTML = [...games].sort((a, b) => b.discount - a.discount).slice(0, 4).map(game => card(game, true)).join('');
  $('thumbs').innerHTML = featured.map((game, index) => `<button type="button" class="thumb" data-catalog="slide" data-id="${index}" aria-label="${game.title}" style="--game-color:${game.color}"><img alt="" src="${artwork(game)}"><span>${game.title}</span></button>`).join('');
  renderHero();
  renderCatalog();

  document.addEventListener('click', event => {
    const platformLink = event.target.closest('[data-platform]');
    if (platformLink && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      resetFilters();
      platform.value = platformLink.dataset.platform;
      renderCatalog();
      goToCatalog();
      return;
    }
    const button = event.target.closest('[data-catalog]');
    if (!button) return;
    const {catalog, id} = button.dataset;
    switch (catalog) {
      case 'slide':
        slide = Number(id);
        renderHero();
        break;
      case 'prev':
      case 'next':
        slide = (slide + featured.length + (catalog === 'next' ? 1 : -1)) % featured.length;
        renderHero();
        break;
      case 'genre':
        selectedGenre = id;
        renderCatalog();
        break;
      case 'deals':
        resetFilters();
        deals.checked = true;
        sort.value = 'discount';
        renderCatalog();
        goToCatalog();
        break;
      case 'reset':
        resetFilters();
        renderCatalog();
        writeFilterUrl();
        if (!button.isConnected) $('genres').querySelector('button').focus();
        break;
    }
  });
  document.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement && event.target.matches('.hero-art')) {
      if (!event.target.dataset.fallback) event.target.hidden = true;
      else {
        event.target.src = event.target.dataset.fallback;
        delete event.target.dataset.fallback;
      }
    }
  }, true);
  $('search-form').addEventListener('submit', event => {
    event.preventDefault();
    goToCatalog();
  });
  search.addEventListener('input', () => { renderCatalog(); writeFilterUrl(); });
  [platform, region, sort, deals].forEach(control => control.addEventListener('change', () => {
    renderCatalog();
    if (control === platform) writeFilterUrl();
  }));
  window.addEventListener('popstate', () => {
    resetFilters();
    readUrl();
    renderCatalog();
  });
  if (location.hash === '#catalog') $('catalog').scrollIntoView({behavior: 'instant'});
}