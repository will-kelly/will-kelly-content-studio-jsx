import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ContentStudio from "./ContentStudio.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ContentStudio />
  </StrictMode>
);
