import { createPetActor } from "@features/deepdelve/engine/actors";
import type { MiningConfig, MiningState } from "@features/deepdelve/api/types";
import { GEAR_SLOTS, SETS } from "@features/deepdelve/domain/gear";
import { tiersOf } from "@features/deepdelve/domain/progression";
import { impact } from "@features/deepdelve/engine/feedback";
import type { Game } from "@features/deepdelve/engine/model";
import { blessed, BLESSING_KEYS, setBlessings } from "@features/deepdelve/engine/playerEffects";
import { T } from "@features/deepdelve/engine/tiles";
import { petSetup } from "@features/deepdelve/play/gameSetup";
import { type RefObject, useEffect } from "react";

export function useCampState(gameRef: RefObject<Game | null>, config: MiningConfig, state: MiningState) {
  useEffect(() => {
    const g = gameRef.current;
    if (!g) return;
    const fresh = BLESSING_KEYS.find((key) => !!state.blessings?.[key] && !blessed(g, key));
    setBlessings(g, state.blessings);
    if (fresh) {
      const colors = { shield: "#9ad8ff", regen: "#ff9fc6", glow: "#ffe795", christmas: "#bce5b2" };
      const { x, y } = g.player;
      impact(g, (x + 0.5) * T, (y + 1) * T - 1, "forge", 18, colors[fresh]);
    }
  }, [gameRef, state.blessings]);

  useEffect(() => {
    const g = gameRef.current;
    if (!g?.camp) return;
    const tiers = tiersOf(state);
    const improved = Math.max(0, ...GEAR_SLOTS.map((slot) => (tiers[slot] > g.tiers[slot] ? tiers[slot] : 0)));
    const complete = state.stats.setBonus > 0 && state.stats.setBonus !== g.stats.setBonus;
    if (improved || complete || state.forgeLevel > g.forgeLevel) {
      const set = SETS[complete ? state.stats.setBonus : improved];
      const { x, y } = g.player;
      impact(
        g,
        (x + 0.5) * T,
        (y + 1) * T - 1,
        "forge",
        complete ? 29 : 14 + improved,
        set.accent ?? set.gem ?? set.base,
      );
    }
    g.tiers = tiers;
    g.stats = state.stats;
    g.forgeLevel = state.forgeLevel;
    g.houseLevel = state.houseLevel;
    g.firebolt = state.firebolt;
    g.fireball = !!state.fireball;
    g.potions = state.potions;
    g.bombs = state.bombs ?? 0;
    g.greater = state.greaterPotions ?? 0;
    g.player.hp = state.stats.maxHp;
    if ((g.pet?.key ?? null) !== state.pet) {
      g.pet = petSetup(config, state.pet);
      g.petActor = createPetActor(g.pet, g.player.x, g.player.y);
    }
  }, [config, gameRef, state]);
}
