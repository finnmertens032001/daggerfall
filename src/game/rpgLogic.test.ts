import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RPG_CONFIG,
  xpToNextLevel,
  computeDerivedStats,
  computeSellPrice,
  computeMitigatedDamage,
  resolveCircleAABB,
  isInsideTownWalls,
} from './rpgLogic';

test('xp curve increases monotonically and hits level 300 cap', () => {
  assert.equal(xpToNextLevel(1), 50);
  const lvl2 = xpToNextLevel(2);
  const lvl10 = xpToNextLevel(10);
  const lvl100 = xpToNextLevel(100);
  const lvl300 = xpToNextLevel(300);
  assert.ok(lvl2 > 50);
  assert.ok(lvl10 > lvl2);
  assert.ok(lvl100 > lvl10);
  assert.ok(lvl300 > lvl100);
  assert.equal(xpToNextLevel(450), lvl300);
});

test('derived stats scale from base 10 attributes and level', () => {
  const base = computeDerivedStats(
    { strength: 10, agility: 10, vitality: 10, energy: 10 },
    1,
    0
  );
  assert.equal(base.maxHp, 120);
  assert.equal(base.maxFatigue, 100);
  assert.equal(base.maxMagicka, 80);
  assert.equal(base.carryWeight, 100);
  assert.equal(base.meleeBonus, 0);

  const buffed = computeDerivedStats(
    { strength: 20, agility: 15, vitality: 14, energy: 12 },
    3,
    18
  );
  assert.ok(buffed.maxHp > base.maxHp);
  assert.ok(buffed.carryWeight > base.carryWeight);
  assert.ok(buffed.meleeBonus > base.meleeBonus);
  assert.ok(buffed.dodgeChance > base.dodgeChance);
  assert.equal(buffed.armor, 18);
});

test('shop sell price uses 40% ratio with minimum 1 gold', () => {
  assert.equal(computeSellPrice(100), 40);
  assert.equal(computeSellPrice(25), 10);
  assert.equal(computeSellPrice(1), 1);
});

test('armor mitigation reduces damage smoothly and never drops below 1', () => {
  assert.equal(computeMitigatedDamage(20, 0), 20);
  assert.equal(computeMitigatedDamage(20, 25), 10);
  assert.equal(computeMitigatedDamage(1, 500), 1);
});

test('circle vs AABB collision pushes player out of walls', () => {
  const wall = { minX: -2, maxX: 2, minZ: -2, maxZ: 2 };
  const outside = resolveCircleAABB(5, 0, 0.5, wall);
  assert.equal(outside.collided, false);

  const hit = resolveCircleAABB(2.2, 0, 0.5, wall);
  assert.equal(hit.collided, true);
  assert.ok(hit.x >= 2.49);
});

test('town safe zone matches town wall bounds', () => {
  assert.equal(isInsideTownWalls(0, 0), true);
  assert.equal(isInsideTownWalls(RPG_CONFIG.TOWN_RADIUS, 0), true);
  assert.equal(isInsideTownWalls(RPG_CONFIG.TOWN_RADIUS + 5, 0), false);
});
