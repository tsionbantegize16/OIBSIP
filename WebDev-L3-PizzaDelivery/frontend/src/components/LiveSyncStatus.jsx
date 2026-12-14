import { RefreshCw, Wifi, WifiOff } from "lucide-react";
import { formatTime } from "../utils/orderStatus";

/** "Live updates on" / "Reconnecting… syncing every 12s" + last sync time + refresh. */
export default function LiveSyncStatus({ connection, lastSynced, onRefresh, loading }) {
  const live = connection === "live";
  const label = live
    ? "Live updates on"
    : connection === "connecting"
      ? "Connecting to live updates…"
      : "Live updates paused - syncing every 12s";

  return (
    <div className={`live-status ${live ? "is-live" : "is-offline"}`} role="status" aria-live="polite">
      <span className="live-dot" aria-hidden="true" />
      {live ? <Wifi size={16} aria-hidden="true" /> : <WifiOff size={16} aria-hidden="true" />}
      <span>{label}</span>
      {lastSynced && <span className="muted small">· synced {formatTime(lastSynced)}</span>}
      {onRefresh && (
        <button
          type="button"
          className="icon-button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh now"
          title="Refresh now"
        >
          <RefreshCw size={15} className={loading ? "spin" : undefined} />
        </button>
      )}
    </div>
  );
}
