import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

/*
 * The app remembers its sidebar in two cookies, one per value, so each change writes only its own.
 * Cookies reach the server, so a server render paints the saved width on the first frame. A third
 * cookie remembers the last workspace, so "/" can open it again.
 */
const openCookie = "sidebar-open";
const widthCookie = "sidebar-width";
const workspaceCookie = "last-workspace";
const maxAge = 60 * 60 * 24 * 365;

const readCookie = createIsomorphicFn()
  .server((name: string) => getCookie(name))
  .client((name: string) =>
    document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${name}=`))
      ?.slice(name.length + 1)
  );

const writeCookie = (name: string, value: string) => {
  // oxlint-disable-next-line unicorn/no-document-cookie -- persist synchronously so an immediate reload includes the change.
  document.cookie = `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
};

/** The sidebar as the last visit left it. Call it in a loader, on the server or in the browser. */
export const readSidebarCookies = () => {
  const width = Number(readCookie(widthCookie));

  return {
    open: readCookie(openCookie) !== "false",
    width: Number.isFinite(width) && width > 0 ? width : undefined,
  };
};

export const saveSidebarOpen = (open: boolean) => {
  writeCookie(openCookie, String(open));
};

export const saveSidebarWidth = (width: number) => {
  writeCookie(widthCookie, String(width));
};

/** The workspace URL opened last, as far as this browser remembers. */
export const readLastWorkspace = () => {
  const value = readCookie(workspaceCookie);

  return value === undefined || value === "" ? undefined : value;
};

export const saveLastWorkspace = (slug: string) => {
  writeCookie(workspaceCookie, slug);
};
