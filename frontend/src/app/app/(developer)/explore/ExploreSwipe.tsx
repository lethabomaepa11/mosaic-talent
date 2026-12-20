"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Empty, Typography } from "antd";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { BuildCard } from "@/components/journey/BuildCard";
import type { BuildProject } from "@/providers/build-provider/context";
import type { IDeveloperProfile } from "@/providers/developer-provider/context";
import { useStyles } from "./style";

export function ExploreSwipe({ projects, profile }: { projects: BuildProject[]; profile?: IDeveloperProfile }) {
  const [skipped, setSkipped] = useState<string[]>([]);
  const { styles } = useStyles();
  const router = useRouter();
  const project = projects.find(item => !skipped.includes(item.id));

  if (!project) return (
    <Empty description={projects.length ? "You've seen all the available projects." : "No projects are recruiting yet."}>
      {projects.length > 0 && <Button icon={<RotateCcw size={15} />} onClick={() => setSkipped([])}>Start again</Button>}
    </Empty>
  );

  const skip = () => setSkipped(previous => [...previous, project.id]);
  const view = () => router.push(`/app/build/${project.id}?tab=overview`);
  return (
    <section className={styles.swipe} aria-label="Swipe through projects">
      <Typography.Text type="secondary" aria-live="polite">
        {projects.filter(item => skipped.includes(item.id)).length + 1} / {projects.length} · Swipe left to pass or right to view
      </Typography.Text>
      <motion.div key={project.id} className={styles.swipeCard} drag="x" dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.45} onDragEnd={(_, info) => {
          if (info.offset.x <= -90) skip();
          if (info.offset.x >= 90) view();
        }}>
        <BuildCard project={project} profile={profile} />
      </motion.div>
      <div className={styles.swipeActions}>
        <Button icon={<ArrowLeft size={16} />} onClick={skip}>Skip project</Button>
        <Button type="primary" icon={<ArrowRight size={16} />} onClick={view}>Review project</Button>
      </div>
    </section>
  );
}
