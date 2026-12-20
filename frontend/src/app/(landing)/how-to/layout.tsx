import type { PropsWithChildren } from "react";
import { publicMetadata } from "@/lib/seo";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata = publicMetadata("/how-to", "Getting started", "Learn how to find a project team, plan a solution, share your contribution and receive peer feedback on mosaic.talent.");
const GuideLayout = ({ children }: PropsWithChildren) => children;
export default GuideLayout;
