import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router";
import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  CloseButton,
  CopyButton,
  Group,
  Indicator,
  Loader,
  Menu,
  Modal,
  Stack,
  Tabs,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowLeft,
  IconAperture,
  IconCheck,
  IconCopy,
  IconChevronDown,
  IconListNumbers,
  IconMessageCircle,
  IconMusic,
  IconEye,
  IconEyeOff,
  IconPlayerTrackNext,
  IconSettings,
} from "@tabler/icons-react";
import { useCurrentUserId } from "@store/auth/authSelectors";
import { useCampaignStore } from "@store/campaign/campaignStore";
import { useCanDriveMusic } from "@store/campaign/campaignSelectors";
import { useMusicStore } from "@store/music/musicStore";
import { useChatStore } from "@store/chat/chatStore";
import { useChatHub } from "@features/chat/chatHub";
import { initiativeOrder, useDmView, useTabletopStore } from "@store/tabletop/tabletopStore";
import { useIsMobile } from "@hooks/useIsMobile";
import { Board } from "./board/Board";
import { TabletopLobby } from "./TabletopLobby";
import { DiceBubble } from "./DiceBubble";
import { TableEffects } from "./TableEffects";
import { SearchButton } from "@components/search/GlobalSearch";
import { JoinCombat } from "./JoinCombat";
import { Toolbar } from "./Toolbar";
import { TOOLS } from "./tools";
import { InitiativePanel } from "./panels/InitiativePanel";
import { InventoryButton } from "./panels/InventoryModal";
import { NotesButton } from "./panels/NotesModal";
import { ChatPanel } from "./panels/ChatPanel";
import { LogPanel } from "./panels/LogPanel";
import { MonsterPanel, MonsterPanelButton } from "./panels/MonsterPanel";
import { TokenEditor } from "./panels/TokenEditor";
import { TokenDialogs } from "./panels/TokenDialogs";
import { TokenMenu } from "./panels/TokenMenu";
import { SettingsDrawer } from "./SettingsDrawer";
import { TokenImageViewer, TokenProfileModal } from "./TokenProfileModal";
import { resolveImageUrl, tabletop, useTabletopHub } from "./useTabletopHub";

const BardifyPage = lazy(() => import("@features/bardify/BardifyPage"));
import "./tabletop.css";

export default function TabletopPage() {
  const { code } = useParams();
  const joinCode = code?.trim().toUpperCase();
  useTabletopHub(joinCode);
  if (!joinCode) return <TabletopLobby />;
  return <TabletopSession key={joinCode} />;
}

function TabletopSession() {
  const session = useTabletopStore((s) => s.session);
  const joinError = useTabletopStore((s) => s.joinError);
  const setJoinError = useTabletopStore((s) => s.setJoinError);
  const [assetsReady, setAssetsReady] = useState(false);
  const markAssetsReady = useCallback(() => setAssetsReady(true), []);

  useEffect(() => {
    if (assetsReady || joinError) return;
    const timeout = window.setTimeout(() => {
      setJoinError(session
        ? "The table didn't finish loading. Go back to the lobby and try again."
        : "Couldn't connect to the table. Check your connection and try again.");
    }, 20_000);
    return () => window.clearTimeout(timeout);
  }, [assetsReady, joinError, session, setJoinError]);

  return (
    <>
      {joinError ? <Splash error={joinError} /> : session ? <TableView onBoardReady={markAssetsReady} /> : null}
      {!joinError && <TabletopPreloader ready={assetsReady} />}
    </>
  );
}

function Splash({ error }: { error: string | null }) {
  const navigate = useNavigate();
  if (!error) return null;
  return (
    <div className="tt-root tt-center">
      <Stack align="center" gap="sm" className="tt-glass tt-card">
        <Title order={4}>Couldn't join the table</Title>
        <Text c="dimmed" ta="center">
          {error}
        </Text>
        <Button variant="light" onClick={() => navigate("/table")}>
          Back to lobby
        </Button>
      </Stack>
    </div>
  );
}

function TableView({ onBoardReady }: { onBoardReady: () => void }) {
  const isMobile = useIsMobile();
  const [sideOpen, setSideOpen] = useState(!isMobile);
  const [chatOpen, setChatOpen] = useState(false);
  const [initiativeWidth, setInitiativeWidth] = useState(360);
  const isDm = useTabletopStore((s) => s.session!.isDm);
  const dmView = useDmView();
  const campaignId = useTabletopStore((s) => s.session!.campaignId);
  const chatUnread = useChatStore((s) => s.unread);
  const hasSnapshot = useTabletopStore((s) => !!s.snapshot);
  const visitCampaign = useCampaignStore((s) => s.visit);
  const selectedCampaignId = useCampaignStore((s) => s.selectedId);
  // Here the chat lives in the side panel; the floating chat stays off on the table.
  useChatHub(campaignId);
  useEffect(() => {
    if (selectedCampaignId !== campaignId) void visitCampaign(campaignId);
  }, [campaignId, selectedCampaignId, visitCampaign]);
  useEffect(() => {
    if (hasSnapshot) onBoardReady();
  }, [hasSnapshot, onBoardReady]);
  useShortcuts(dmView);

  return (
    <div className={`tt-root${sideOpen ? " side-open" : ""}`} style={{ "--tt-initiative-w": `${initiativeWidth}px`, "--tt-side-w": `${initiativeWidth}px` } as CSSProperties}>
      <Board />
      <TopBar sideOpen={sideOpen} chatOpen={chatOpen} onToggleSide={() => setSideOpen((o) => !o)} onToggleChat={() => setChatOpen((o) => !o)} />
      <TableEffects />
      <Toolbar />
      {sideOpen && (
        <aside className="tt-initiative-window tt-glass">
          <InitiativePanel />
          <button type="button" className="tt-initiative-resize" aria-label={`Resize initiative panel, ${initiativeWidth} pixels`} onPointerDown={(event) => {
            const startX = event.clientX;
            const startWidth = initiativeWidth;
            event.currentTarget.setPointerCapture(event.pointerId);
            const move = (e: globalThis.PointerEvent) => setInitiativeWidth(Math.max(280, Math.min(560, startWidth + startX - e.clientX)));
            const stop = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", stop); };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", stop, { once: true });
            window.addEventListener("pointercancel", stop, { once: true });
          }} onKeyDown={(event) => {
            if (event.key === "ArrowLeft") setInitiativeWidth((width) => Math.min(560, width + 16));
            if (event.key === "ArrowRight") setInitiativeWidth((width) => Math.max(280, width - 16));
          }} />
        </aside>
      )}
      {chatOpen && (
        <ChatWindow onClose={() => setChatOpen(false)}>
          <Tabs defaultValue="chat" className="tt-chat-tabs" keepMounted={false}>
            <Tabs.List grow>
              <Tabs.Tab value="chat" leftSection={<IconMessageCircle size={14} />}>
                <Indicator inline processing disabled={!chatUnread} size={7} offset={-3} color="red">
                  Chat
                </Indicator>
              </Tabs.Tab>
              <Tabs.Tab value="log" leftSection={<IconListNumbers size={14} />}>Log</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="chat" className="tt-tab-panel">
              <ChatPanel />
            </Tabs.Panel>
            <Tabs.Panel value="log" className="tt-tab-panel"><LogPanel /></Tabs.Panel>
          </Tabs>
        </ChatWindow>
      )}
      <TurnBar />
      <ConnectionBanner />
      {dmView && <MonsterPanel />}
      <DiceBubble />
      {isDm && <SettingsDrawer />}
      {isDm && <TokenEditor />}
      <TokenMenu />
      {isDm && <TokenDialogs />}
      <TokenProfileModal />
      <TokenImageViewer />
    </div>
  );
}

function TabletopPreloader({ ready }: { ready: boolean }) {
  const navigate = useNavigate();
  const startedAt = useRef(performance.now());
  const [leaving, setLeaving] = useState(false);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!ready) return;
    const minimumWait = Math.max(0, 1600 - (performance.now() - startedAt.current));
    const fade = window.setTimeout(() => setLeaving(true), minimumWait);
    return () => window.clearTimeout(fade);
  }, [ready]);
  useEffect(() => {
    if (!leaving) return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900;
    const hide = window.setTimeout(() => setVisible(false), duration + 100);
    return () => window.clearTimeout(hide);
  }, [leaving]);
  if (!visible) return null;
  return (
    <div className={`tt-preloader${leaving ? " is-leaving" : ""}`} aria-busy={!leaving} onTransitionEnd={(event) => {
      if (event.target === event.currentTarget && event.propertyName === "opacity") setVisible(false);
    }}>
      <Tooltip label="Back to table lobby" position="right">
        <ActionIcon className="tt-preloader-back" variant="subtle" color="gray" onClick={() => navigate("/table")} aria-label="Back to table lobby">
          <IconArrowLeft size={19} />
        </ActionIcon>
      </Tooltip>
      <div className="tt-preloader-grid" aria-hidden="true" />
      <div className="tt-preloader-content">
        <div className="tt-preloader-mark" aria-hidden="true">
          <span className="tt-preloader-orbit-path orbit-path-a"><i className="tt-preloader-orbit" /></span>
          <span className="tt-preloader-orbit-path orbit-path-b"><i className="tt-preloader-orbit" /></span>
          <IconAperture className="tt-preloader-icon" size={42} stroke={1.3} />
        </div>
        <Title order={1} className="tt-preloader-title">Loading Virtual Tabletop</Title>
        <div className="tt-preloader-progress" role="progressbar" aria-label="Loading tabletop" aria-valuemin={0} aria-valuemax={100} aria-valuetext="Preparing the table"><span /></div>
        <div className="tt-preloader-status" aria-hidden="true"><i /><i /><i /></div>
      </div>
    </div>
  );
}

/** The current-turn token, unless it's on the DM layer and the viewer gets the player picture. */
function useCurrentToken() {
  const dmView = useDmView();
  const current = useTabletopStore((s) => s.snapshot!.tokens.find((t) => t.id === s.snapshot!.turn.currentTokenId));
  return current && (dmView || current.layer !== "Dm") ? current : undefined;
}

function TopBar({ sideOpen, chatOpen, onToggleSide, onToggleChat }: { sideOpen: boolean; chatOpen: boolean; onToggleSide: () => void; onToggleChat: () => void }) {
  const navigate = useNavigate();
  const session = useTabletopStore((s) => s.session!);
  const connected = useTabletopStore((s) => s.connected);
  const chatUnread = useChatStore((s) => s.unread);
  const turn = useTabletopStore((s) => s.snapshot!.turn);
  const playerView = useTabletopStore((s) => s.playerView);
  const set = useTabletopStore((s) => s.set);
  const encounter = useTabletopStore((s) => s.snapshot!.encounter);
  const me = useCurrentUserId() ?? "";
  // A player who owns no token on this table can watch, roll and draw, but has nothing to move.
  const spectating = useTabletopStore(
    (s) => !s.session?.isDm && !s.snapshot?.tokens.some((t) => t.layer !== "Dm" && t.ownerIds.includes(me))
  );

  return (
    <div className="tt-topbar">
      <Group gap="xs" className="tt-glass tt-pillbar" wrap="nowrap">
        <Tooltip label="Leave table">
          <ActionIcon variant="subtle" color="gray" onClick={() => navigate("/table")} aria-label="Leave table">
            <IconArrowLeft size={18} />
          </ActionIcon>
        </Tooltip>
        <Text fw={700} truncate maw={220} className="tt-hide-mobile">
          {session.campaignName}
        </Text>
        <Tooltip label={connected ? "Connected" : "Reconnecting…"}>
          <span className={`tt-dot${connected ? " on" : ""}`} />
        </Tooltip>
        <CopyButton value={session.joinCode}>
          {({ copied, copy }) => (
            <Tooltip label={copied ? "Copied" : "Copy room code"}>
              <Button
                size="compact-sm"
                variant="subtle"
                color="gray"
                onClick={copy}
                rightSection={copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                className="tt-code tt-hide-mobile"
              >
                {session.joinCode}
              </Button>
            </Tooltip>
          )}
        </CopyButton>
        {(encounter || !turn.active) && (
          <Badge variant="light" color="gray">
            {encounter ? encounter.name : "Exploring"}
          </Badge>
        )}
        {spectating && (
          <Tooltip
            multiline
            w={260}
            label="None of your characters are on this table, so there's nothing for you to move. Ask the DM to add your character to the campaign and place it on the map."
          >
            <Badge variant="light" color="blue" leftSection={<IconEye size={12} />}>
              Spectating
            </Badge>
          </Tooltip>
        )}
      </Group>

      <Group gap="xs" className={`tt-glass tt-pillbar${playerView ? " player-view" : ""}`} wrap="nowrap">
        <SearchButton />
        <MusicButton />
        <InventoryButton />
        <NotesButton />
        {session.isDm && (
          <Tooltip label={playerView ? "Back to DM view" : "See what players see"}>
            <ActionIcon
              variant={playerView ? "filled" : "subtle"}
              color={playerView ? "violet" : "gray"}
              onClick={() =>
                // Players have no fog brush, so the preview drops it too.
                set({ playerView: !playerView, ...(!playerView && useTabletopStore.getState().tool === "fog" ? { tool: "select" as const } : {}) })
              }
              aria-label="Player view"
              aria-pressed={playerView}
            >
              {playerView ? <IconEyeOff size={18} /> : <IconEye size={18} />}
            </ActionIcon>
          </Tooltip>
        )}
        {session.isDm && !playerView && <MonsterPanelButton />}
        {session.isDm && (
          <Tooltip label="Table settings">
            <ActionIcon
              variant="subtle"
              color="gray"
              onClick={() => useTabletopStore.getState().set({ settingsOpen: true })}
              aria-label="Table settings"
            >
              <IconSettings size={18} />
            </ActionIcon>
          </Tooltip>
        )}
        <Tooltip label={chatOpen ? "Close chat and log" : "Open chat and log"}>
          <Indicator processing disabled={chatOpen || !chatUnread} size={7} offset={5} color="red">
            <ActionIcon variant={chatOpen ? "light" : "subtle"} color={chatOpen ? "violet" : "gray"} onClick={onToggleChat} aria-label="Toggle chat and log" aria-pressed={chatOpen}>
              <IconMessageCircle size={18} />
            </ActionIcon>
          </Indicator>
        </Tooltip>
        <Tooltip label={sideOpen ? "Hide initiative" : "Show initiative"}>
          <ActionIcon variant="subtle" color="gray" onClick={onToggleSide} aria-label="Toggle initiative panel" aria-pressed={sideOpen}>
            <IconListNumbers size={18} />
          </ActionIcon>
        </Tooltip>
      </Group>
    </div>
  );
}

function ChatWindow({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    const rect = event.currentTarget.parentElement!.getBoundingClientRect();
    drag.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  return (
    <section className="tt-chat-window tt-glass" style={position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : undefined}>
      <header className="tt-chat-window-head" onPointerDown={onPointerDown} onPointerMove={(event) => {
        if (!drag.current) return;
        const root = event.currentTarget.closest(".tt-root")!.getBoundingClientRect();
        const panel = event.currentTarget.closest(".tt-chat-window")!;
        setPosition({ x: Math.max(0, Math.min(root.width - panel.clientWidth, event.clientX - root.left - drag.current.x)), y: Math.max(0, Math.min(root.height - panel.clientHeight, event.clientY - root.top - drag.current.y)) });
      }} onPointerUp={() => { drag.current = null; }}>
        <Text fw={700} size="sm">Chat &amp; log</Text>
        <CloseButton size="sm" onClick={onClose} aria-label="Close chat and log" />
      </header>
      {children}
    </section>
  );
}

function MusicButton() {
  const canDrive = useCanDriveMusic();
  const playing = useMusicStore((s) => !!s.state && ((s.state.playing && !!s.state.track) || !!s.state.ambience));
  const playerExpanded = useMusicStore((s) => s.playerExpanded);
  const setPlayerExpanded = useMusicStore((s) => s.setPlayerExpanded);
  const setListening = useMusicStore((s) => s.setListening);
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  return (
    <>
      <Group gap={0} wrap="nowrap">
        <Tooltip label={playerExpanded ? "Fold music player" : "Open music player"}>
          <ActionIcon
            variant={playing || playerExpanded ? "light" : "subtle"}
            color={playing || playerExpanded ? "violet" : "gray"}
            onClick={() => {
              if (playerExpanded) setPlayerExpanded(false);
              else {
                setListening(true);
                setPlayerExpanded(true);
              }
            }}
            aria-label={playerExpanded ? "Fold music player" : "Open music player"}
            aria-pressed={playerExpanded}
          >
            <IconMusic size={18} />
          </ActionIcon>
        </Tooltip>
        {canDrive && (
          <Menu position="bottom-end" offset={8} withArrow shadow="md" withinPortal classNames={{ dropdown: "tt-menu", item: "tt-menu-item", itemSection: "tt-menu-icon" }}>
            <Menu.Target>
              <ActionIcon size="sm" variant="subtle" color="gray" aria-label="More music options">
                <IconChevronDown size={14} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item leftSection={<IconMusic size={16} />} onClick={() => setOpen(true)}>Open Bardify</Menu.Item>
            </Menu.Dropdown>
          </Menu>
        )}
      </Group>
      <Modal
        opened={open}
        onClose={() => setOpen(false)}
        size="90rem"
        fullScreen={isMobile}
        withCloseButton={false}
        padding={0}
        overlayProps={{ backgroundOpacity: 0.35, blur: 12 }}
        classNames={{ content: "tt-music-modal" }}
      >
        <CloseButton className="tt-music-modal-close" onClick={() => setOpen(false)} aria-label="Close Bardify" />
        <Suspense fallback={<Loader color="violet" m="xl" />}>
          <BardifyPage />
        </Suspense>
      </Modal>
    </>
  );
}

/** Shown while the table connection is down; it reconnects and re-syncs by itself. */
function ConnectionBanner() {
  const connected = useTabletopStore((s) => s.connected);
  if (connected) return null;
  return (
    <div className="tt-conn-banner tt-glass" role="status">
      <Loader size={14} color="yellow" />
      <span>Connection lost. Reconnecting… changes will sync when it's back.</span>
    </div>
  );
}

/** Bottom of the board: whose turn it is. On your own turn it grows into a card with movement, economy and End turn. */
function TurnBar() {
  const me = useCurrentUserId() ?? "";
  const turn = useTabletopStore((s) => s.snapshot!.turn);
  const tokens = useTabletopStore((s) => s.snapshot!.tokens);
  const current = useCurrentToken();
  const dmView = useDmView();
  const [endingFor, setEndingFor] = useState<string | null>(null);

  if (!turn.active)
    return (
      <div className="tt-turnbar">
        <JoinCombat />
      </div>
    );
  // The DM plays every token no player owns, so they get the full card (movement, economy) on those turns.
  const mine = !!current && (current.ownerIds.includes(me) || (dmView && current.ownerIds.length === 0));
  const order = initiativeOrder(dmView ? tokens : tokens.filter((t) => t.layer !== "Dm"));
  const index = order.findIndex((t) => t.id === turn.currentTokenId);
  const upNext = order.length > 1 ? order[(index + 1) % order.length] : undefined;
  const ending = endingFor === turn.currentTokenId;

  const endTurn = async () => {
    setEndingFor(turn.currentTokenId);
    await tabletop.endTurn();
    setEndingFor(null);
  };

  const avatar = (size: number) =>
    current && (
      <Avatar src={resolveImageUrl(current.imageUrl)} size={size} radius="xl" style={{ background: current.color }}>
        {current.name.slice(0, 2).toUpperCase()}
      </Avatar>
    );

  if (mine && current) {
    const { movedFt } = current.economy;
    const speed = current.speed;
    const pace = speed <= 0 || movedFt <= speed ? "walk" : movedFt <= speed * 2 ? "dash" : "over";
    const toggle = (key: "action" | "bonus" | "reaction") =>
      void tabletop.setEconomy(current.id, { ...current.economy, [key]: !current.economy[key] });

    return (
      <div className="tt-turnbar">
        <JoinCombat />
        {/* Keyed by turn so the card pops in again whenever the turn comes back to you */}
        <div key={turn.currentTokenId} className="tt-turncard mine tt-glass tt-pop-in" style={{ "--token": current.color } as CSSProperties}>
          <div className="tt-turncard-avatar">{avatar(52)}</div>
          <div className="tt-turncard-info">
            <span className="tt-turncard-eyebrow">Your turn · Round {turn.round}</span>
            <strong className="tt-turncard-name">{current.name}</strong>
            {speed > 0 && (
              <div className={`tt-move ${pace}`} title="Movement used this turn">
                <div className="tt-move-bar">
                  <span style={{ width: `${Math.min(1, movedFt / (speed * 2)) * 100}%` }} />
                  <i style={{ left: "50%" }} />
                </div>
                <span className="tt-move-text">
                  {pace === "walk" ? `${movedFt} / ${speed} ft` : pace === "dash" ? `Dashing · ${movedFt} / ${speed * 2} ft` : `${movedFt} ft · over`}
                </span>
              </div>
            )}
          </div>
          <div className="tt-turncard-economy" role="group" aria-label="Used this turn">
            {(["action", "bonus", "reaction"] as const).map((key) => (
              <button
                key={key}
                type="button"
                className={`tt-econ${current.economy[key] ? " used" : ""}`}
                onClick={() => toggle(key)}
                aria-pressed={current.economy[key]}
              >
                <span className="tt-econ-dot" />
                {key === "bonus" ? "Bonus" : key[0].toUpperCase() + key.slice(1)}
              </button>
            ))}
          </div>
          <button type="button" className="tt-endturn" onClick={endTurn} disabled={ending}>
            {ending ? <Loader size={16} color="white" /> : <IconPlayerTrackNext size={20} />}
            <span>
              End turn
              {upNext && <small>Next: {upNext.name}</small>}
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="tt-turnbar">
      <JoinCombat />
      <div key={turn.currentTokenId ?? "none"} className="tt-turncard tt-glass tt-pop-in" style={{ "--token": current?.color ?? "#64748b" } as CSSProperties}>
        <div className="tt-turncard-avatar small">{avatar(36)}</div>
        <div className="tt-turncard-info">
          <span className="tt-turncard-eyebrow">Round {turn.round}</span>
          <strong className="tt-turncard-name small">{current ? `${current.name}'s turn` : "Waiting for the DM"}</strong>
          {upNext && <span className="tt-turncard-next">Up next: {upNext.name}</span>}
        </div>
        {dmView && (
          <button type="button" className="tt-endturn compact" onClick={endTurn} disabled={ending}>
            {ending ? <Loader size={14} color="white" /> : <IconPlayerTrackNext size={16} />}
            <span>End turn</span>
          </button>
        )}
      </div>
    </div>
  );
}

function useShortcuts(isDm: boolean) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      const store = useTabletopStore.getState();
      if (store.editingTokenId || store.profileCharacterId || store.imagePreview || store.settingsOpen || store.tokenMenu || store.tokenDialog) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (isDm && store.tool === "fog") {
          e.preventDefault();
          void tabletop.undoFog();
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") return store.set({ tool: "select" });
      const match = TOOLS.find((t) => t.key === e.key.toUpperCase() && (isDm || !t.dmOnly));
      if (match) store.set({ tool: match.tool });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDm]);
}

