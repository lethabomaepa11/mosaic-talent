import type { PropsWithChildren } from "react";
import { publicMetadata } from "@/lib/seo";

export const metadata = publicMetadata("/how-to", "Getting started", "Learn how to find a project team, plan a solution, share your contribution and receive peer feedback on mosaic.talent.");
const GuideLayout = ({ children }: PropsWithChildren) => children;
export default GuideLayout;
