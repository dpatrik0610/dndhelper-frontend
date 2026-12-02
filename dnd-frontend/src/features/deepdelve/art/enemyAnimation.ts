import type { Monster } from "@features/deepdelve/engine/model";
import { ELEMENTAL_KIND, isWyrm } from "@features/deepdelve/engine/monsterKinds";

type EnemyPose = 0 | 1 | 2 | 3;
const FLIGHT_FRAMES = [0, 1, 0, 2] as const;

export function enemyPose(monster: Monster, now: number, animationTime: number, calm: boolean): EnemyPose {
  const { kind, id } = monster;
  if (monster.leaving || monster.stunUntil > now) return 0;
  if (
    monster.grappled ||
    monster.windupUntil > now ||
    monster.lungeUntil > now ||
    monster.throwAt > now ||
    monster.breathUntil > now ||
    monster.slamAt > now
  ) return 3;
  if (calm || (isWyrm(monster) && !monster.awake)) return 0;
  if (kind === 5 || kind === ELEMENTAL_KIND || isWyrm(monster)) {
    return FLIGHT_FRAMES[Math.floor((animationTime + id * 67) / 140) % FLIGHT_FRAMES.length];
  }
  if (monster.t < monster.dur) return Math.floor((monster.t / monster.dur) * 4) % 2 === 0 ? 1 : 2;
  return 0;
}

export function wormFrame(animationTime: number, segment: number, calm: boolean): EnemyPose {
  return calm ? 0 : FLIGHT_FRAMES[(Math.floor(animationTime / 110) + segment) % FLIGHT_FRAMES.length];
}
