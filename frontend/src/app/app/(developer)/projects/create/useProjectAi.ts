"use client";
import { useState } from "react";
import { Form, type FormInstance } from "antd";
import { toast } from "@/components/providers";
import { useProjectAction } from "@/providers/project-provider";
import type { AiProjectMode } from "@/providers/project-provider/context";
import { buildMarkdownFromTitlePrompt, buildMarkdownPolishPrompt,
  buildSkillsFromContextPrompt, buildSkillsPolishPrompt, normalizeSkills, skillsToFieldValue } from "./aiPromptHelpers";
import { DIFFICULTY_OPTIONS } from "./projectOptions";
import { professionalRoleLabel } from "@/lib/careerRoles";

export const useProjectAi = (form: FormInstance, saveDraft: () => void) => {
  const [isGeneratingSpec, setIsGeneratingSpec] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [mode, setMode] = useState<AiProjectMode>("solo");
  const { aiGenerateProjectSpec } = useProjectAction();
  const descriptionValue = Form.useWatch("description", form);
  const titleValue = Form.useWatch("title", form);
  const skillsValue = Form.useWatch("skills", form);
  const runAiSpec = async (prompt: string, draftMode?: AiProjectMode) => {
    setIsGeneratingSpec(true);
    try {
      const suggestion = await aiGenerateProjectSpec(
        prompt.slice(0, 400),
        String(form.getFieldValue("githubRepo") ?? ""),
        draftMode,
      );

      if (!suggestion) {
        throw new Error("No suggestion received.");
      }
      return suggestion;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to generate project spec.";
      toast.error("AI generation failed", message);
      return undefined;
    } finally {
      setIsGeneratingSpec(false);
    }
  };

  const handleGenerateProject = async () => {
    const usesStarter = mode === "repair" && !form.getFieldValue("githubRepo");
    const difficulty = DIFFICULTY_OPTIONS.find(option => option.value === form.getFieldValue("difficulty"))?.label;
    const role = form.getFieldValue("professionalRole");
    const prompt = [
      aiPrompt.trim(),
      `Skills or stack: ${String(skillsValue ?? "").slice(0, 60)}`,
      `Level: ${difficulty ?? "beginner"}`,
      role ? `Career role: ${professionalRoleLabel(role)}` : "",
      `Title: ${String(titleValue ?? "").slice(0, 40)}`,
    ].filter(Boolean).join("\n");
    const suggestion = await runAiSpec(prompt, mode);
    if (!suggestion) {
      return false;
    }
    if (!suggestion.problemStatement || !suggestion.firstOutcome ||
      suggestion.starterTasks.length < (mode === "group" ? 2 : 1)) {
      toast.error("Incomplete AI draft", "Try generating again. Your existing draft has been retained.");
      return false;
    }

    const difficultyValue = DIFFICULTY_OPTIONS.find(
      (item) => item.label.toLowerCase() === suggestion.difficulty,
    )?.value;

    const starterReference = usesStarter
      ? "\n\n## Starter repository\nDownload [filter.mjs](/project-starters/saved-filter/filter.mjs) and [acceptance.mjs](/project-starters/saved-filter/acceptance.mjs) into the same folder. Run `node --test acceptance.mjs`."
      : "";
    form.setFieldsValue({
      title: suggestion.title,
      description: suggestion.descriptionMarkdown.slice(0, 8000 - starterReference.length) + starterReference,
      problemStatement: suggestion.problemStatement,
      firstOutcome: suggestion.firstOutcome,
      starterTasks: suggestion.starterTasks,
      createStarterTask: false,
      isPublic: mode === "solo" ? false : form.getFieldValue("isPublic"),
      skills: skillsToFieldValue(suggestion.skills),
      difficulty: difficultyValue ?? 1,
      estimatedHoursPerWeek: suggestion.estimatedHoursPerWeek,
    });
    saveDraft();
    toast.success("Draft updated", "Review the project brief, tasks and acceptance tests.");
    return true;
  };

  const handleUseAiForMarkdown = async () => {
    const title = String(titleValue ?? "").trim();
    const description = String(descriptionValue ?? "").trim();
    if (!title && !description) {
      toast.error("Missing context", "Add a title or markdown first.");
      return;
    }

    const prompt = description
      ? buildMarkdownPolishPrompt(aiPrompt, title, description)
      : buildMarkdownFromTitlePrompt(aiPrompt, title);
    const suggestion = await runAiSpec(prompt);
    if (!suggestion?.descriptionMarkdown) {
      return;
    }

    form.setFieldValue("description", suggestion.descriptionMarkdown);
    toast.success("Markdown updated", "Description was updated using AI.");
  };

  const handleUseAiForSkills = async () => {
    const title = String(titleValue ?? "").trim();
    const description = String(descriptionValue ?? "").trim();
    const rawSkills = String(skillsValue ?? "").trim();
    if (!title && !description && !rawSkills) {
      toast.error("Missing context", "Add a title, markdown, or skills first.");
      return;
    }

    const prompt = rawSkills
      ? buildSkillsPolishPrompt(aiPrompt, title, description, rawSkills)
      : buildSkillsFromContextPrompt(aiPrompt, title, description);
    const suggestion = await runAiSpec(prompt);
    const updatedSkills = suggestion?.skills?.length
      ? suggestion.skills
      : normalizeSkills(rawSkills);
    if (updatedSkills.length === 0) {
      return;
    }

    form.setFieldValue("skills", skillsToFieldValue(updatedSkills));
    toast.success("Skills updated", "Skills were updated using AI.");
  };

  return { aiPrompt, setAiPrompt, mode, setMode, isGeneratingSpec, handleGenerateProject,
    handleUseAiForMarkdown, handleUseAiForSkills };
};
