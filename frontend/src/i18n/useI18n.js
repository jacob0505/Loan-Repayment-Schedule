import { useContext } from "react";
import { I18nContext } from "./context";

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n 必須在 <I18nProvider> 裡面使用");
  return ctx;
}
