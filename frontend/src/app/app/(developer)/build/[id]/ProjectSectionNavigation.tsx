"use client";

import { Select, Tabs } from "antd";
import { useStyles } from "./style";

export const ProjectSectionNavigation = ({ active, sections, onChange }: {
  active: string; sections: { key: string; label: string }[]; onChange: (key: string) => void;
}) => {
  const { styles, cx } = useStyles();
  return <>
    <Tabs className={cx(styles.tabs, styles.desktopProjectTabs)} activeKey={active} onChange={onChange} items={sections} />
    <div className={styles.mobileProjectSection}>
      <label htmlFor="project-section">Project section</label>
      <Select id="project-section" aria-label="Project section" value={active} virtual={false}
        onChange={onChange} options={sections.map(section => ({ value: section.key, label: section.label }))} />
    </div>
  </>;
};
