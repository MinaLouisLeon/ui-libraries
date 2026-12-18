import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StandaloneStudio } from "./StandaloneStudio";
import "./standalone.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <StandaloneStudio />
  </StrictMode>,
);
