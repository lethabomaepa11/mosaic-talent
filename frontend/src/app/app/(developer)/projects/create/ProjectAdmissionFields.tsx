"use client";

import { Form, Radio } from "antd";

export const ProjectAdmissionFields = () => {
  const form = Form.useFormInstance();
  const isPublic = Form.useWatch("isPublic", form);
  return isPublic ? <Form.Item name="publicAdmissionPolicy" label="How can people join?" initialValue={0}>
    <Radio.Group>
      <Radio value={0}>Automatic joining</Radio>
      <Radio value={1}>Owner or lead approval</Radio>
    </Radio.Group>
  </Form.Item> : null;
};
