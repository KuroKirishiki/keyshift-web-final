import { artwork, featured, games, gameUrl, genres, platforms, platformUrl } from './catalog.js';
import { platformLogo } from './chrome.js?v=1.3.0';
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

  function renderHero() {
    const game = featured[slide];
    const fallback = mediaFor(game.app).screenshots[0].large;
    $('hero').innerHTML = `<div class="hero-copy">
        <p class="spotlight-label">В центре внимания</p>
        <h1>${game.title}</h1>
        <div class="hero-meta"><span>${game.platform}</span><span>${game.genre}</span></div>
        <p class="hero-desc">${game.headline}. <span>${game.description}</span></p>
        <div class="hero-buy"><div class="price">${price(game)}</div>
          <a class="primary" href="${gameUrl(game)}">Смотреть игру <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <div class="hero-media" style="--game-color:${game.color}">
        <img class="hero-art" alt="" src="${artwork(game, 'library_hero.jpg')}" data-fallback="${fallback}" fetchpriority="high">
      </div>`;
    $('thumbs').querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.id) === slide));
    });
  }

  function selectSlide(index, focus = false) {
    if (slide !== index) {
      slide = index;
      renderHero();
    }
    if (focus) $('thumbs').children[index].focus();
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
  const counts = new Intl.PluralRules('ru');
  const forms = {one: 'игра', few: 'игры', many: 'игр', other: 'игр'};
  $('platform-shelf').innerHTML = platforms.map(name => {
    const count = games.filter(game => game.platform === name).length;
    return `<a href="${platformUrl(name)}" data-platform="${name}" class="platform-tile">${platformLogo(name)}<span><strong>${name}</strong><small>${count} ${forms[counts.select(count)]}</small></span></a>`;
  }).join('');
  $('offers-list').innerHTML = [...games].sort((a, b) => b.discount - a.discount).slice(0, 4).map(game => card(game, true)).join('');
  $('thumbs').innerHTML = featured.map((game, index) => `<button type="button" class="thumb" data-catalog="slide" data-id="${index}" aria-label="${game.title}" style="--game-color:${game.color}"><img alt="" src="${artwork(game)}"><span>${game.title}</span></button>`).join('');
  renderHero();
  renderCatalog();

  $('thumbs').addEventListener('keydown', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const index = Number(button.dataset.id);
    const last = featured.length - 1;
    const keys = {ArrowLeft: (index + last) % featured.length, ArrowRight: (index + 1) % featured.length, Home: 0, End: last};
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    selectSlide(keys[event.key], true);
  });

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
        selectSlide(Number(id));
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