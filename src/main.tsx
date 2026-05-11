import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { PlaygroundPage } from "./Inputs";
import { TableInputsPlaygroundPage } from "./TableInputsPlaygroundPage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TableInputsPlaygroundPage />
    <PlaygroundPage />
  </StrictMode>,
);
