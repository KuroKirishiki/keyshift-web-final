import { artwork, byId, games, platformUrl } from './catalog.js';
import { mediaFor } from './media.js';

function getPlayer() {
  if (window.Hls) return Promise.resolve(window.Hls);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.light.min.js';
    script.onload = () => resolve(window.Hls);
    script.onerror = reject;
    document.head.append(script);
  });
}

function bindTrailer(source) {
  const button = document.getElementById('trailer-play');
  const video = document.getElementById('game-trailer');
  const status = document.getElementById('trailer-status');
  const fallback = () => {
    button.hidden = true;
    status.textContent = 'Плеер не смог загрузить трейлер. Его можно открыть по ссылке на Steam ниже.';
  };
  video.addEventListener('error', fallback);
  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = 'Загрузка…';
    const play = () => {
      button.hidden = true;
      video.focus();
      video.play().catch(() => { status.textContent = 'Нажмите кнопку воспроизведения в плеере.'; });
    };
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = source;
      play();
      return;
    }
    try {
      const Hls = await getPlayer();
      if (!Hls?.isSupported()) return fallback();
      const player = new Hls({maxMaxBufferLength: 35, capLevelToPlayerSize: true});
      player.on(Hls.Events.MEDIA_ATTACHED, () => player.loadSource(source));
      player.on(Hls.Events.MANIFEST_PARSED, play);
      player.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          player.destroy();
          fallback();
        }
      });
      player.attachMedia(video);
    } catch {
      fallback();
    }
  }, {once: true});
}

function bindGallery(game, images) {
  const gallery = document.getElementById('gallery');
  const dialog = document.getElementById('lightbox');
  const image = document.getElementById('lightbox-image');
  const caption = document.getElementById('lightbox-title');
  let current = 0;
  let trigger;

  function showScreenshot(index) {
    current = (index + images.length) % images.length;
    image.src = images[current].large;
    image.alt = game.title + ' — скриншот ' + (current + 1);
    caption.textContent = 'Скриншот ' + (current + 1) + ' из ' + images.length;
  }

  gallery.addEventListener('click', event => {
    trigger = event.target.closest('[data-screenshot]');
    if (!trigger) return;
    const video = document.getElementById('game-trailer');
    if (!video.paused) video.pause();
    showScreenshot(Number(trigger.dataset.screenshot));
    dialog.showModal();
  });
  const move = event => {
    const arrow = event.target.closest('[data-move]');
    if (arrow) showScreenshot(current + Number(arrow.dataset.move));
  };
  dialog.addEventListener('click', move);
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showScreenshot(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  dialog.addEventListener('close', () => trigger?.focus());
}

export function mountGame({price, card}) {
  const target = document.getElementById('game-page');
  const id = new URLSearchParams(location.search).get('game');
  const game = Object.hasOwn(byId, id) ? byId[id] : null;
  if (!game) {
    target.innerHTML = '<div class="empty"><h1>Игра не найдена</h1><p>Проверьте ссылку или выберите игру в каталоге.</p><a class="primary" href="./#catalog">В каталог</a></div>';
    return;
  }
  document.title = game.title + ' — Keyshift';
  const media = mediaFor(game.app);
  const also = games.filter(item => item.id !== game.id && item.platform === game.platform).slice(0, 4);
  target.innerHTML = `<nav class="crumbs" aria-label="Хлебные крошки"><a href="./#catalog">Каталог</a><a href="${platformUrl(game.platform)}">${game.platform}</a><span aria-current="page">${game.title}</span></nav>
    <section class="game-hero" style="--game-color:${game.color}">
      <img class="game-hero-art" alt="" src="${artwork(game, 'library_hero.jpg')}" fetchpriority="high">
      <div class="game-hero-copy"><p class="eyebrow"><span class="signal"></span> ${game.genre.toLocaleUpperCase('ru')}</p>
        <h1>${game.title}</h1><p>${game.headline}</p>
      </div>
    </section>
    <div class="game-layout">
      <section class="info-panel game-intro" aria-labelledby="game-about-title"><h2 id="game-about-title">Об игре</h2><p>${game.description}</p>
        <a class="text-link" href="#game-media">Трейлер и скриншоты ↓</a></section>
      <section class="info-panel game-buy" aria-labelledby="game-buy-title"><h2 id="game-buy-title">Игровой ключ</h2>
        <dl class="facts"><div><dt>Платформа</dt><dd>${game.platform}</dd></div><div><dt>Регион</dt><dd>${game.region}</dd></div><div><dt>Издание</dt><dd>${/Edition|Cut/.test(game.title) ? 'Как в названии' : 'Стандартное'}</dd></div></dl>
        <div class="price standout">${price(game)}</div>
        <div class="button-row"><button type="button" class="primary game-add" data-action="add" data-id="${game.id}">В корзину</button>
        <button type="button" class="icon" data-action="favorite" data-id="${game.id}" aria-label="Избранное: ${game.title}">♡</button></div>
        <p class="muted small">Демонстрационный ключ</p>
      </section>
    </div>
    <section class="section game-media" id="game-media" aria-labelledby="game-media-title">
      <div class="section-head"><h2 id="game-media-title">Трейлер и скриншоты</h2></div>
      <div class="media-layout">
        <div><h3>Официальный трейлер</h3><div class="trailer-shell">
          <video id="game-trailer" controls playsinline preload="none" poster="${media.screenshots[0].large}" aria-label="Трейлер ${game.title}"></video>
          <button type="button" class="trailer-play" id="trailer-play" aria-label="Воспроизвести трейлер ${game.title}"><span aria-hidden="true">▶</span> Смотреть трейлер</button>
        </div><p class="muted small" id="trailer-status" role="status"></p><a class="text-link small" href="https://store.steampowered.com/app/${game.app}/" target="_blank" rel="noopener noreferrer">Оригинал на странице Steam ↗</a></div>
        <div><h3>Скриншоты</h3><div class="gallery" id="gallery">${media.screenshots.map((shot, index) => `<button type="button" data-screenshot="${index}" aria-label="Открыть скриншот ${index + 1}"><img src="${shot.thumbnail}" alt="" loading="lazy"><span aria-hidden="true">↗</span></button>`).join('')}</div></div>
      </div>
    </section>
    <section class="section" aria-labelledby="also-title"><div class="section-head"><h2 id="also-title">Ещё для ${game.platform}</h2><a class="quiet" href="${platformUrl(game.platform)}">Все игры ↗</a></div><div class="grid">${also.map(item => card(item)).join('')}</div></section>
    <dialog id="lightbox" class="lightbox" aria-labelledby="lightbox-title">
      <div class="panel-top"><h2 id="lightbox-title"></h2><form method="dialog"><button class="icon" aria-label="Закрыть скриншоты">×</button></form></div>
      <img id="lightbox-image" alt=""><div class="lightbox-actions"><button type="button" class="icon" data-move="-1" aria-label="Предыдущий скриншот">‹</button><button type="button" class="icon" data-move="1" aria-label="Следующий скриншот">›</button></div>
    </dialog>`;
  bindTrailer(media.trailer);
  bindGallery(game, media.screenshots);
}