(function expose(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.RPG = api;
  }
})(typeof globalThis === 'undefined' ? this : globalThis, function createRpg() {
  'use strict';

  function checkNonNegative(value, label) {
    if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
      throw new RangeError(`${label}: ожидается неотрицательное число`);
    }
    return value;
  }

  class Weapon {
    constructor(name, attack, durability, range) {
      this.name = name;

      this.attack = checkNonNegative(attack, 'Урон');
      this.durability = checkNonNegative(durability, 'Прочность');
      this.initDurability = durability;
      this.range = checkNonNegative(range, 'Дальность');
    }

    takeDamage(damage) {
      this.durability = Math.max(0, this.durability - checkNonNegative(damage, 'Урон'));
      return this.durability;
    }

    getDamage() {
      if (this.durability <= 0) {
        return 0;
      }
      return this.durability >= this.initDurability * 0.3 ? this.attack : this.attack / 2;
    }

    isBroken() {
      return this.durability <= 0;
    }
  }

  class Arm extends Weapon {
    constructor() {
      super('Рука', 1, Infinity, 1);
    }

    takeDamage(damage) {
      checkNonNegative(damage, 'Урон');
      return this.durability;
    }
  }

  class Bow extends Weapon {
    constructor() {
      super('Лук', 10, 200, 3);
    }
  }

  class Sword extends Weapon {
    constructor() {
      super('Меч', 25, 500, 1);
    }
  }

  class Knife extends Weapon {
    constructor() {
      super('Нож', 5, 300, 1);
    }
  }

  class Staff extends Weapon {
    constructor() {
      super('Посох', 8, 300, 2);
    }
  }

  class LongBow extends Bow {
    constructor() {
      super();
      this.name = 'Длинный лук';
      this.attack = 15;
      this.range = 4;
    }
  }

  class Axe extends Sword {
    constructor() {
      super();
      this.name = 'Секира';
      this.attack = 27;
      this.durability = 800;
      this.initDurability = 800;
    }
  }

  class StormStaff extends Staff {
    constructor() {
      super();
      this.name = 'Посох Бури';
      this.attack = 10;
      this.range = 3;
    }
  }

  class Player {
    constructor(position, name) {
      if (!Number.isFinite(position)) {
        throw new TypeError('Позиция должна быть конечным числом');
      }
      this.life = 100;
      this.magic = 20;

      this.speed = 1;
      this.attack = 10;
      this.agility = 5;
      this.luck = 10;

      this.description = 'Игрок';
      this.weapon = new Arm();
      this.position = position;
      this.name = name;
      this.initLife = this.life;
      this.initMagic = this.magic;
      this.logger = message => console.log(message);
    }

    log(message) {
      this.logger(message);
    }

    getLuck() {
      return (Math.random() * 100 + this.luck) / 100;
    }

    getDamage(distance) {
      if (!Number.isFinite(distance) || distance <= 0 || distance > this.weapon.range) {
        return 0;
      }
      return (this.attack + this.weapon.getDamage()) * this.getLuck() / distance;
    }

    takeDamage(damage) {
      this.life = Math.max(0, this.life - checkNonNegative(damage, 'Урон'));
      return this.life;
    }

    isDead() {
      return this.life <= 0;
    }

    moveLeft(distance) {
      if (!Number.isFinite(distance)) {
        throw new TypeError('Расстояние должно быть конечным числом');
      }
      this.position -= Math.min(Math.abs(distance), this.speed);
      return this.position;
    }

    moveRight(distance) {
      if (!Number.isFinite(distance)) {
        throw new TypeError('Расстояние должно быть конечным числом');
      }
      this.position += Math.min(Math.abs(distance), this.speed);
      return this.position;
    }

    move(distance) {
      return distance < 0 ? this.moveLeft(distance) : this.moveRight(distance);
    }

    isAttackBlocked() {
      return this.getLuck() > (100 - this.luck) / 100;
    }

    dodged() {
      return this.getLuck() > (100 - this.agility - this.speed * 3) / 100;
    }

    takeAttack(damage) {
      checkNonNegative(damage, 'Урон');
      if (this.isDead()) {
        return 'dead';
      }
      this.checkWeapon();
      if (this.isAttackBlocked()) {
        this.weapon.takeDamage(damage);
        this.log(`${this.name}: блок оружием «${this.weapon.name}»`);
        this.checkWeapon();
        return 'blocked';
      }
      if (this.dodged()) {
        this.log(`${this.name}: уклонение`);
        return 'dodged';
      }
      const previousLife = this.life;
      this.takeDamage(damage);
      this.log(`${this.name}: потеря ${Number((previousLife - this.life).toFixed(2))} HP, осталось ${Number(this.life.toFixed(2))}`);
      if (this.isDead()) {
        this.log(`${this.name}: выбывает из боя`);
      }
      return 'hit';
    }

    checkWeapon() {
      if (this.weapon.isBroken()) {
        const oldWeapon = this.weapon.name;
        this.weapon = this.weapon instanceof Knife || this.weapon instanceof Arm ? new Arm() : new Knife();
        this.log(`${this.name}: «${oldWeapon}» сломано, новое оружие — ${this.weapon.name}`);
      }
      return this.weapon;
    }

    tryAttack(enemy) {
      if (!enemy || enemy === this || this.isDead() || enemy.isDead()) {
        return false;
      }
      this.checkWeapon();
      const samePosition = this.position === enemy.position;
      // На одной позиции считаем расстояние равным 1, чтобы не делить на ноль.
      const distance = samePosition ? 1 : Math.abs(this.position - enemy.position);
      if (distance > this.weapon.range) {
        this.log(`${this.name}: противник вне досягаемости`);
        return false;
      }
      this.weapon.takeDamage(10 * this.getLuck());
      const damage = this.getDamage(distance) * (samePosition ? 2 : 1);
      if (samePosition) {
        enemy.position += 1;
      }
      this.log(`${this.name} атакует ${enemy.name}${samePosition ? ' в упор: двойной урон и отталкивание' : ''}`);
      enemy.takeAttack(damage);
      this.checkWeapon();
      return true;
    }

    chooseEnemy(players) {
      let enemy = null;

      for (const candidate of players) {
        if (candidate === this || candidate.isDead()) {
          continue;
        }
        if (!enemy || candidate.life < enemy.life) {
          enemy = candidate;
        }
      }

      return enemy;
    }

    moveToEnemy(enemy) {
      if (!enemy || this.isDead() || enemy.isDead()) {
        return this.position;
      }
      const previousPosition = this.position;
      this.move(enemy.position - this.position);
      if (this.position !== previousPosition) {
        this.log(`${this.name}: движение ${previousPosition} → ${this.position}`);
      }
      return this.position;
    }

    turn(players) {
      if (this.isDead()) {
        return null;
      }
      const enemy = this.chooseEnemy(players);
      if (!enemy) {
        return null;
      }
      this.moveToEnemy(enemy);
      this.tryAttack(enemy);
      return enemy;
    }
  }

  class Warrior extends Player {
    constructor(position, name) {
      super(position, name);
      this.life = 120;
      this.initLife = this.life;
      this.speed = 2;
      this.description = 'Воин';
      this.weapon = new Sword();
    }

    takeDamage(damage) {
      checkNonNegative(damage, 'Урон');
      if (this.life < this.initLife / 2 && this.magic > 0 && this.getLuck() > 0.8) {
        this.magic = Math.max(0, this.magic - damage);
        this.log(`${this.name}: мана поглощает удар`);
        return this.life;
      }
      return super.takeDamage(damage);
    }
  }

  class Archer extends Player {
    constructor(position, name) {
      super(position, name);
      this.life = 80;
      this.initLife = this.life;
      this.magic = 35;
      this.initMagic = this.magic;
      this.attack = 5;
      this.agility = 10;
      this.description = 'Лучник';
      this.weapon = new Bow();
    }

    getDamage(distance) {
      if (!Number.isFinite(distance) || distance <= 0 || distance > this.weapon.range) {
        return 0;
      }
      return (this.attack + this.weapon.getDamage()) * this.getLuck() * distance / this.weapon.range;
    }
  }

  class Mage extends Player {
    constructor(position, name) {
      super(position, name);
      this.life = 70;
      this.initLife = this.life;
      this.magic = 100;
      this.initMagic = this.magic;
      this.attack = 5;
      this.agility = 8;
      this.description = 'Маг';
      this.weapon = new Staff();
    }

    takeDamage(damage) {
      checkNonNegative(damage, 'Урон');
      if (this.magic > this.initMagic / 2) {
        this.magic = Math.max(0, this.magic - 12);
        return super.takeDamage(damage / 2);
      }
      return super.takeDamage(damage);
    }
  }

  class Dwarf extends Warrior {
    constructor(position, name) {
      super(position, name);
      this.life = 130;
      this.initLife = this.life;
      this.attack = 15;
      this.luck = 20;
      this.description = 'Гном';
      this.weapon = new Axe();
      this.receivedHits = 0;
    }

    takeDamage(damage) {
      checkNonNegative(damage, 'Урон');
      this.receivedHits += 1;
      if (this.receivedHits % 6 === 0 && this.getLuck() > 0.5) {
        this.log(`${this.name}: шестой удар ослаблен вдвое`);
        damage /= 2;
      }
      return super.takeDamage(damage);
    }
  }

  class Crossbowman extends Archer {
    constructor(position, name) {
      super(position, name);
      this.life = 85;
      this.initLife = this.life;
      this.attack = 8;
      this.agility = 20;
      this.luck = 15;
      this.description = 'Арбалетчик';
      this.weapon = new LongBow();
    }
  }

  class Demiurge extends Mage {
    constructor(position, name) {
      super(position, name);
      this.life = 80;
      this.initLife = this.life;
      this.magic = 120;
      this.initMagic = this.magic;
      this.attack = 6;
      this.luck = 12;
      this.description = 'Демиург';
      this.weapon = new StormStaff();
    }

    getDamage(distance) {
      const damage = super.getDamage(distance);
      return this.magic > 0 && damage > 0 && this.getLuck() > 0.6 ? damage * 1.5 : damage;
    }
  }

  function play(players, options = {}) {
    const maxRounds = options.maxRounds === undefined ? 10000 : options.maxRounds;
    if (!Array.isArray(players) || players.some(player => !(player instanceof Player))) {
      throw new TypeError('Для боя нужен массив персонажей Player');
    }
    if (new Set(players).size !== players.length) {
      throw new TypeError('Игроки не должны повторяться');
    }
    if (!Number.isInteger(maxRounds) || maxRounds < 1) {
      throw new RangeError('maxRounds должен быть положительным целым');
    }
    let alive = players.filter(player => !player.isDead());
    let rounds = 0;

    while (alive.length > 1) {
      if (rounds >= maxRounds) {
        throw new Error('Лимит раундов исчерпан: победитель не определён');
      }
      rounds += 1;
      if (options.onRound) {
        options.onRound(rounds, alive.slice());
      }
      // Игрок мог погибнуть до своего хода.

      for (const player of alive) {
        if (player.isDead()) {
          continue;
        }
        const currentPlayers = alive.filter(candidate => !candidate.isDead());
        if (currentPlayers.length <= 1) {
          break;
        }
        player.turn(currentPlayers);
      }

      alive = alive.filter(player => !player.isDead());
    }

    const winner = alive[0] || null;
    if (winner) {
      winner.log(`Победитель: ${winner.name} (${winner.description})`);
    }
    return winner;
  }
  return {
    Weapon,
    Arm,
    Bow,
    Sword,
    Knife,
    Staff,
    LongBow,
    Axe,
    StormStaff,
    Player,
    Warrior,
    Archer,
    Mage,
    Dwarf,
    Crossbowman,
    Demiurge,
    play
  };
});
