import type { ComponentId } from "@mihawksolutions/core";
import { resolveColor } from "@mihawksolutions/core";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Chip,
  Dialog,
  IconButton,
  ListItem,
  Radio,
  SearchField,
  Sidebar,
  SidebarItem,
  Switch,
  TabBar,
  TextField,
  Toast,
  TopBar,
  useMihawkTheme,
} from "@mihawksolutions/react";
import type { ReactNode } from "react";

/** A folder outline for components that show an app icon. */
const Folder = () => (
  <svg
    width="100%"
    height="100%"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinejoin="round"
  >
    <path d="M3 6h6l2 2h10v11H3z" />
  </svg>
);

const TABS = [{ label: "Home" }, { label: "Explore" }, { label: "Profile" }];
const TAB_INDEX: Record<string, number> = { first: 0, second: 1, third: 2 };
const noop = () => {};

/** A box of a set size, for components that fill their parent (bars, sidebar, rows). */
function Frame({
  width,
  height,
  children,
}: {
  width?: number;
  height?: number;
  children: ReactNode;
}) {
  return <div style={{ width, height, maxWidth: "100%", display: "flex" }}>{children}</div>;
}

/** Bars take a phone's width in the phone kits, a wider one on desktop. */
function BarFrame({ children }: { children: ReactNode }) {
  const { kit } = useMihawkTheme();
  return <Frame width={kit.id === "desktop" ? 560 : 390}>{children}</Frame>;
}

/** A card holds the app's content; here a title and a line in the theme's text colours. */
function CardSample({ style }: { style: "raised" | "outlined" }) {
  const { tokens, mode } = useMihawkTheme();
  const color = (name: string) => resolveColor(`$color.${name}`, tokens, mode);
  return (
    <Frame width={260}>
      <Card variant={style} style={{ width: "100%" }}>
        <div style={{ fontWeight: 600, color: color("text") }}>Weekly summary</div>
        <div style={{ fontSize: 13, color: color("textMuted") }}>14 new messages, 3 drafts.</div>
      </Card>
    </Frame>
  );
}

/**
 * One base component in one variant (the kit's axis values), with sample content. The kit's
 * axes are turned into the component's props here (`state: disabled` → `disabled`, …).
 */
export function ComponentSample({
  id,
  variant,
}: {
  id: ComponentId;
  variant: Readonly<Record<string, string>>;
}) {
  const on = (axis: string) => variant[axis] === "on";
  switch (id) {
    case "button":
      return (
        <Button
          kind={variant["kind"] as "primary"}
          size={variant["size"] as "md"}
          disabled={variant["state"] === "disabled"}
          label="Continue"
        />
      );
    case "icon-button":
      return <IconButton kind={variant["kind"] as "standard"} label="Add" />;
    case "text-field":
      return (
        <Frame width={280}>
          <TextField
            label="Email"
            placeholder="name@example.com"
            helper="We never share it."
            error={variant["state"] === "error" ? "Enter a valid email." : false}
            disabled={variant["state"] === "disabled"}
            style={{ width: "100%" }}
          />
        </Frame>
      );
    case "search-field":
      return (
        <Frame width={280}>
          <SearchField label="Search" placeholder="Search" style={{ width: "100%" }} />
        </Frame>
      );
    case "checkbox":
      return <Checkbox checked={on("checked")} label="Remember me" onCheckedChange={noop} />;
    case "switch":
      return <Switch checked={on("checked")} label="Wi-Fi" onCheckedChange={noop} />;
    case "radio":
      return <Radio value="sample" checked={on("checked")} label="Monthly" onChange={noop} />;
    case "chip":
      return <Chip selected={on("selected")} label="Nearby" icon={<Folder />} />;
    case "card":
      return <CardSample style={variant["style"] as "raised"} />;
    case "list-item":
      return (
        <Frame width={320}>
          <ListItem
            title="Profile"
            subtitle="Name, photo and email"
            icon={<Folder />}
            onClick={noop}
          />
        </Frame>
      );
    case "badge":
      return <Badge tone={variant["tone"] as "neutral"} label="New" />;
    case "avatar":
      return <Avatar size={variant["size"] as "md"} initials="MS" label="Mina S." />;
    case "toast":
      return <Toast tone={variant["tone"] as "neutral"} message="Changes saved" />;
    case "top-bar":
      return (
        <BarFrame>
          <TopBar
            title="Inbox"
            leading={variant["leading"] as "back"}
            onBack={noop}
            onMore={noop}
          />
        </BarFrame>
      );
    case "tab-bar":
      return (
        <BarFrame>
          <TabBar tabs={TABS} active={TAB_INDEX[variant["active"] ?? "first"] ?? 0} />
        </BarFrame>
      );
    case "sidebar":
      return (
        <Frame height={200}>
          <Sidebar title="Mihawk">
            <SidebarItem label="Files" icon={<Folder />} active onClick={noop} />
            <SidebarItem label="Shared" icon={<Folder />} onClick={noop} />
          </Sidebar>
        </Frame>
      );
    case "sidebar-item":
      return (
        <Frame width={220}>
          <SidebarItem
            label="Files"
            icon={<Folder />}
            active={variant["state"] === "active"}
            onClick={noop}
          />
        </Frame>
      );
    case "dialog":
      return (
        <Dialog
          open
          modal={false}
          title="Delete file?"
          message="This can't be undone."
          confirmLabel="Delete"
          style={{ position: "static", margin: 0 }}
        />
      );
  }
}
