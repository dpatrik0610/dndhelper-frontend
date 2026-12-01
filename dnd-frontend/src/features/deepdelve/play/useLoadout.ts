import type { MiningConfig, MiningState } from "@features/deepdelve/api/types";
import { placeTorch } from "@features/deepdelve/engine/lighting";
import type { Drink, Game, TorchKind } from "@features/deepdelve/engine/model";
import { noteInput } from "@features/deepdelve/engine/playerEffects";
import { DRINK_KEY } from "@features/deepdelve/play/gameSetup";
import { type RefObject, useCallback, useRef, useState } from "react";

const TORCH_KEY = "deepdelve.torch";

export function useLoadout(
  config: MiningConfig,
  state: MiningState,
  gameRef: RefObject<Game | null>,
  startedRef: RefObject<boolean>,
) {
  const [potions, setPotions] = useState(state.potions);
  const [bombs, setBombs] = useState(state.bombs ?? 0);
  const [greater, setGreater] = useState(state.greaterPotions ?? 0);
  const [drink, setDrink] = useState<Drink>(() =>
    localStorage.getItem(DRINK_KEY) === "greater" ? "greater" : "potion",
  );
  const pickDrink = (d: Drink) => {
    setDrink(d);
    localStorage.setItem(DRINK_KEY, d);
    if (gameRef.current) gameRef.current.drink = d;
  };
  const [torchesLeft, setTorchesLeft] = useState(state.torchStock);
  const [holyTorchesLeft, setHolyTorchesLeft] = useState(state.holyTorchStock ?? 0);
  const canSwitchTorch =
    (state.holyTorchStock ?? 0) > 0 ||
    (config.holyTorchFrom !== undefined && state.deepestDepth >= config.holyTorchFrom);
  const [preferredTorch, setPreferredTorch] = useState<TorchKind>(() =>
    localStorage.getItem(TORCH_KEY) === "holy" ? "holy" : "regular",
  );
  const torch = canSwitchTorch ? preferredTorch : "regular";
  const torchRef = useRef(torch);
  torchRef.current = torch;
  const pickTorch = (kind: TorchKind) => {
    torchRef.current = kind;
    setPreferredTorch(kind);
    localStorage.setItem(TORCH_KEY, kind);
  };
  const plantTorch = useCallback(() => {
    const g = gameRef.current;
    if (g && startedRef.current && !g.camp && !g.fainted && !g.riding) {
      noteInput(g);
      placeTorch(g, torchRef.current);
    }
  }, [gameRef, startedRef]);
  return {
    potions,
    setPotions,
    bombs,
    setBombs,
    greater,
    setGreater,
    drink,
    pickDrink,
    torchesLeft,
    setTorchesLeft,
    holyTorchesLeft,
    setHolyTorchesLeft,
    torch,
    pickTorch,
    canSwitchTorch,
    plantTorch,
  };
}
