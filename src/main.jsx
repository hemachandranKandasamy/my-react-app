
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { store } from "./store/index.js";
import "./index.css";

import App from "./App.jsx";
import { GlobalStateProvider } from "./GlobalState.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <GlobalStateProvider>
        <App />
      </GlobalStateProvider>
    </Provider>
  </StrictMode>
);
