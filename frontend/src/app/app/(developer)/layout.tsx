import { PropsWithChildren } from "react";
import { WorkspaceRouteGuard } from "@/components/guards";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const DeveloperRoutesLayout = ({ children }: PropsWithChildren) => {
  return (
    <WorkspaceRouteGuard audience="developer">
      {children}
    </WorkspaceRouteGuard>
  );
};

export default DeveloperRoutesLayout;
