"use client";
import { reduxStore } from "@/store/reduxStore";
import { Provider } from "react-redux";
export function ReduxProvider({ children }: { children: React.ReactNode }) {
  return <Provider store={reduxStore}>{children}</Provider>;
}
