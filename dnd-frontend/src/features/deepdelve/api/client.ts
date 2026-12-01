import { apiClient } from "@api/apiClient";
import type {
  DigRequest,
  DigResult,
  MiningConfig,
  MiningScore,
  MiningState,
  OreCounts,
  SlotKey,
} from "@features/deepdelve/api/types";

const post = <T>(path: string, body?: unknown, keepalive?: boolean) =>
  apiClient<T>(`/mining/me${path}`, { method: "POST", body, keepalive });

export const getMiningConfig = () => apiClient<MiningConfig>("/mining/config");

export const getMiningState = () => apiClient<MiningState>("/mining/me");

export const descend = (depth: number) => post<MiningState>(`/descend/${depth}`);

export const dig = (req: DigRequest, keepalive?: boolean) => post<DigResult>("/dig", req, keepalive);

export const ascend = () => post<MiningState>("/ascend");

export const faint = () => post<MiningState>("/faint");

export const craftGear = (slot: SlotKey) => post<MiningState>(`/craft/${slot}`);

export const upgradeForge = () => post<MiningState>("/forge");

export const smeltAlloy = (key: string, count: number) => post<MiningState>(`/smelt/${key}/${count}`);

export const buyPet = (key: string) => post<MiningState>(`/pets/${key}`);

export const trade = (item: string) => post<MiningState>(`/trade/${item}`);

export const buyWare = (item: string, count: number) => post<MiningState>(`/buy/${item}/${count}`);

export const churchBuy = (item: string, count = 1) =>
  post<MiningState>(`/church/${item}${count === 1 ? "" : `?count=${count}`}`);

export const reviveDelver = () => post<MiningState>("/revive");

export const recallHome = () => post<MiningState>("/recall");

export const sellOre = (key: string, amount: number) => post<MiningState>(`/sell/${key}/${amount}`);

export const takePile = (take: OreCounts) => post<MiningState>("/pile/take", take);

export const dropOre = (key: string, amount: number) => post<MiningState>(`/drop/${key}/${amount}`);

export const mossSell = (key: string, amount: number) => post<MiningState>(`/moss/sell/${key}/${amount}`);

export const upgradeHouse = () => post<MiningState>("/house");

export const recordFeats = (req: { feats?: Record<string, number>; unlocked?: string[] }) =>
  post<MiningState>("/feats", req);

export const equipGear = (slot: SlotKey, tier: number) => post<MiningState>(`/equip/${slot}/${tier}`);

export const followPet = (key: string | null) => post<MiningState>(`/follow/${key ?? "none"}`);

export const acceptQuest = (id: string) => post<MiningState>(`/quests/${id}/accept`);

export const abandonQuest = (id: string) => post<MiningState>(`/quests/${id}/abandon`);

export const turnInQuest = (id: string) => post<MiningState>(`/quests/${id}/turnin`);

export const claimChristmasGift = (day: number) => post<MiningState>(`/christmas/${day}`);

export const getMiningScoreboard = () => apiClient<MiningScore[]>("/mining/scoreboard");
