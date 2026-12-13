import type { Game, Pending } from "@features/deepdelve/engine/model";

export const emptyPending = (): Pending => ({
  breaks: [],
  ladders: [],
  torches: [],
  holyTorches: [],
  kills: 0,
  salamanders: 0,
  mimics: [],
  drank: 0,
  drankGreater: 0,
  bombs: [],
  dragonFireballs: [],
  starfallMeteors: [],
  wyrm: false,
  feats: {},
  unlocked: [],
});

export const vitals = (g: Game) => ({ hp: Math.round(g.player.hp * 10) / 10, pos: g.player.y * g.W + g.player.x });

export function takePending(g: Game): Pending | null {
  const p = g.pending;
  const now = vitals(g);
  const still = now.hp === g.sent.hp && now.pos === g.sent.pos;
  const quiet = !Object.keys(p.feats).length && !p.unlocked.length;
  if (
    !p.breaks.length &&
    !p.ladders.length &&
    !p.torches.length &&
    !p.holyTorches.length &&
    !p.kills &&
    !p.mimics.length &&
    !p.drank &&
    !p.drankGreater &&
    !p.bombs.length &&
    !p.dragonFireballs.length &&
    !p.starfallMeteors.length &&
    !p.wyrm &&
    quiet &&
    still
  )
    return null;
  g.pending = emptyPending();
  g.sent = now;
  return { ...p, ...now };
}

export function resetPending(g: Game) {
  g.pending = { ...emptyPending(), feats: g.pending.feats, unlocked: g.pending.unlocked };
}

export function feat(g: Game, key: string, n = 1) {
  g.feats[key] = (g.feats[key] ?? 0) + n;
  g.pending.feats[key] = (g.pending.feats[key] ?? 0) + n;
}
