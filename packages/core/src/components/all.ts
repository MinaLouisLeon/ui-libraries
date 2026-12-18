import { button } from "./button";
import { card } from "./card";
import { chip } from "./chip";
import { avatar, badge, listItem, toast } from "./display";
import { iconButton } from "./iconButton";
import { dialog, sidebar, sidebarItem, tabBar, topBar } from "./navigation";
import { searchField } from "./searchField";
import { textField } from "./textField";
import { checkbox, radio, switchControl } from "./toggles";

/**
 * Every base component, in the order the Studio shows them. The kit test checks each against
 * mihawk-design's kit files, and that every kit file has one here.
 */
export const COMPONENTS = [
  button,
  iconButton,
  textField,
  searchField,
  checkbox,
  switchControl,
  radio,
  chip,
  card,
  listItem,
  badge,
  avatar,
  toast,
  topBar,
  tabBar,
  sidebar,
  sidebarItem,
  dialog,
] as const;

export type ComponentId = (typeof COMPONENTS)[number]["id"];
