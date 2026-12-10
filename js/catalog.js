const dataset = [
  ['cyberpunk',1091500,'Cyberpunk 2077','Steam','Global','Открытый мир',1499,2999,'Найт-Сити ждёт','Станьте наёмником в городе будущего и выберите, кому можно доверять.','#a89123'],
  ['elden-ring',1245620,'Elden Ring','Steam','Европа','Ролевая',2499,3999,'Станьте повелителем Элдена','Исследуйте Междуземье, соберите свой билд и бросьте вызов полубогам.','#726137'],
  ['red-dead',1174180,'Red Dead Redemption 2','Xbox','Европа','Открытый мир',1299,2999,'Последний путь на Запад','История Артура Моргана и банды Ван дер Линде на закате эпохи Дикого Запада.','#a23320'],
  ['hades',1145360,'Hades','Steam','Global','Инди',699,1199,'Выберитесь из подземного мира','Загрей бросает вызов своему отцу и ищет путь из царства мёртвых.','#76394d'],
  ['metro',412020,'Metro Exodus','Steam','Global','Шутер',499,1799,'Дальше московского метро','Отправляйтесь на «Авроре» через постапокалиптическую Россию.','#71664f'],
  ['silksong',1030300,'Hollow Knight: Silksong','Steam','Global','Инди',1199,1499,'Восхождение в Фарлум','Хорнет исследует незнакомое королевство и сражается с его обитателями.','#545273'],
  ['god-of-war',1593500,'God of War','PlayStation','Европа','Экшен',1999,2999,'Дорога через девять миров','Кратос и Атрей отправляются в путешествие по миру скандинавских мифов.','#506f77'],
  ['doom',782330,'DOOM Eternal','Xbox','Global','Шутер',799,1999,'Сражайтесь за Землю','Быстрый шутер с перестрелками на аренах и постоянно меняющимся арсеналом.','#9e5125'],
  ['hollow-knight',367520,'Hollow Knight','Steam','Global','Инди',399,699,'Под руинами Халлоунеста','Спуститесь в заброшенное королевство и откройте его тайны.','#343f83'],
  ['control',870780,'Control Ultimate Edition','PlayStation','Европа','Экшен',1099,2199,'Войти в Старейший дом','Джесси Фейден разгадывает тайны бюро и управляет сверхъестественными силами.','#923948'],
  ['disco',632470,'Disco Elysium','Steam','Global','Ролевая',529,1599,'Расследование в Ревашоле','Детективная ролевая игра, где каждое решение меняет ход расследования.','#716745'],
  ['subnautica',264710,'Subnautica','Xbox','Global','Выживание',999,999,'Погружение в неизвестность','Исследуйте океан на чужой планете, добывайте ресурсы и стройте подводные базы.','#207391']
];

export const games = dataset.map(([id, app, title, platform, region, genre, price, old, headline, description, color]) => ({
  id, app, title, platform, region, genre, price, old, headline, description, color,
  discount: Math.round(100 * (old - price) / old)
}));
export const byId = Object.fromEntries(games.map(game => [game.id, game]));
export const featured = games.slice(0, 5);
export const genres = ['Все', ...new Set(games.map(game => game.genre))];
export const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';

export function artwork(game, file = 'header.jpg') {
  return 'https://cdn.cloudflare.steamstatic.com/steam/apps/' + game.app + '/' + file;
}