import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { InputsPlaygroundPage } from "./InputsPlaygroundPage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <InputsPlaygroundPage />
  </StrictMode>,
);
