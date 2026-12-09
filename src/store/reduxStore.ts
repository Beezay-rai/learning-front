import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { userSlice } from "./appSlices";

// Kept in memory only: the OIDC user is re-read from oidc-client-ts on page load,
// so tokens are never persisted to localStorage by Redux.
const reducer = combineReducers({
  userDetail: userSlice.reducer,
});

export const reduxStore = configureStore({ reducer });

export type RootState = ReturnType<typeof reduxStore.getState>;
