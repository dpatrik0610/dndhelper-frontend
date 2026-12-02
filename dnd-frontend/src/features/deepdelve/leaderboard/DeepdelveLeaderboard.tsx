import { ListSkeleton } from "@components/common/Skeletons";
import { getMiningScoreboard } from "@features/deepdelve/api/client";
import type { MiningScore } from "@features/deepdelve/api/types";
import { forgeArt, homeArt } from "@features/deepdelve/art/buildings/sprites";
import { FORGE_LEVELS } from "@features/deepdelve/art/forge";
import { useGearArt } from "@features/deepdelve/ui/gear/useGearArt";
import { itemName } from "@features/deepdelve/domain/gear";
import { HOUSE_LEVELS } from "@features/deepdelve/art/house";
import { COIN, DIAMOND_GRID } from "@features/deepdelve/art/materials";
import { DIAMOND_ART } from "@features/deepdelve/art/mineTiles";
import { GEAR_SLOTS } from "@features/deepdelve/domain/gear";
import { compact } from "@features/deepdelve/domain/progression";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import { Sprite } from "@features/deepdelve/ui/Sprite";
import scoreboard from "@features/scoreboard/Scoreboard.module.css";
import styles from "./DeepdelveLeaderboard.module.css";
import { Paper, Title, Tooltip } from "@mantine/core";
import { useSignalRConnection } from "@signalr/hooks/useSignalRConnection";
import { useUsername } from "@store/auth/authSelectors";
import { IconPick, IconTrophy } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

const byRenown = (a: MiningScore, b: MiningScore) => b.renown - a.renown;

const clampLevel = (n: number, max: number) => Math.max(1, Math.min(max, n || 1));

function Estate({ house, forge }: { house: number; forge: number }) {
  const h = clampLevel(house, HOUSE_LEVELS.length);
  const f = clampLevel(forge, FORGE_LEVELS.length);
  const houseName = HOUSE_LEVELS[h - 1].name;
  const forgeName = FORGE_LEVELS[f - 1];
  return (
    <figure className={styles.estate}>
      <div className={styles.plot}>
        <RasterPreview art={homeArt(h)} scale={1.5} label={houseName} />
        <RasterPreview art={forgeArt(f)} scale={1.5} label={forgeName} />
      </div>
      <figcaption className={styles.estateCaption}>
        <span>
          {houseName}
          <small>
            Home {h} of {HOUSE_LEVELS.length}
          </small>
        </span>
        <span>
          {forgeName}
          <small>
            Forge {f} of {FORGE_LEVELS.length}
          </small>
        </span>
      </figcaption>
    </figure>
  );
}

export function DeepdelveLeaderboard() {
  const item = useGearArt();
  const me = useUsername();
  const [scores, setScores] = useState<MiningScore[] | null>(null);
  const [failed, setFailed] = useState(false);
  const { connection } = useSignalRConnection();

  useEffect(() => {
    getMiningScoreboard()
      .then(setScores)
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (!connection) return;
    const onScore = (score: MiningScore) =>
      setScores((list) => list && [...list.filter((s) => s.username !== score.username), score].sort(byRenown));
    connection.on("MiningScoreChanged", onScore);
    return () => connection.off("MiningScoreChanged", onScore);
  }, [connection]);

  return (
    <>
      <Paper radius="md" withBorder className={`${scoreboard.panel} ${scoreboard.header}`}>
        <div className={styles.mineHead}>
          <div>
            <Title order={2} className={`narrative-title ${scoreboard.title}`}>
              The Deepdelve
            </Title>
            <p className={scoreboard.lede}>
              Twenty ores, six pieces of gear, ten depths. Every ore you haul up earns renown, and the rarer it is the
              more it counts.
            </p>
          </div>
          <Link to="/mine" className={`glass-btn-primary ${styles.mineBtn}`}>
            <IconPick size={16} /> Enter the mine
          </Link>
        </div>
      </Paper>

      {!failed && !scores ? (
        <ListSkeleton rows={3} />
      ) : (
        <Paper radius="md" withBorder className={scoreboard.panel}>
          {failed ? (
            <div className={scoreboard.state}>Couldn't load the mining scoreboard.</div>
          ) : scores!.length === 0 ? (
            <div className={scoreboard.state}>Nobody has swung a pickaxe yet.</div>
          ) : (
            scores!.map((s, i) => (
              <div key={s.username} className={`${styles.delver} ${s.username === me ? scoreboard.rowMe : ""}`}>
                <div className={scoreboard.rank} data-place={i + 1}>
                  {i + 1}
                </div>
                <div className={styles.delverInfo}>
                  <div className={scoreboard.name}>
                    <span className={scoreboard.nameText}>{s.username}</span>
                    {s.username === me && <span className={scoreboard.you}>You</span>}
                  </div>
                  <div className={styles.renown}>
                    <b>{compact(s.renown)}</b> renown
                  </div>
                  <dl className={styles.stats}>
                    <div>
                      <dt>Deepest</dt>
                      <dd>Depth {s.deepestDepth}</dd>
                    </div>
                    <div>
                      <dt>Ore blocks</dt>
                      <dd>{compact(s.nodesBroken)}</dd>
                    </div>
                    <div>
                      <dt>Coins</dt>
                      <dd>
                        <Sprite grid={COIN} scale={1} />
                        {compact(s.coins ?? 0)}
                      </dd>
                    </div>
                    <div>
                      <dt>Diamonds found</dt>
                      <dd>
                        <MaterialSprite art={DIAMOND_ART ?? DIAMOND_GRID} />
                        {compact(s.diamonds ?? 0)}
                      </dd>
                    </div>
                    <div>
                      <dt>Achievements</dt>
                      <dd>
                        <IconTrophy size={14} aria-hidden />
                        {s.achievements ?? 0}
                      </dd>
                    </div>
                  </dl>
                  <div className={styles.gearRow}>
                    {GEAR_SLOTS.map((slot) => {
                      const tier = s.gear[slot] ?? 0;
                      return (
                        <Tooltip key={slot} label={`${itemName(slot, tier)} · tier ${tier} / 10`} withArrow>
                          <div
                            className={`${scoreboard.catch} ${styles.gear} ${tier >= 10 ? scoreboard.catchGolden : ""}`}
                          >
                            <Sprite grid={item(slot, tier)} scale={1} />
                            <span className={scoreboard.count}>{tier}</span>
                          </div>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
                <Estate house={s.houseLevel} forge={s.forgeLevel} />
              </div>
            ))
          )}
        </Paper>
      )}
    </>
  );
}
