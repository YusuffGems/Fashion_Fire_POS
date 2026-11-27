import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./firebase"; // Initializes Firebase and Analytics
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);