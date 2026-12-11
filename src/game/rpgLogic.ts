export interface PlayerStats {
  strength: number;
  agility: number;
  vitality: number;
  energy: number;
}

export interface DerivedStats {
  maxHp: number;
  maxFatigue: number;
  maxMagicka: number;
  magickaRegen: number;
  fatigueRegen: number;
  carryWeight: number;
  dodgeChance: number;
  moveSpeedBonus: number;
  attackSpeedMult: number;
  meleeBonus: number;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY?: number;
}

export const RPG_CONFIG = {
  MAX_LEVEL: 300,
  BASE_XP: 50,
  XP_EXPONENT: 1.6,
  STAT_POINTS_PER_LEVEL: 5,
  BASE_HP: 60,
  HP_PER_VITALITY: 6,
  HP_PER_LEVEL: 4,
  BASE_FATIGUE: 50,
  FATIGUE_PER_VITALITY: 5,
  BASE_MAGICKA: 30,
  MAGICKA_PER_ENERGY: 5,
  BASE_CARRY_WEIGHT: 50,
  CARRY_WEIGHT_PER_STRENGTH: 5,
  SELL_PRICE_RATIO: 0.4,
  TOWN_RADIUS: 42,
};

export function xpToNextLevel(level: number): number {
  const clamped = Math.max(1, Math.min(RPG_CONFIG.MAX_LEVEL, Math.floor(level)));
  return Math.floor(RPG_CONFIG.BASE_XP * Math.pow(clamped, RPG_CONFIG.XP_EXPONENT));
}

export function computeDerivedStats(
  stats: PlayerStats,
  level: number,
  totalArmor: number
): DerivedStats & { armor: number } {
  const maxHp =
    RPG_CONFIG.BASE_HP +
    stats.vitality * RPG_CONFIG.HP_PER_VITALITY +
    (level - 1) * RPG_CONFIG.HP_PER_LEVEL;
  const maxFatigue =
    RPG_CONFIG.BASE_FATIGUE + stats.vitality * RPG_CONFIG.FATIGUE_PER_VITALITY;
  const maxMagicka =
    RPG_CONFIG.BASE_MAGICKA + stats.energy * RPG_CONFIG.MAGICKA_PER_ENERGY;
  const magickaRegen = 1.2 + stats.energy * 0.25;
  const fatigueRegen = 6.0 + stats.vitality * 0.4;
  const carryWeight =
    RPG_CONFIG.BASE_CARRY_WEIGHT + stats.strength * RPG_CONFIG.CARRY_WEIGHT_PER_STRENGTH;
  const dodgeChance = Math.min(0.45, Math.max(0, (stats.agility - 5) * 0.008));
  const moveSpeedBonus = 1 + Math.max(0, stats.agility - 10) * 0.012;
  const attackSpeedMult = 1 + Math.max(0, stats.agility - 10) * 0.02;
  const meleeBonus = Math.floor((stats.strength - 10) * 0.8);

  return {
    maxHp,
    maxFatigue,
    maxMagicka,
    magickaRegen,
    fatigueRegen,
    carryWeight,
    dodgeChance,
    moveSpeedBonus,
    attackSpeedMult,
    meleeBonus,
    armor: totalArmor,
  };
}

export function computeSellPrice(baseValue: number): number {
  return Math.max(1, Math.floor(baseValue * RPG_CONFIG.SELL_PRICE_RATIO));
}

export function computeMitigatedDamage(rawDamage: number, armor: number): number {
  const reduction = armor / (armor + 25);
  return Math.max(1, Math.round(rawDamage * (1 - reduction)));
}

export function resolveCircleAABB(
  x: number,
  z: number,
  radius: number,
  box: AABB
): { x: number; z: number; collided: boolean } {
  const closestX = Math.max(box.minX, Math.min(x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) {
    return { x, z, collided: false };
  }
  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const push = radius - dist;
    return {
      x: x + (dx / dist) * push,
      z: z + (dz / dist) * push,
      collided: true,
    };
  }
  const leftPen = Math.abs(x - box.minX);
  const rightPen = Math.abs(box.maxX - x);
  const topPen = Math.abs(z - box.minZ);
  const bottomPen = Math.abs(box.maxZ - z);
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
  if (minPen === leftPen) return { x: box.minX - radius, z, collided: true };
  if (minPen === rightPen) return { x: box.maxX + radius, z, collided: true };
  if (minPen === topPen) return { x, z: box.minZ - radius, collided: true };
  return { x, z: box.maxZ + radius, collided: true };
}

export function isInsideTownWalls(x: number, z: number): boolean {
  return (
    Math.abs(x) <= RPG_CONFIG.TOWN_RADIUS &&
    Math.abs(z) <= RPG_CONFIG.TOWN_RADIUS
  );
}
