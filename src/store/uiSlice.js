import { createSlice } from "@reduxjs/toolkit";

const uiSlice = createSlice({
  name: "ui",
  initialState: {
    sidebarOpen: true,
    preferences: { language: "en", pageSize: 10, notifications: true },
  },
  reducers: {
    toggleSidebar: (s) => { s.sidebarOpen = !s.sidebarOpen; },
    setPreference: (s, { payload }) => {
      s.preferences[payload.key] = payload.value;
    },
  },
});

export const { toggleSidebar, setPreference } = uiSlice.actions;
export default uiSlice.reducer;