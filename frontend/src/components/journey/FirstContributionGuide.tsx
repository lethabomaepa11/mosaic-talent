"use client";

import { Button, Progress } from "antd";
import Link from "next/link";
import { CheckCircle2, Circle, Compass } from "lucide-react";
import { useState } from "react";
import type { IDeveloperProfile } from "@/providers/developer-provider/context";
import type { BuildProject } from "@/providers/build-provider/context";
import { firstContributionGuide, guideSteps } from "@/lib/firstContributionGuide";
import { useStyles } from "@/app/app/style";

const dismissedPreference = (key: string) => {
  try { return window.localStorage.getItem(key) === "dismissed"; } catch { return false; }
};

export const FirstContributionGuide = ({ profile, projects, developerId, firstContributionAtUtc }: {
  profile: IDeveloperProfile; projects: BuildProject[]; developerId: string; firstContributionAtUtc?: string | null;
}) => {
  const { styles } = useStyles();
  const key = `mosaic.first-contribution-guide.${developerId}`;
  const [dismissed, setDismissed] = useState(() => dismissedPreference(key));
  const guide = firstContributionGuide(profile, projects, developerId, firstContributionAtUtc);
  const toggle = (value: boolean) => {
    setDismissed(value);
    try { if (value) window.localStorage.setItem(key, "dismissed"); else window.localStorage.removeItem(key); } catch { /* UI remains usable when preference storage is unavailable. */ }
  };
  if (dismissed) return <div><Button icon={<Compass size={16} />} onClick={() => toggle(false)}>Resume getting started guide</Button></div>;
  return <section className={styles.firstContributionGuide} aria-labelledby="first-contribution-title">
    <header>
      <div><h2 id="first-contribution-title">Your first contribution</h2><p>{guide.index === 4 ? "Guide completed" : `${guide.index} of ${guideSteps.length} steps complete`}</p></div>
      <Button type="text" onClick={() => toggle(true)}>Dismiss guide</Button>
    </header>
    <Progress percent={guide.index / guideSteps.length * 100} showInfo={false} aria-label="Getting started progress" />
    <ol>
      {guideSteps.map((step, index) => <li key={step} aria-current={index === guide.index ? "step" : undefined}>
        {index < guide.index ? <CheckCircle2 aria-hidden size={17} /> : <Circle aria-hidden size={17} />}
        <span>{step}{index < guide.index && <span className={styles.guideStepStatus}> · Complete</span>}</span>
      </li>)}
    </ol>
    <div className={styles.guideNextAction}>
      <h3>{guide.title}</h3><p>{guide.description}</p>
      <div><Link href={guide.href}><Button type="primary">{guide.action}</Button></Link>
        {guide.secondaryHref && <Link href={guide.secondaryHref}><Button>{guide.secondaryAction}</Button></Link>}</div>
    </div>
  </section>;
};
