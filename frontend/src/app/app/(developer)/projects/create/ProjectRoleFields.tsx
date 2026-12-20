"use client";

import { Alert, Checkbox, Form, InputNumber, Select, Typography } from "antd";
import { PROFESSIONAL_ROLES } from "@/lib/careerRoles";
import { useStyles } from "./style";

export const ProjectRoleFields = () => {
  const form = Form.useFormInstance();
  const planned = Form.useWatch("useRolePlan", form);
  const businessAnalyst = Form.useWatch(["rolePlan", "businessAnalyst"], form) ?? 1;
  const softwareDeveloper = Form.useWatch(["rolePlan", "softwareDeveloper"], form) ?? 2;
  const qualityAssurance = Form.useWatch(["rolePlan", "qualityAssurance"], form) ?? 1;
  const total = businessAnalyst + softwareDeveloper + qualityAssurance;
  const missing = PROFESSIONAL_ROLES.filter((_, index) => [businessAnalyst, softwareDeveloper, qualityAssurance][index] === 0);
  const { styles } = useStyles();
  return <section className={styles.card} aria-label="Team roles">
    <Typography.Title level={4} className={styles.aiTitle}>Team roles</Typography.Title>
    <Form.Item name="professionalRole" label="Your project role" rules={[{ required: true, message: "Choose your professional role in this project." }]}>
      <Select virtual={false} placeholder="Choose a role" options={PROFESSIONAL_ROLES} />
    </Form.Item>
    <Form.Item name="useRolePlan" valuePropName="checked" extra="Set a target team composition to help people find available roles.">
      <Checkbox>Plan role slots</Checkbox>
    </Form.Item>
    {planned && <div className={styles.twoCol}>
      <Form.Item name={["rolePlan", "businessAnalyst"]} label="Business Analyst slots" initialValue={1} rules={[{ required: true }]}><InputNumber min={0} max={8} precision={0} /></Form.Item>
      <Form.Item name={["rolePlan", "softwareDeveloper"]} label="Software Developer slots" initialValue={2} rules={[{ required: true }]}><InputNumber min={0} max={8} precision={0} /></Form.Item>
      <Form.Item name={["rolePlan", "qualityAssurance"]} label="QA Tester slots" initialValue={1} rules={[{ required: true }]}><InputNumber min={0} max={8} precision={0} /></Form.Item>
      <Typography.Paragraph type="secondary">Choose two to eight total slots, including your own role. You decide the balance based on the work.</Typography.Paragraph>
      {total < 2 || total > 8 ? <Alert type="warning" title="Choose between two and eight total slots." /> : missing.length > 0 && <Alert type="info" title={`No slots planned for ${missing.map(role => role.label).join(" or ")}.`} description="Consider whether those skills are needed for your project." />}
    </div>}
  </section>;
};
