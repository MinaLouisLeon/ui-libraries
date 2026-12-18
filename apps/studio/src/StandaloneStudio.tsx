import { builtInEffects, createRegistry } from "@mihawksolutions/core";
import { useSyncExternalStore } from "react";
import { Studio } from "./Studio";

const registry = createRegistry(builtInEffects);
const PREFIX = "#/effect/";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/**
 * The standalone web app keeps the open effect in the URL hash (#/effect/<id>), so reloading
 * keeps the place. Only here: inside mihawk-design the host owns the URL.
 */
export function StandaloneStudio() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const openEffect = hash.startsWith(PREFIX)
    ? decodeURIComponent(hash.slice(PREFIX.length))
    : undefined;
  return (
    <Studio
      registry={registry}
      openEffect={openEffect}
      onOpenEffect={(id) => {
        window.location.hash = id === undefined ? "" : `${PREFIX}${encodeURIComponent(id)}`;
      }}
    />
  );
}
