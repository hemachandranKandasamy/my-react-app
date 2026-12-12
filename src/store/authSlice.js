import { createSlice } from "@reduxjs/toolkit";

const AUTH_STORAGE_KEY = "layers-demo-authenticated";
const AUTH_USER_KEY = "layers-demo-user";

function getInitialState() {
  try {
    const isAuthenticated =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(AUTH_STORAGE_KEY) === "true";
    const email = isAuthenticated
      ? window.sessionStorage.getItem(AUTH_USER_KEY) || ""
      : "";

    return {
      isAuthenticated: Boolean(isAuthenticated && email),
      user: isAuthenticated && email ? { email } : null,
      token: null,
    };
  } catch (error) {
    console.error("Unable to restore the demo login session.", error);
    return { isAuthenticated: false, user: null, token: null };
  }
}

const authSlice = createSlice({
  name: "auth",
  initialState: getInitialState(),
  reducers: {
    loginSuccess: (s, { payload }) => {
      s.isAuthenticated = true;
      s.user = payload.user;
      s.token = payload.token;
    },
    logout: (s) => {
      s.isAuthenticated = false;
      s.user = null;
      s.token = null;
    },
  },
});

export const { loginSuccess, logout } = authSlice.actions;
export default authSlice.reducer;