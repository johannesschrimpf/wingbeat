import { useEffect, useState } from "react";
import { noFilter } from "./filter";
import { LANGUAGES, type Language, fill, texts, useLanguage } from "./language";
import { type Live, useLive } from "./live";
import { AnalysisPage } from "./pages/AnalysisPage";
import { DetectionsPage } from "./pages/DetectionsPage";
import { HowItWorksPage } from "./pages/HowItWorksPage";
import { LivePage } from "./pages/LivePage";
import { SettingsPage } from "./pages/SettingsPage";
import { explain } from "./problems";
import { useSettings } from "./settings";
import type { Texts } from "./texts/en";

/** Address of each page and the name of its title in the texts. */
const PAGES = {
  live: "live",
  detections: "detections",
  analysis: "analysis",
  settings: "settings",
  "how-it-works": "howItWorks",
} satisfies Record<string, keyof Texts["nav"]>;
type Page = keyof typeof PAGES;

export function App() {
  const [language, chooseLanguage] = useLanguage();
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
          {(Object.keys(PAGES) as Page[]).map((key) => (
            <a key={key} href={`#${key}`} aria-current={key === page ? "page" : undefined}>
              {texts.nav[PAGES[key]]}
            </a>
          ))}
        </nav>
        <LanguageChoice chosen={language} onChoose={chooseLanguage} />
        <Connection live={live} />
      </header>
      {!live.connected && (
        <p className="banner" role="alert">
          {texts.header.connectionLost}
        </p>
      )}
      {control.error && (
        <p className="banner" role="alert">
          {explain(control.error)}
        </p>
      )}
      {page === "live" && <LivePage live={live} control={control} version={version} />}
      {page === "detections" && (
        <DetectionsPage {...{ filter, setFilter, source, detectionCount, simulated }} />
      )}
      {page === "analysis" && <AnalysisPage {...{ filter, setFilter, version, simulated }} />}
      {page === "settings" && <SettingsPage control={control} status={live.status} />}
      {page === "how-it-works" && (
        <HowItWorksPage settings={control.settings} status={live.status} />
      )}
    </>
  );
}

function Connection({ live: { status, connected } }: { live: Live }) {
  const listening = connected && status?.state === "listening";
  const text = !connected
    ? texts.header.notConnected
    : status?.state === "error"
      ? texts.header.notListening
      : listening
        ? fill(texts.header.listening, { input: status.source_name ?? "" })
        : texts.header.starting;
  return (
    <a className={listening ? "connection on" : "connection"} href="#settings">
      {text}
    </a>
  );
}

interface LanguageProps {
  chosen: Language;
  onChoose: (language: Language) => void;
}

function LanguageChoice({ chosen, onChoose }: LanguageProps) {
  return (
    <div className="language" role="group" aria-label={texts.header.language}>
      {(Object.keys(LANGUAGES) as Language[]).map((key) => (
        <button
          key={key}
          type="button"
          className="quiet"
          lang={key}
          aria-pressed={key === chosen}
          onClick={() => onChoose(key)}
        >
          {LANGUAGES[key].name}
        </button>
      ))}
    </div>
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
