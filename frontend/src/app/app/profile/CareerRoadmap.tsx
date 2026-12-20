"use client";

import Link from "next/link";
import { CheckCircle2, Lock, Milestone, UsersRound } from "lucide-react";
import { Button, Progress, Tag, Typography } from "antd";
import type { ICareerProgression } from "@/providers/developer-provider/context";
import { useStyles } from "./style";

export const CareerRoadmap = ({ progression }: { progression: ICareerProgression }) => {
  const { styles } = useStyles();
  const current = progression.milestones.find(milestone => milestone.code === progression.currentStage);
  const next = progression.milestones.find(milestone => milestone.code === progression.nextStage);
  return <section className={styles.learningPanel} aria-label="Career progression roadmap">
    <header className={styles.roadmapHeader}>
      <div>
        <Typography.Title level={4}>Your career roadmap</Typography.Title>
        <Typography.Text type="secondary">Grow through completed projects and feedback from teammates.</Typography.Text>
      </div>
      {current && <Tag color="blue">{current.name}</Tag>}
    </header>
    <ol className={styles.roadmapStages}>
      {progression.milestones.map(milestone => {
        const isCurrent = milestone.code === progression.currentStage;
        const isNext = milestone.code === progression.nextStage;
        return <li key={milestone.code} className={styles.roadmapStage} aria-current={isCurrent ? "step" : undefined}>
          <span className={styles.roadmapIcon}>{milestone.earned ? <CheckCircle2 size={20} /> : isNext ? <Milestone size={20} /> : <Lock size={18} />}</span>
          <div className={styles.roadmapDescription}>
            <Typography.Text strong>{milestone.name}</Typography.Text>
            <Typography.Text type="secondary">{milestone.responsibility}</Typography.Text>
          </div>
          <Tag color={isCurrent ? "blue" : milestone.earned ? "green" : isNext ? "gold" : "default"}>{isCurrent ? "Current stage" : milestone.earned ? "Earned" : isNext ? "Next stage" : "Locked"}</Tag>
        </li>;
      })}
    </ol>
    {next ? <div className={styles.roadmapRequirements}>
      <Typography.Title level={5}>How to unlock {next.name}</Typography.Title>
      {next.requirements.map(requirement => <div key={requirement.label} className={styles.roadmapRequirement}>
        <div className={styles.gamificationHeader}><Typography.Text>{requirement.label}</Typography.Text><Typography.Text strong>{requirement.current} / {requirement.target}</Typography.Text></div>
        <Progress percent={Math.min(100, Math.round(requirement.current / requirement.target * 100))} showInfo={false} />
      </div>)}
      <Typography.Text>{next.nextAction}</Typography.Text>
      <Link href="/app/explore"><Button type="primary">Find your next project</Button></Link>
    </div> : <div className={styles.roadmapRequirements}>
      <Typography.Text strong><UsersRound size={16} /> Mentor milestone earned</Typography.Text>
      <Typography.Text>Guide new teammates, share your experience and help them improve through honest feedback.</Typography.Text>
      <Link href="/app/work"><Button type="primary">View your teams</Button></Link>
    </div>}
    <Typography.Text type="secondary">Career stages reflect verified activity and feedback within Mosaic Talent. Industry readiness assessments use their own competency ratings.</Typography.Text>
  </section>;
};
