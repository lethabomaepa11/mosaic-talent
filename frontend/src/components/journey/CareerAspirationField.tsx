"use client";

import { Select } from "antd";
import { CAREER_ASPIRATIONS, type CareerAspiration } from "@/lib/careerRoles";
import { useJourneyStyles } from "./styles";

export const CareerAspirationField = ({ value, onChange }: { value?: CareerAspiration; onChange: (role: CareerAspiration) => void }) => {
  const { styles } = useJourneyStyles();
  return <div className={styles.stack}>
    <label htmlFor="career-aspiration">What career are you interested in?</label>
    <Select id="career-aspiration" aria-label="Career aspiration" value={value ?? 0} options={CAREER_ASPIRATIONS} onChange={onChange} virtual={false} />
    <p className={styles.small}>You can change your preference later and choose a specific role when joining a project.</p>
  </div>;
};
