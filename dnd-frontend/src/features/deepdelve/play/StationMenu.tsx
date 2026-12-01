import { compact } from "@features/deepdelve/domain/progression";
import type { Station } from "@features/deepdelve/engine/model";
import type { MiningTripSession } from "@features/deepdelve/play/useMiningTrip";
import { ChurchMenu } from "@features/deepdelve/ui/menu/ChurchMenu";
import { ForgeMenu } from "@features/deepdelve/ui/menu/ForgeMenu";
import { HouseMenu } from "@features/deepdelve/ui/menu/HouseMenu";
import { LiftMenu } from "@features/deepdelve/ui/menu/LiftMenu";
import { MarketMenu } from "@features/deepdelve/ui/menu/MarketMenu";
import { PetMenu } from "@features/deepdelve/ui/menu/PetMenu";
import { SmithMenu } from "@features/deepdelve/ui/menu/SmithMenu";
import { TraderMenu } from "@features/deepdelve/ui/menu/TraderMenu";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { ShipMenu } from "@features/deepdelve/ui/Quests";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

const MENU_TITLES: Record<Exclude<Station, "christmas">, [string, string]> = {
  lift: [
    "The lift",
    "Old Wick works the bell. Choose a depth or press its number key. Each trip starts in a new shaft.",
  ],
  forge: ["The forge", "Smelt ore into alloy bars, or rebuild the forge to burn hot enough for harder metals."],
  smith: ["Thora's Smithy", "Thora Anvilsong turns your ore and alloy bars into better gear."],
  market: ["Hesk Saltpenny's Market", "Sell ore to Hesk and stock up on torches and draughts."],
  shop: ["Pip Tinkerwhistle's Menagerie", "One friend follows you down at a time."],
  house: ["Home", "Rest here or put some coin toward a better house on Saltbell Isle."],
  church: [
    "Saltbell Chapel",
    "Sister Maren keeps a candle lit for every delver below and sells supplies for the mine.",
  ],
  ship: [
    "The Obsidian Gale",
    "Captain Morg pays well for ore, alloy bars and monster hunts, as long as you beat the clock.",
  ],
  trader: ["Moss, the wandering peddler", "He'll be gone by the next trip."],
};

const TALK: Record<Station, string> = {
  lift: "Call the lift",
  christmas: "Open calendar",
  forge: "Use the forge",
  smith: "Talk to Thora",
  market: "Talk to Hesk",
  shop: "Visit Pip",
  house: "Go inside",
  church: "Talk to Sister Maren",
  ship: "Talk to Captain Morg",
  trader: "Talk to Moss",
};

const CAMP_MENUS = {
  lift: LiftMenu,
  forge: ForgeMenu,
  smith: SmithMenu,
  market: MarketMenu,
  shop: PetMenu,
  house: HouseMenu,
  church: ChurchMenu,
  ship: ShipMenu,
  trader: null,
} satisfies Record<Exclude<Station, "christmas">, React.ComponentType<MenuProps> | null>;

interface StationMenuProps extends MenuProps {
  session: Pick<
    MiningTripSession,
    "busy" | "finish" | "mossWares" | "onMossSell" | "onTrade" | "report" | "satchel" | "trip"
  >;
  near: Station | null;
  opened: Station | null;
  setOpened: (station: Station | null) => void;
  openChristmas: () => void;
  carried: number;
  potions: number;
  torchesLeft: number;
  holyTorchesLeft: number;
}

export function StationMenu({
  config,
  state,
  onState,
  session,
  near,
  opened,
  setOpened,
  openChristmas,
  carried,
  potions,
  torchesLeft,
  holyTorchesLeft,
}: StationMenuProps) {
  const { busy, finish, mossWares, onMossSell, onTrade, report, satchel, trip } = session;
  if (!near || (report && !trip)) return null;
  if (!(trip && near === "lift") && opened !== near) {
    return (
      <button
        type="button"
        className={`glass-btn-primary ${styles.talkBtn}`}
        aria-label={near === "christmas" ? "Open the Christmas calendar" : undefined}
        aria-haspopup={near === "christmas" ? "dialog" : undefined}
        onClick={() => (near === "christmas" ? openChristmas() : setOpened(near))}
      >
        <kbd>E</kbd> {TALK[near]}
      </button>
    );
  }
  if (near === "christmas") return null;
  const [title, description] = MENU_TITLES[near];
  const CampMenu = CAMP_MENUS[near];
  return (
    <section className={styles.menu} aria-label={title}>
      {trip && near === "trader" ? (
        <>
          <div className={styles.menuHead}>
            <h2 className={styles.h2}>{title}</h2>
            <span className={styles.dim}>{description} Press E or walk away to close.</span>
          </div>
          <TraderMenu
            config={config}
            state={{
              ...state,
              potions,
              torchStock: torchesLeft,
              holyTorchStock: holyTorchesLeft,
              trip: trip && { ...trip, wares: mossWares ?? trip.wares },
            }}
            satchel={satchel}
            onTrade={onTrade}
            onSell={onMossSell}
          />
        </>
      ) : trip ? (
        <div className={styles.liftUp}>
          <div>
            <h2 className={styles.h2}>The lift</h2>
            <p className={styles.dim}>
              {carried ? `Ride up and bank ${compact(carried)} ore.` : "Ride up to camp. Your satchel is empty."} Or
              press a depth's number key to bank and ride straight down there.
            </p>
          </div>
          <button
            type="button"
            className={`glass-btn-primary ${styles.actBtn}`}
            disabled={busy}
            onClick={() => void finish(false)}
          >
            Ride the lift up (E)
          </button>
        </div>
      ) : (
        <>
          <div className={styles.menuHead}>
            <h2 className={styles.h2}>{title}</h2>
            <span className={styles.dim}>{description} Press E or walk away to close.</span>
          </div>
          {CampMenu && <CampMenu config={config} state={state} onState={onState} />}
        </>
      )}
    </section>
  );
}
