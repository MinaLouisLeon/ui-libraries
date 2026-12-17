import { builtInEffects, createRegistry } from "@mihawksolutions/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Studio } from "./Studio";
import "./standalone.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

const registry = createRegistry(builtInEffects);

createRoot(root).render(
  <StrictMode>
    <Studio registry={registry} />
  </StrictMode>,
);
