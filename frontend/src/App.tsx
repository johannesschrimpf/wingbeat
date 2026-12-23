import { useEffect, useState } from "react";
import { noFilter } from "./filter";
import { type Live, useLive } from "./live";
import { AnalysisPage } from "./pages/AnalysisPage";
import { DetectionsPage } from "./pages/DetectionsPage";
import { LivePage } from "./pages/LivePage";
import { SettingsPage } from "./pages/SettingsPage";
import { useSettings } from "./settings";

const PAGES = { live: "Live", detections: "Detections", analysis: "Analysis", settings: "Settings" };
type Page = keyof typeof PAGES;

export function App() {
  const page = usePage();
  const live = useLive();
  const control = useSettings();
  const [filter, setFilter] = useState(noFilter);
  const simulated = control.settings?.source === "simulator";
  const { detectionCount } = live;
  // Pages load again when another source was chosen or an insect was detected.
  const source = `${control.settings?.source} ${live.status?.source_name}`;
  const version = `${source} ${detectionCount}`;

  return (
    <>
      <header className="top">
        <a className="brand" href="#live">
          Wing
        </a>
        <nav>
          {Object.entries(PAGES).map(([key, title]) => (
            <a key={key} href={`#${key}`} aria-current={key === page ? "page" : undefined}>
              {title}
            </a>
          ))}
        </nav>
        <Connection live={live} />
      </header>
      {!live.connected && (
        <p className="banner" role="alert">
          The connection to the program is lost. Trying to reconnect…
        </p>
      )}
      {control.error && (
        <p className="banner" role="alert">
          {control.error}
        </p>
      )}
      {page === "live" && <LivePage live={live} control={control} version={version} />}
      {page === "detections" && (
        <DetectionsPage {...{ filter, setFilter, source, detectionCount, simulated }} />
      )}
      {page === "analysis" && <AnalysisPage {...{ filter, setFilter, version, simulated }} />}
      {page === "settings" && <SettingsPage control={control} folder={live.status?.folder} />}
    </>
  );
}

function Connection({ live: { status, connected } }: { live: Live }) {
  const listening = connected && status?.state === "listening";
  const text = !connected
    ? "Not connected"
    : status?.state === "error"
      ? "Not listening"
      : listening
        ? `Listening to ${status.source_name}`
        : "Starting";
  return (
    <a className={listening ? "connection on" : "connection"} href="#settings">
      {text}
    </a>
  );
}

/** The page is part of the address (…/#analysis), so reloading and the back button work. */
function usePage(): Page {
  const read = () => {
    const name = location.hash.slice(1);
    return name in PAGES ? (name as Page) : "live";
  };
  const [page, setPage] = useState<Page>(read);
  useEffect(() => {
    const update = () => {
      setPage(read());
      scrollTo(0, 0);
    };
    addEventListener("hashchange", update);
    return () => removeEventListener("hashchange", update);
  }, []);
  return page;
}
