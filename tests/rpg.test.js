'use strict';

const {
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
} = require('../src/rpg');

function createPlayer(Type = Player, position = 0, name = 'Игрок') {
  const player = new Type(position, name);
  player.logger = jest.fn();
  return player;
}

afterEach(() => jest.restoreAllMocks());

describe('Оружие', () => {
  test.each([
    [Arm, 'Рука', 1, Infinity, 1],
    [Bow, 'Лук', 10, 200, 3],
    [Sword, 'Меч', 25, 500, 1],
    [Knife, 'Нож', 5, 300, 1],
    [Staff, 'Посох', 8, 300, 2],
    [LongBow, 'Длинный лук', 15, 200, 4],
    [Axe, 'Секира', 27, 800, 1],
    [StormStaff, 'Посох Бури', 10, 300, 3]
  ])('%p имеет заданные характеристики', (Type, name, attack, durability, range) => {
    expect(new Type()).toMatchObject({
      name,
      attack,
      durability,
      initDurability: durability,
      range
    });
  });

  test('наследование усиленного оружия', () => {
    expect(new LongBow()).toBeInstanceOf(Bow);
    expect(new Axe()).toBeInstanceOf(Sword);
    expect(new StormStaff()).toBeInstanceOf(Staff);
  });

  test('пример с луком и точная граница 30%', () => {
    const bow = new Bow();
    bow.takeDamage(140);
    expect(bow.getDamage()).toBe(10);
    bow.takeDamage(1);
    expect(bow.getDamage()).toBe(5);
    bow.takeDamage(1000);
    expect(bow.durability).toBe(0);
    expect(bow.isBroken()).toBe(true);
    expect(bow.getDamage()).toBe(0);
  });

  test('порог износа секиры считается от 800', () => {
    const axe = new Axe();
    axe.takeDamage(560);
    expect(axe.getDamage()).toBe(27);
    axe.takeDamage(1);
    expect(axe.getDamage()).toBe(13.5);
  });

  test('рука не изнашивается', () => {
    const arm = new Arm();
    arm.takeDamage(Infinity);
    expect(arm.durability).toBe(Infinity);
    expect(arm.getDamage()).toBe(1);
    expect(arm.isBroken()).toBe(false);
  });
});

describe('Персонажи', () => {
  test.each([
    [Player, 100, 20, 1, 10, 5, 10, Arm],
    [Warrior, 120, 20, 2, 10, 5, 10, Sword],
    [Archer, 80, 35, 1, 5, 10, 10, Bow],
    [Mage, 70, 100, 1, 5, 8, 10, Staff],
    [Dwarf, 130, 20, 2, 15, 5, 20, Axe],
    [Crossbowman, 85, 35, 1, 8, 20, 15, LongBow],
    [Demiurge, 80, 120, 1, 6, 8, 12, StormStaff]
  ])('%p соответствует таблице', (Type, life, magic, speed, attack, agility, luck, WeaponType) => {
    const player = createPlayer(Type, 7, 'Герой');
    expect(player).toMatchObject({
      life,
      magic,
      speed,
      attack,
      agility,
      luck,
      position: 7,
      name: 'Герой'
    });
    expect(player.weapon).toBeInstanceOf(WeaponType);
  });

  test('улучшенные классы наследуют базовых бойцов', () => {
    expect(createPlayer(Dwarf)).toBeInstanceOf(Warrior);
    expect(createPlayer(Crossbowman)).toBeInstanceOf(Archer);
    expect(createPlayer(Demiurge)).toBeInstanceOf(Mage);
  });

  test('расчёт удачи', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const player = createPlayer();
    expect(player.getLuck()).toBe(0.1);
    Math.random.mockReturnValue(0.99);
    expect(player.getLuck()).toBeCloseTo(1.09);
  });

  test('базовый урон, дальность и защита от нулевой дистанции', () => {
    const player = createPlayer();
    player.getLuck = () => 0.5;
    expect(player.getDamage(1)).toBe(5.5);
    expect(player.getDamage(0.5)).toBe(11);

    for (const distance of [
      0,
      -1,
      2,
      NaN,
      Infinity
    ]) {
      expect(player.getDamage(distance)).toBe(0);
    }
  });

  test('HP не падает ниже нуля', () => {
    const player = createPlayer();
    player.takeDamage(1000);
    expect(player.life).toBe(0);
    expect(player.isDead()).toBe(true);
  });

  test('урон и дальность лучника', () => {
    const archer = createPlayer(Archer);
    archer.getLuck = () => 0.5;
    expect(archer.getDamage(1)).toBe(2.5);
    expect(archer.getDamage(3)).toBe(7.5);
    expect(archer.getDamage(4)).toBe(0);
    expect(archer.getDamage(0)).toBe(0);
  });

  test('воин: строго ниже половины HP, удача строго выше 0.8', () => {
    const player = createPlayer(Warrior);
    player.getLuck = () => 0.9;
    player.life = 60;
    player.takeDamage(1);
    expect(player.life).toBe(59);
    player.takeDamage(5);
    expect([player.life, player.magic]).toEqual([59, 15]);
    player.takeDamage(30);
    expect([player.life, player.magic]).toEqual([59, 0]);
    player.takeDamage(10);
    expect(player.life).toBe(49);
    player.magic = 20;
    player.getLuck = () => 0.8;
    player.takeDamage(10);
    expect([player.life, player.magic]).toEqual([39, 20]);
  });

  test('защита мага и расход маны', () => {
    const mage = createPlayer(Mage);
    const states = [];

    for (const damage of [
      50,
      20,
      10,
      20,
      20,
      10
    ]) {
      mage.takeDamage(damage);
      states.push([mage.life, mage.magic]);
    }

    expect(states).toEqual([
      [45, 88],
      [35, 76],
      [30, 64],
      [20, 52],
      [10, 40],
      [0, 40]
    ]);
  });

  test('порог 50% маны у мага и демиурга', () => {
    const mage = createPlayer(Mage);
    mage.magic = 50;
    mage.takeDamage(10);
    expect([mage.life, mage.magic]).toEqual([60, 50]);
    const demiurge = createPlayer(Demiurge);
    demiurge.magic = 60;
    demiurge.takeDamage(10);
    expect([demiurge.life, demiurge.magic]).toEqual([70, 60]);
  });

  test('гном ослабляет каждый шестой удар', () => {
    const dwarf = createPlayer(Dwarf);
    dwarf.getLuck = () => 0.6;

    for (let hit = 0; hit < 12; hit += 1) {
      dwarf.takeDamage(2);
    }

    expect(dwarf.life).toBe(108);
    expect(dwarf.receivedHits).toBe(12);
  });

  test('при удаче 0.5 шестой удар гнома не ослабляется', () => {
    const dwarf = createPlayer(Dwarf);
    dwarf.getLuck = () => 0.5;

    for (let hit = 0; hit < 6; hit += 1) {
      dwarf.takeDamage(2);
    }

    expect(dwarf.life).toBe(118);
  });

  test('демиург усиливает удар только при мане и удаче выше 0.6', () => {
    const player = createPlayer(Demiurge);
    player.getLuck = () => 0.7;
    expect(player.getDamage(1)).toBeCloseTo(16.8);
    player.magic = 0;
    expect(player.getDamage(1)).toBeCloseTo(11.2);
    player.magic = 120;
    player.getLuck = () => 0.6;
    expect(player.getDamage(1)).toBeCloseTo(9.6);
    expect(player.getDamage(4)).toBe(0);
  });
});

describe('Движение, защита и смена оружия', () => {
  test('пример движения и отрицательное расстояние в move', () => {
    const player = createPlayer(Warrior, 6);
    expect(player.moveLeft(5)).toBe(4);
    expect(player.moveRight(2)).toBe(6);
    expect(player.moveRight(1)).toBe(7);
    expect(player.move(-5)).toBe(5);
    expect(player.move(0)).toBe(5);
  });

  test('строгие пороги блока и уклонения', () => {
    const player = createPlayer(Warrior);
    player.getLuck = () => 0.9;
    expect(player.isAttackBlocked()).toBe(false);
    player.getLuck = () => 0.91;
    expect(player.isAttackBlocked()).toBe(true);
    player.getLuck = () => 0.89;
    expect(player.dodged()).toBe(false);
    player.getLuck = () => 0.90;
    expect(player.dodged()).toBe(true);
  });

  test('блок предшествует уклонению и повреждает только оружие', () => {
    const player = createPlayer(Warrior);
    player.isAttackBlocked = () => true;
    player.dodged = jest.fn(() => true);
    expect(player.takeAttack(50)).toBe('blocked');
    expect([player.life, player.weapon.durability]).toEqual([120, 450]);
    expect(player.dodged).not.toHaveBeenCalled();
  });

  test('уклонение не повреждает ни жизнь, ни оружие', () => {
    const player = createPlayer();
    player.isAttackBlocked = () => false;
    player.dodged = () => true;
    expect(player.takeAttack(10)).toBe('dodged');
    expect(player.life).toBe(100);
  });

  test('попадание, гибель и запрет повторной атаки погибшего', () => {
    const player = createPlayer();
    player.isAttackBlocked = () => false;
    player.dodged = () => false;
    expect(player.takeAttack(200)).toBe('hit');
    expect(player.takeAttack(10)).toBe('dead');
    expect(player.life).toBe(0);
  });

  test.each([
    Warrior,
    Archer,
    Mage,
    Dwarf,
    Crossbowman,
    Demiurge
  ])('%p меняет основное оружие на нож, затем на руку', Type => {
    const player = createPlayer(Type);
    player.weapon.takeDamage(10000);
    expect(player.checkWeapon()).toBeInstanceOf(Knife);
    player.weapon.takeDamage(10000);
    expect(player.checkWeapon()).toBeInstanceOf(Arm);
    player.weapon.takeDamage(10000);
    expect(player.checkWeapon()).toBeInstanceOf(Arm);
  });

  test('сломанное при блоке оружие сразу заменяется', () => {
    const player = createPlayer(Warrior);
    player.isAttackBlocked = () => true;
    player.takeAttack(500);
    expect(player.weapon).toBeInstanceOf(Knife);
    expect(player.life).toBe(120);
  });
});

describe('Атака, порядок хода и завершение боя', () => {
  test('вне дальности нет износа или урона', () => {
    const player = createPlayer(Warrior);
    const enemy = createPlayer(Archer, 2);
    expect(player.tryAttack(enemy)).toBe(false);
    expect(player.weapon.durability).toBe(500);
    expect(enemy.life).toBe(80);
  });

  test('атака в упор один раз наносит двойной урон и отталкивает', () => {
    const player = createPlayer(Warrior, 1);
    const enemy = createPlayer(Player, 1);
    player.getLuck = () => 0.5;
    enemy.isAttackBlocked = () => false;
    enemy.dodged = () => false;
    const receive = jest.spyOn(enemy, 'takeAttack');
    expect(player.tryAttack(enemy)).toBe(true);
    expect(player.weapon.durability).toBe(495);
    expect(enemy.position).toBe(2);
    expect(receive).toHaveBeenCalledTimes(1);
    expect(receive).toHaveBeenCalledWith(35);
    expect(enemy.life).toBe(65);
  });

  test('обычная и дробная дистанции не удваивают удар', () => {
    const player = createPlayer(Warrior, 0);
    const enemy = createPlayer(Player, 0.5);
    player.getLuck = () => 0.5;
    enemy.isAttackBlocked = () => false;
    enemy.dodged = () => false;
    player.tryAttack(enemy);
    expect(enemy.life).toBe(65);
    expect(enemy.position).toBe(0.5);
  });

  test('поломка оружия во время атаки', () => {
    const player = createPlayer(Warrior);
    const enemy = createPlayer(Player, 1);
    player.weapon.durability = 1;
    player.getLuck = () => 0.5;
    enemy.isAttackBlocked = () => false;
    enemy.dodged = () => false;
    player.tryAttack(enemy);
    // После поломки меча остаётся собственная атака воина.
    expect(enemy.life).toBe(95);
    expect(player.weapon).toBeInstanceOf(Knife);
  });

  test('нет атаки себя, отсутствующего или мёртвого', () => {
    const player = createPlayer();
    const enemy = createPlayer();
    expect(player.tryAttack(player)).toBe(false);
    expect(player.tryAttack(null)).toBe(false);
    enemy.takeDamage(100);
    expect(player.tryAttack(enemy)).toBe(false);
    player.takeDamage(100);
    expect(player.tryAttack(createPlayer())).toBe(false);
  });

  test('выбор цели и равное здоровье противников', () => {
    const player = createPlayer();
    const dead = createPlayer();
    dead.life = 0;
    const first = createPlayer();
    const second = createPlayer();
    first.life = second.life = 10;
    expect(player.chooseEnemy([
      player,
      dead,
      first,
      second
    ])).toBe(first);
    expect(player.chooseEnemy([player, dead])).toBeNull();
  });

  test('ход строго выбирает врага, двигается и атакует', () => {
    const player = createPlayer(Warrior, 0);
    const enemy = createPlayer(Player, 4);
    const order = [];
    jest.spyOn(player, 'chooseEnemy').mockImplementation(() => {
      order.push('choose');
      return enemy;
    });
    jest.spyOn(player, 'moveToEnemy').mockImplementation(() => {
      order.push('move');
    });
    jest.spyOn(player, 'tryAttack').mockImplementation(() => {
      order.push('attack');
    });
    expect(player.turn([player, enemy])).toBe(enemy);
    expect(order).toEqual([
      'choose',
      'move',
      'attack'
    ]);
  });

  test('движение к врагу в обе стороны ограничено скоростью', () => {
    const player = createPlayer(Warrior, 0);
    const enemy = createPlayer(Player, 5);
    expect(player.moveToEnemy(enemy)).toBe(2);
    enemy.position = -5;
    expect(player.moveToEnemy(enemy)).toBe(0);
    expect(player.moveToEnemy(null)).toBe(0);
    enemy.life = 0;
    expect(player.moveToEnemy(enemy)).toBe(0);
    expect(player.turn([player])).toBeNull();
    player.life = 0;
    expect(player.turn([player, enemy])).toBeNull();
  });

  test('полный бой возвращает единственного выжившего', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const players = [
      Warrior,
      Archer,
      Mage,
      Dwarf,
      Crossbowman,
      Demiurge
    ].map((Type, index) => createPlayer(Type, index * 3, Type.name));
    const onRound = jest.fn();
    const winner = play(players, {
      onRound
    });
    expect(players.filter(player => !player.isDead())).toEqual([winner]);
    expect(onRound).toHaveBeenCalled();
    expect(winner.life).toBeGreaterThan(0);
    expect(players.every(player => player.life >= 0 && player.magic >= 0)).toBe(true);
  });

  test('погибший до своего хода не атакует', () => {
    const killer = createPlayer(Warrior);
    const victim = createPlayer();
    const third = createPlayer();
    killer.turn = () => {
      victim.life = 0;
      third.life = 0;
    };
    victim.turn = jest.fn();
    expect(play([
      killer,
      victim,
      third
    ])).toBe(killer);
    expect(victim.turn).not.toHaveBeenCalled();
  });

  test('пустой бой и единственный участник', () => {
    expect(play([])).toBeNull();
    const player = createPlayer();
    expect(play([player])).toBe(player);
  });

  test('вывод по умолчанию направлен в консоль', () => {
    const output = jest.spyOn(console, 'log').mockImplementation(() => {});
    new Player(0, 'Герой').log('Раунд');
    expect(output).toHaveBeenCalledWith('Раунд');
  });
});
