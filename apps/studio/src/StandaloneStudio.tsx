import { builtInEffects, createRegistry } from "@mihawksolutions/core";
import { useState, useSyncExternalStore } from "react";
import { createBrowserApi } from "./browserApi";
import { Studio } from "./Studio";

const registry = createRegistry(builtInEffects);

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/**
 * The standalone web app: looks in local storage, files as downloads and uploads, and the place
 * in the URL hash (#/effect/<id>, #/looks, …) so reloading keeps it. Only here: inside
 * mihawk-design the host owns storage, files and the URL.
 */
export function StandaloneStudio() {
  const [api] = useState(() => createBrowserApi());
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return (
    <Studio
      registry={registry}
      api={api}
      location={hash.startsWith("#/") ? hash.slice(1) : "/"}
      onNavigate={(location) => {
        window.location.hash = location === "/" ? "" : location;
      }}
    />
  );
}
