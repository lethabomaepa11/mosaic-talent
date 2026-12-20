import { Button, Form, Input, Select, Typography } from "antd";
import { PROFESSIONAL_ROLES } from "@/lib/careerRoles";
import { useStyles } from "./style";

export function ProjectStarterTasks() {
  const { styles } = useStyles();
  return (
    <Form.List name="starterTasks">
      {(fields, { remove }) => fields.length ? (
        <section className={styles.card} aria-label="Starter tasks">
          <Typography.Title level={3}>Starter tasks</Typography.Title>
          {fields.map(({ key, name }) => (
            <section key={key} className={styles.sectionField} aria-label={`Starter task ${name + 1}`}>
              <Form.Item name={[name, "title"]} label={`Task ${name + 1} title`}
                rules={[{ required: true, whitespace: true, max: 160 }]}>
                <Input maxLength={160} />
              </Form.Item>
              <Form.Item name={[name, "description"]} label="Task description"
                rules={[{ required: true, whitespace: true, max: 2000 }]}>
                <Input.TextArea autoSize maxLength={2000} />
              </Form.Item>
              <Form.Item name={[name, "acceptanceCriteria"]} label="Acceptance tests"
                rules={[{ required: true, whitespace: true, max: 2000 }]}>
                <Input.TextArea autoSize maxLength={2000} />
              </Form.Item>
              <Form.Item name={[name, "professionalRole"]} label="Professional role (optional)">
                <Select allowClear virtual={false} options={PROFESSIONAL_ROLES} placeholder="Open to any role" />
              </Form.Item>
              <Button onClick={() => remove(name)}>Remove task {name + 1}</Button>
            </section>
          ))}
        </section>
      ) : null}
    </Form.List>
  );
}
