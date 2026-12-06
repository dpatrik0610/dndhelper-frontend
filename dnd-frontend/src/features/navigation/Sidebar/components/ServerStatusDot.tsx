import { Tooltip } from "@mantine/core";
import type { HubConnection } from "@microsoft/signalr";
import { useSignalRConnection } from "@signalr/hooks/useSignalRConnection";
import { useEffect, useState } from "react";
import classes from "./ServerStatusDot.module.css";

const PING_INTERVAL_MS = 3000;

function ServerPing({ connection }: { connection: HubConnection }) {
  const [ping, setPing] = useState<number | "unavailable" | null>(null);

  useEffect(() => {
    let active = true;
    let timer: number;

    async function measure() {
      const start = performance.now();
      try {
        await connection.invoke("Ping");
        if (active) setPing(Math.round(performance.now() - start));
      } catch {
        if (active) setPing("unavailable");
      }

      if (active) timer = window.setTimeout(measure, PING_INTERVAL_MS);
    }

    timer = window.setTimeout(measure);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [connection]);

  return (
    <span className={classes.ping}>
      <span>Ping</span>
      <span className={classes.pingValue}>
        {ping === null ? "Measuring…" : ping === "unavailable" ? "Unavailable" : `${ping} ms`}
      </span>
    </span>
  );
}

export function ServerStatusDot() {
  const { connection, isConnected, connectionId } = useSignalRConnection();
  const status = isConnected ? "Server connected" : "Server disconnected";

  return (
    <Tooltip
      label={
        <span className={classes.details}>
          <strong>{status}</strong>
          {isConnected && connection ? (
            <ServerPing key={connectionId} connection={connection} />
          ) : (
            <span className={classes.hint}>Live updates paused</span>
          )}
        </span>
      }
      classNames={{ tooltip: classes.tooltip }}
      color="var(--theme-bg-panel-opaque, #140f28)"
      events={{ hover: true, focus: true, touch: true }}
      interactive
      offset={8}
      position="top"
      radius="md"
      withArrow
      withinPortal={false}
    >
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: Focus gives keyboard users access to the connection details. */}
      <span className={classes.hitArea} role="status" aria-label={status} tabIndex={0}>
        <span className={classes.dot} data-online={isConnected || undefined} aria-hidden="true" />
      </span>
    </Tooltip>
  );
}
