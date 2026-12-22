'use strict';

const rosterConfig = [
  ['Warrior', 'Алёша', 'В', '#c5f474'],
  ['Archer', 'Леголас', 'Л', '#b4d7b2'],
  ['Mage', 'Гендальф', 'М', '#b8b0e8'],
  ['Dwarf', 'Гимли', 'Г', '#e6b684'],
  ['Crossbowman', 'Вильгельм', 'А', '#8ccbd8'],
  ['Demiurge', 'Мерлин', 'Д', '#d2a4c7']
];
const elements = Object.fromEntries([
  'arena',
  'roster',
  'journal',
  'round',
  'alive',
  'status',
  'start',
  'step',
  'reset',
  'speed',
  'event-count'
].map(id => [id, document.getElementById(id)]));
let players = [];
let round = 0;
let events = 0;
let timer = null;
let finished = false;

function addLog(message, isRound = false) {
  if (events === 0) {
    elements.journal.replaceChildren();
  }
  events += 1;
  const entry = document.createElement('li');
  entry.textContent = message;
  if (isRound) {
    entry.className = 'round';
  }
  elements.journal.append(entry);
  if (elements.journal.children.length > 300) {
    elements.journal.firstElementChild.remove();
  }
  elements['event-count'].textContent = `${events} событий`;
  elements.journal.scrollTop = elements.journal.scrollHeight;
}

function pause() {
  if (timer !== null) {
    window.clearInterval(timer);
  }
  timer = null;
  elements.start.textContent = finished ? 'Бой завершён' : 'Продолжить бой';
  if (!finished) {
    elements.status.textContent = round ? 'Бой на паузе' : 'Бой не начат';
  }
}

function render() {
  const alive = players.filter(player => !player.isDead());
  const winner = finished && alive.length === 1 ? alive[0] : null;
  elements.round.textContent = String(round).padStart(2, '0');
  elements.alive.textContent = String(alive.length);
  elements.arena.replaceChildren();
  elements.roster.replaceChildren();
  const minimum = Math.min(0, ...players.map(player => player.position)) - 1;
  const maximum = Math.max(20, ...players.map(player => player.position)) + 1;
  players.forEach((player, index) => {
    const [, name, symbol, color] = rosterConfig[index];
    const token = document.createElement('div');
    token.className = `token${player.isDead() ? ' dead' : ''}`;
    token.style.setProperty('--pos', `${(player.position - minimum) / (maximum - minimum) * 100}%`);
    token.style.setProperty('--color', color);
    // Чередуем три ряда, чтобы уменьшить наложение меток.
    if (!player.isDead()) {
      token.style.bottom = `${26 + index % 3 * 45}px`;
    }
    token.innerHTML = `<span class="token-name">${name}</span><span class="token-marker">${player.isDead() ? '×' : symbol}</span>`;
    elements.arena.append(token);
    const card = document.createElement('article');
    card.className = `hero${player.isDead() ? ' dead' : ''}${player === winner ? ' winner' : ''}`;
    card.style.setProperty('--color', color);
    const durability = Number.isFinite(player.weapon.durability) ? Math.ceil(player.weapon.durability) : '∞';
    card.innerHTML = `<div class="hero-heading"><span class="avatar">${symbol}</span><div><h3>${name}${player === winner ? ' · Победитель' : ''}</h3><span class="hero-description">${player.description}${player.isDead() ? ' · Выбыл' : ''}</span></div><span class="hero-position">поз. ${player.position}</span></div>
      <div class="bar-label"><span>Здоровье</span><b>${Math.ceil(player.life)} / ${player.initLife}</b></div><div class="bar"><div class="bar-fill" style="width:${player.life / player.initLife * 100}%"></div></div>
      <div class="bar-label"><span>Мана</span><b>${Math.ceil(player.magic)} / ${player.initMagic}</b></div><div class="bar mana"><div class="bar-fill" style="width:${player.magic / player.initMagic * 100}%"></div></div>
      <div class="weapon"><span>${player.weapon.name} · урон ${player.weapon.getDamage()}</span><span>прочность ${durability}</span></div>`;
    elements.roster.append(card);
  });
  elements.start.disabled = finished;
  elements.step.disabled = finished || timer !== null;
}

function playRound() {
  if (finished) {
    return;
  }
  round += 1;
  addLog(`РАУНД ${round}`, true);

  for (const player of players) {
    const alive = players.filter(candidate => !candidate.isDead());
    if (alive.length < 2) {
      break;
    }
    if (!player.isDead()) {
      player.turn(alive);
    }
  }

  const alive = players.filter(player => !player.isDead());
  if (alive.length <= 1 || round >= 10000) {
    finished = true;
    pause();
    const message = alive.length === 1 ? `Победитель: ${alive[0].name}` : 'Бой остановлен: победитель не определён';
    elements.status.textContent = message;
    addLog(message, true);
  } else if (timer === null) {
    elements.status.textContent = 'Бой на паузе';
    elements.start.textContent = 'Продолжить бой';
  }
  render();
}

function start() {
  if (finished) {
    return;
  }
  timer = window.setInterval(playRound, Number(elements.speed.value));
  elements.start.textContent = 'Пауза';
  elements.status.textContent = 'Бой идёт';
  render();
}

function reset() {
  pause();
  players = rosterConfig.map(([Type, name], index) => {
    const player = new RPG[Type](index * 4, name);
    player.logger = addLog;
    return player;
  });
  round = 0;
  events = 0;
  finished = false;
  elements.journal.innerHTML = '<li class="empty">Событий пока нет.</li>';
  elements['event-count'].textContent = '0 событий';
  elements.status.textContent = 'Бой не начат';
  elements.start.textContent = 'Начать бой';
  render();
}
elements.start.addEventListener('click', () => {
  if (timer === null) {
    start();
  } else {
    pause();
    render();
  }
});
elements.step.addEventListener('click', playRound);
elements.reset.addEventListener('click', reset);
elements.speed.addEventListener('change', () => {
  if (timer !== null) {
    pause();
    start();
  }
});
reset();
