'use strict';

const {
  Warrior,
  Archer,
  Mage,
  Dwarf,
  Crossbowman,
  Demiurge,
  play
} = require('./src/rpg');
const players = [
  new Warrior(0, 'Алёша'),
  new Archer(4, 'Леголас'),
  new Mage(8, 'Гендальф'),
  new Dwarf(12, 'Гимли'),
  new Crossbowman(16, 'Вильгельм'),
  new Demiurge(20, 'Мерлин')
];
play(players, {
  onRound: round => console.log(`\n--- Раунд ${round} ---`)
});
