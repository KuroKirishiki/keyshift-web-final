import { storage } from './storage.js';

const palettes = {
  voltage: {name: 'Вольтаж', colors: ['#171c19', '#f3f6eb', '#caff47', '#171d0c']},
  ultraviolet: {name: 'Ультрафиолет', colors: ['#100d1b', '#faf6ff', '#c3a9ff', '#1e1039']},
  sunset: {name: 'Закат', colors: ['#fff0dd', '#30201c', '#9c3425', '#ffffff']}
};
const fonts = {
  golos: {name: 'Golos Text', stack: '"Golos Text", Arial, sans-serif'},
  plex: {name: 'IBM Plex Mono', stack: '"IBM Plex Mono", Consolas, monospace'}
};
const layouts = {signal: 'Сигнал с края', center: 'В фокусе'};
const brief = {
  audience: 'Игроки на ПК и консолях, которые сравнивают цены и условия активации.',
  goal: 'Помочь найти подходящую игру и быстро разобраться с получением ключа.',
  character: 'Энергичный, прямой, технологичный.'
};
const defaults = {
  name: 'Keyshift', slogan: 'Твой ключ к новой игре', paletteId: 'voltage', fontId: 'golos',
  fontSize: 32, fontWeight: 700, layoutId: 'signal', previewText: 'Следующая игра — твой выбор.'
};

const form = document.getElementById('brand-form');
const result = document.getElementById('result');
const status = document.getElementById('brand-status');
const resetStatus = document.getElementById('reset-status');
const copy = [...document.querySelectorAll('[data-copy]')];
const field = name => form.elements.namedItem(name);
const validText = (text, max) => typeof text === 'string' && text.length <= max;

function announce(message) {
  status.textContent = message;
  status.hidden = !message;
}

const disk = storage('keyshift-brandbook-v1', defaults, data => data
  && validText(data.name, 52) && validText(data.slogan, 105) && validText(data.previewText, 160)
  && Object.hasOwn(palettes, data.paletteId) && Object.hasOwn(fonts, data.fontId) && Object.hasOwn(layouts, data.layoutId)
  && Number.isInteger(data.fontSize) && data.fontSize >= 20 && data.fontSize <= 52
  && [400, 600, 700].includes(data.fontWeight), announce);
const keys = Object.keys(defaults);
const saved = disk.read();
let state = Object.fromEntries(keys.map(key => [key, saved[key]]));

function swatches(colors) {
  return colors.slice(0, 3).map(color => `<span class="swatch" style="--swatch:${color}"></span>`).join('');
}

document.getElementById('palettes').innerHTML = Object.entries(palettes).map(([id, palette]) =>
  `<label class="choice"><input type="radio" name="paletteId" value="${id}"><span>${palette.name}</span><span class="swatch-row" aria-hidden="true">${swatches(palette.colors)}</span></label>`
).join('');

const variableNames = ['--sample-bg', '--sample-text', '--sample-accent', '--sample-ink'];

function fillForm() {
  for (const key of keys) field(key).value = state[key];
}

function render() {
  const palette = palettes[state.paletteId];
  const font = fonts[state.fontId];
  const values = {
    ...brief, name: state.name.trim() || 'Название бренда', slogan: state.slogan.trim() || 'Слоган бренда',
    palette: palette.name, type: font.name + ' · ' + state.fontSize + ' px · ' + state.fontWeight,
    layout: layouts[state.layoutId],
    sample: state.previewText || state.slogan || 'Пример текста'
  };
  copy.forEach(element => { element.textContent = values[element.dataset.copy]; });
  variableNames.forEach((variable, index) => {
    form.style.setProperty(variable, palette.colors[index]);
    result.style.setProperty(variable, palette.colors[index]);
  });
  for (const element of [form, result]) {
    element.style.setProperty('--sample-font', font.stack);
    element.style.setProperty('--sample-size', state.fontSize + 'px');
    element.style.setProperty('--sample-weight', state.fontWeight);
  }
  result.dataset.layout = state.layoutId;
  document.getElementById('font-output').textContent = state.fontSize + ' px';
  document.getElementById('type-sample').textContent = values.sample;
  document.getElementById('active-colors').innerHTML = palette.colors
    .map((color, index) => `<span><i class="swatch" style="--swatch:${color}"></i>${['Фон', 'Текст', 'Акцент', 'Текст на акценте'][index]} ${color}</span>`).join('');
  for (const key of ['name', 'slogan']) {
    const invalid = !state[key].trim();
    field(key).setCustomValidity(invalid ? document.getElementById(key + '-error').textContent : '');
    field(key).setAttribute('aria-invalid', String(invalid));
    document.getElementById(key + '-error').hidden = !invalid;
  }
}

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', ({target}) => {
  const {name, value} = target;
  if (!Object.hasOwn(defaults, name)) return;
  state[name] = typeof defaults[name] === 'number' ? Number(value) : value;
  resetStatus.textContent = '';
  if (disk.write(state)) announce('');
  render();
});
document.getElementById('reset-brand').addEventListener('click', () => {
  state = structuredClone(defaults);
  fillForm();
  render();
  const saved = disk.write(state);
  if (saved) announce('');
  resetStatus.textContent = saved
    ? 'Демонстрационные настройки восстановлены.'
    : 'Демоверсия восстановлена до обновления страницы. Хранилище недоступно.';
});
document.getElementById('print').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  await document.fonts.ready;
  window.print();
});

fillForm();
render();
