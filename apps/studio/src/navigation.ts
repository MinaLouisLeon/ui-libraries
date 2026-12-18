/**
 * Where the Studio is, as a short path the host can keep (the web app keeps it in the URL hash):
 *   "/"                 the gallery
 *   "/effect/<id>"      the editor for one effect
 *   "/looks"            saved looks and tokens
 *   "/compare/<id>"     versions of one effect side by side ("/compare": the first effect)
 */
export type StudioPlace =
  | { screen: "gallery" }
  | { screen: "editor"; effectId: string }
  | { screen: "looks" }
  | { screen: "compare"; effectId: string | undefined };

export function parsePlace(location: string): StudioPlace {
  const [, screen = "", ...rest] = location.split("/");
  const id = rest.length > 0 ? decodeURIComponent(rest.join("/")) : "";
  if (screen === "effect" && id) return { screen: "editor", effectId: id };
  if (screen === "looks") return { screen: "looks" };
  if (screen === "compare") return { screen: "compare", effectId: id || undefined };
  return { screen: "gallery" };
}

export function placePath(place: StudioPlace): string {
  switch (place.screen) {
    case "gallery":
      return "/";
    case "editor":
      return `/effect/${encodeURIComponent(place.effectId)}`;
    case "looks":
      return "/looks";
    case "compare":
      return place.effectId === undefined
        ? "/compare"
        : `/compare/${encodeURIComponent(place.effectId)}`;
  }
}
