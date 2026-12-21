export const workspacePathIsActive = (path: string, href: string) => {
  if (href === "/app") return path === href;
  if (href === "/app/explore") return path.startsWith(href) || path.startsWith("/app/ideator");
  if (href === "/app/work") return path.startsWith(href) || path.startsWith("/app/build/")
    || path.startsWith("/app/projects") || path.startsWith("/app/reviews");
  if (href === "/app/profile") return path.startsWith(href) || path.startsWith("/app/build-profile") || path.startsWith("/app/preferences");
  return path.startsWith(href);
};
