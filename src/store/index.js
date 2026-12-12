import { configureStore } from "@reduxjs/toolkit";
import theme from "./themeSlice";
import auth from "./authSlice";
import ui from "./uiSlice";

export const store = configureStore({
  reducer: {
    theme,
    auth,
    ui,
  },
  devTools: true,
});