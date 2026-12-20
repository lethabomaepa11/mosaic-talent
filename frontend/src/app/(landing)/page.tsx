"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button, Spin } from "antd";
import { ClipboardList, Code2, Compass, ListChecks, MessageSquareText, UsersRound } from "lucide-react";
import { Brand } from "@/components/journey/Brand";
import { useTenantResolutionState } from "@/providers/tenant-provider";
import { shouldRestrictLandingOnTenantSubdomain } from "./landingAccess";
import { useStyles } from "./style";

const roles = [
  { title: "Business analysis", icon: ClipboardList, description: "Ask the right questions, understand business needs and translate them into clear requirements." },
  { title: "Software development", icon: Code2, description: "Make sound technical decisions, design solutions and turn requirements into working software." },
  { title: "Quality assurance", icon: ListChecks, description: "Think through edge cases, test behaviour and communicate defects with useful evidence." },
  { title: "Explore your options", icon: Compass, description: "Try different kinds of work, discover your strengths and understand where you want to grow." },
];

const steps = [
  { title: "Find a meaningful project", icon: Compass, description: "Explore teams and challenges that fit your interests, skills and availability." },
  { title: "Work through the problem", icon: UsersRound, description: "Clarify the brief, plan the work, agree on tasks and collaborate. Practise the decisions real teams make." },
  { title: "Share and improve", icon: MessageSquareText, description: "Document your contribution, explain your judgement and use teammate feedback to guide your next project." },
];

const LandingPage = () => {
  const { styles } = useStyles();
  const { isResolved, tenancyName, source } = useTenantResolutionState();
  const restricted = shouldRestrictLandingOnTenantSubdomain({ isResolved, tenancyName, source });
  useEffect(() => { if (restricted) window.location.replace("/app"); }, [restricted]);

  if (restricted) return <div className={styles.resolvingState}><Spin size="large" /></div>;

  return <div className={styles.page}>
    <a className={styles.skipLink} href="#main-content">Skip to content</a>
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main navigation">
        <Brand />
        <div className={styles.navLinks}><a href="#how-it-works">How it works</a><Link href="/login">Sign in</Link></div>
      </nav>
    </header>
    <main id="main-content" tabIndex={-1} className={styles.main}>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <h1 id="hero-title">Practise the way real tech teams work.</h1>
          <p className={styles.lead}>Plan, build and test meaningful projects with people who are growing their technology careers. Develop your judgement, learn to collaborate, and get experience you can talk about.</p>
          <div className={styles.actions}><Button href="/signup" type="primary" size="large">Create account</Button><a href="#how-it-works">How it works</a></div>
          <p className={styles.note}>Explore business analysis, software development, QA and more. Connecting GitHub is optional.</p>
        </div>
        <figure className={styles.heroImage}>
          <Image src="/landing/technology-team.webp" alt="Aspiring technology professionals discuss a process diagram and work together around a table." width={1200} height={900} sizes="(max-width: 767px) 100vw, (max-width: 1200px) 48vw, 580px" preload />
        </figure>
      </section>
      <section className={styles.section} aria-labelledby="roles-title">
        <div className={styles.sectionIntro}>
          <h2 id="roles-title">Find your place on a tech team</h2>
          <p>Technology careers involve many skills. Practise the kind of work you enjoy or try something new.</p>
        </div>
        <div className={styles.roleGrid}>{roles.map(({ title, icon: Icon, description }) => <article key={title} className={styles.roleCard}>
          <div className={styles.roleIcon}><Icon size={25} aria-hidden="true" /></div><h3>{title}</h3><p>{description}</p>
        </article>)}</div>
      </section>
      <section id="how-it-works" className={styles.section} aria-labelledby="how-title">
        <div className={styles.sectionIntro}>
          <h2 id="how-title">From a problem to a reviewed contribution</h2>
          <p>Work through a project together, make decisions, and learn from the outcome.</p>
        </div>
        <ol className={styles.steps}>{steps.map(({ title, description, icon: Icon }) => <li key={title}>
          <span className={styles.stepIcon}><Icon size={23} aria-hidden="true" /></span><div><h3>{title}</h3><p>{description}</p></div>
        </li>)}</ol>
      </section>
      <section className={styles.join}><div><h2>Start building your industry experience.</h2><p>Every skill level is welcome. Create your profile, explore projects and choose a first contribution.</p></div><Button href="/signup" type="primary" size="large">Create account</Button></section>
    </main>
    <footer className={styles.footer}><span>mosaic.talent</span><Link href="/how-to">Getting started</Link><Link href="/login">Sign in</Link></footer>
  </div>;
};

export default LandingPage;
