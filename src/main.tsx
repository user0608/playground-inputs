import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { PlaygroundPage } from "./Playground";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PlaygroundPage />
  </StrictMode>,
);
