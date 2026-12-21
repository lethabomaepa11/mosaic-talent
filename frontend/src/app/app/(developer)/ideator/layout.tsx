import type { PropsWithChildren } from "react";
import { IdeatorProvider } from "@/providers/ideator-provider";

const IdeasLayout = ({ children }: PropsWithChildren) => <IdeatorProvider>{children}</IdeatorProvider>;
export default IdeasLayout;
