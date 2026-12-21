"use client";

import type { PropsWithChildren } from "react";
import { ProjectProvider } from "@/providers/project-provider";
import { BuildProvider } from "@/providers/build-provider";
import { ProjectProgressProvider } from "@/providers/project-progress-provider";
import { ReviewProvider } from "@/providers/review-provider";
import { NotificationProvider } from "@/providers/notification-provider";

export const WorkspaceProviders = ({ children }: PropsWithChildren) => (
  <ProjectProvider>
    <BuildProvider>
      <ProjectProgressProvider>
        <ReviewProvider>
          <NotificationProvider>{children}</NotificationProvider>
        </ReviewProvider>
      </ProjectProgressProvider>
    </BuildProvider>
  </ProjectProvider>
);
