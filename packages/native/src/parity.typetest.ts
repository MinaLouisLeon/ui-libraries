// Fails typecheck when a component stops accepting every setting of its effect definition.
// Not exported; checked by `bun run typecheck`.
import type {
  AvatarOptions,
  BadgeOptions,
  ButtonOptions,
  ListItemOptions,
  ToastOptions,
  TopBarOptions,
  TabBarOptions,
  SidebarItemOptions,
  DialogOptions,
  CardOptions,
  CheckboxOptions,
  ChipOptions,
  IconButtonOptions,
  RadioOptions,
  SearchFieldOptions,
  SwitchOptions,
  ImplementsEffect,
  ImplementsOptions,
  TextFieldOptions,
  LiquidItemGeometry,
  edgeLight,
  liquidGroup,
  materialSurface,
  thinkingIndicator,
  voiceGlow,
  voiceRing,
  revealLoader,
  screenWave,
  PointProps,
} from "@mihawksolutions/core";
import type { ComponentProps } from "react";
import type { Dialog, SidebarItem, TabBar, TopBar } from "./Navigation";
import type { Avatar, Badge, ListItem, Toast } from "./Display";
import type { Button } from "./Button";
import type { Card } from "./Card";
import type { Chip } from "./Chip";
import type { IconButton } from "./IconButton";
import type { SearchField } from "./SearchField";
import type { Checkbox, Radio, Switch } from "./Toggles";
import type { EdgeLight } from "./EdgeLight";
import type { LiquidGroup, LiquidItem } from "./LiquidGroup";
import type { MaterialSurface } from "./MaterialSurface";
import type { TextField } from "./TextField";
import type { ThinkingIndicator } from "./ThinkingIndicator";
import type { VoiceGlow } from "./VoiceGlow";
import type { VoiceRing } from "./VoiceRing";
import type { RevealLoader } from "./RevealLoader";
import type { ScreenWave } from "./ScreenWave";

type Assert<T extends true> = T;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

export type Parity = [
  Assert<ImplementsEffect<typeof edgeLight, ComponentProps<typeof EdgeLight>>>,
  Assert<ImplementsEffect<typeof thinkingIndicator, ComponentProps<typeof ThinkingIndicator>>>,
  Assert<ImplementsEffect<typeof voiceGlow, ComponentProps<typeof VoiceGlow>>>,
  Assert<ImplementsEffect<typeof voiceRing, ComponentProps<typeof VoiceRing>>>,
  Assert<ImplementsEffect<typeof revealLoader, ComponentProps<typeof RevealLoader>>>,
  Assert<ImplementsEffect<typeof screenWave, ComponentProps<typeof ScreenWave>>>,
  Assert<Same<ComponentProps<typeof ScreenWave>["point"], PointProps["point"]>>,
  Assert<ImplementsEffect<typeof materialSurface, ComponentProps<typeof MaterialSurface>>>,
  Assert<ImplementsEffect<typeof liquidGroup, ComponentProps<typeof LiquidGroup>>>,
  // Item geometry isn't an effect setting, but both platforms' LiquidItem take exactly this.
  Assert<Same<Omit<ComponentProps<typeof LiquidItem>, "children">, LiquidItemGeometry>>,
  // Base components take the same look options on both platforms.
  Assert<ImplementsOptions<ButtonOptions, ComponentProps<typeof Button>>>,
  Assert<ImplementsOptions<CardOptions, ComponentProps<typeof Card>>>,
  Assert<ImplementsOptions<TextFieldOptions, ComponentProps<typeof TextField>>>,
  Assert<ImplementsOptions<IconButtonOptions, ComponentProps<typeof IconButton>>>,
  Assert<ImplementsOptions<SearchFieldOptions, ComponentProps<typeof SearchField>>>,
  Assert<ImplementsOptions<CheckboxOptions, ComponentProps<typeof Checkbox>>>,
  Assert<ImplementsOptions<SwitchOptions, ComponentProps<typeof Switch>>>,
  Assert<ImplementsOptions<RadioOptions, ComponentProps<typeof Radio>>>,
  Assert<ImplementsOptions<ChipOptions, ComponentProps<typeof Chip>>>,
  Assert<ImplementsOptions<BadgeOptions, ComponentProps<typeof Badge>>>,
  Assert<ImplementsOptions<AvatarOptions, ComponentProps<typeof Avatar>>>,
  Assert<ImplementsOptions<ListItemOptions, ComponentProps<typeof ListItem>>>,
  Assert<ImplementsOptions<ToastOptions, ComponentProps<typeof Toast>>>,
  Assert<ImplementsOptions<TopBarOptions, ComponentProps<typeof TopBar>>>,
  Assert<ImplementsOptions<TabBarOptions, ComponentProps<typeof TabBar>>>,
  Assert<ImplementsOptions<SidebarItemOptions, ComponentProps<typeof SidebarItem>>>,
  Assert<ImplementsOptions<DialogOptions, ComponentProps<typeof Dialog>>>,
];
