import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

const cookieName = "erbium-app-shell";
const cookieMaxAge = 60 * 60 * 24 * 365;
const sidebarCookiePattern = /(?:^|;\s*)erbium-app-shell=(?<value>[^;]*)/u;

interface SidebarPreferences {
  open: boolean;
  width?: number;
}

const parsePreferences = (
  value: string | undefined
): SidebarPreferences | undefined => {
  const [state, rawWidth] = value?.split(":") ?? [];

  if (state !== "open" && state !== "closed") {
    return undefined;
  }

  const width = Number(rawWidth);

  return {
    open: state !== "closed",
    width: Number.isFinite(width) && width > 0 ? width : undefined,
  };
};

export const readSidebarPreferences = createIsomorphicFn()
  .server(() => parsePreferences(getCookie(cookieName)))
  .client(() =>
    parsePreferences(sidebarCookiePattern.exec(document.cookie)?.groups?.value)
  );

export const saveSidebarPreferences = ({ open, width }: SidebarPreferences) => {
  const value = `${open ? "open" : "closed"}:${width ?? ""}`;
  // oxlint-disable-next-line unicorn/no-document-cookie -- persist synchronously so an immediate reload includes the new preference.
  document.cookie = `${cookieName}=${value}; Path=/; Max-Age=${cookieMaxAge}; SameSite=Lax`;
};
