"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Award,
  Loader2,
  Plus,
  Save,
  User,
  X,
} from "lucide-react";
import {
  AutoComplete,
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Input,
  InputNumber,
  Progress,
  Row,
  Select,
  Space,
  Spin,
  Tag,
  Tabs,
  Typography,
  Upload,
} from "antd";
import { toast } from "@/components/providers";
import {
  useDeveloperAction,
  useDeveloperState,
} from "@/providers/developer-provider";
import { uploadFile } from "@/utils/fileUpload";
import { CareerRoadmap } from "./CareerRoadmap";
import { IndustryReadinessReport } from "./IndustryReadinessReport";
import { useStyles } from "./style";
import { GithubOutlined } from "@ant-design/icons";
import {
  normalizeSuggestionValues,
  toSuggestionOptions,
} from "./aiSuggestions";

const ProfilePage = () => {
  const [activeTab, setActiveTab] = useState("profile");
  const [draft, setDraft] = useState({
    githubUsername: "",
    avatarUrl: "",
    yearsOfExperience: undefined as number | undefined,
    yearOfStudy: undefined as number | undefined,
    studyLevel: 0,
    bio: "",
    location: "",
    skills: [] as string[],
    goals: [] as string[],
    teamworkRating: 0,
  });
  const [newSkill, setNewSkill] = useState("");
  const [newGoal, setNewGoal] = useState("");
  const [skillQuery, setSkillQuery] = useState("");
  const [goalQuery, setGoalQuery] = useState("");
  const [skillSuggestions, setSkillSuggestions] = useState<string[]>([]);
  const [goalSuggestions, setGoalSuggestions] = useState<string[]>([]);
  const [isSkillSuggestionLoading, setIsSkillSuggestionLoading] = useState(false);
  const [isGoalSuggestionLoading, setIsGoalSuggestionLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const { styles } = useStyles();
  const {
    profile,
    learningPath,
    gamificationSummary,
    currentUser,
    isPending,
    isLearningPathPending,
    isGamificationPending,
    studyLevels,
  } = useDeveloperState();
  const [previousProfile, setPreviousProfile] = useState<typeof profile | null>(null);

  if (profile && profile !== previousProfile) {
    setPreviousProfile(profile);
    setDraft({
      githubUsername: profile.githubUsername ?? "",
      avatarUrl: profile.avatarUrl ?? "",
      yearsOfExperience: profile.yearsOfExperience,
      yearOfStudy: profile.yearOfStudy,
      studyLevel: profile.studyLevel ?? 0,
      bio: profile.bio ?? "",
      location: profile.location ?? "",
      skills: profile.skills ?? [],
      goals: profile.goals ?? [],
      teamworkRating: profile.teamworkRating ?? 0,
    });
  }

  const {
    fetchStudyLevels,
    fetchLearningPathRecommendations,
    fetchMyGamificationSummary,
    getProfileFieldSuggestions,
    upsertMyProfile,
  } = useDeveloperAction();

  useEffect(() => {
    fetchStudyLevels();
    fetchMyGamificationSummary();
  }, []);

  useEffect(() => {
    if (activeTab === "learning" && !learningPath) void fetchLearningPathRecommendations();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "skills" || skillQuery.trim().length < 2) return;
    let isActive = true;
    const timer = window.setTimeout(() => {
      setIsSkillSuggestionLoading(true);

      getProfileFieldSuggestions({
        field: "skill",
        query: skillQuery,
        existingValues: draft.skills,
        maxResults: 8,
      })
        .then((result) => {
          if (!isActive) {
            return;
          }

          setSkillSuggestions(
            normalizeSuggestionValues(
              result.suggestions,
              draft.skills,
              skillQuery,
              8,
            ),
          );
        })
        .catch(() => {
          if (isActive) {
            setSkillSuggestions([]);
          }
        })
        .finally(() => {
          if (isActive) {
            setIsSkillSuggestionLoading(false);
          }
        });
    }, 300);

    return () => {
      isActive = false;
      window.clearTimeout(timer);
    };
  }, [activeTab, skillQuery, draft.skills]);

  useEffect(() => {
    if (activeTab !== "goals" || goalQuery.trim().length < 2) return;
    let isActive = true;
    const timer = window.setTimeout(() => {
      setIsGoalSuggestionLoading(true);

      getProfileFieldSuggestions({
        field: "goal",
        query: goalQuery,
        existingValues: draft.goals,
        maxResults: 6,
      })
        .then((result) => {
          if (!isActive) {
            return;
          }

          setGoalSuggestions(
            normalizeSuggestionValues(result.suggestions, draft.goals, goalQuery, 6),
          );
        })
        .catch(() => {
          if (isActive) {
            setGoalSuggestions([]);
          }
        })
        .finally(() => {
          if (isActive) {
            setIsGoalSuggestionLoading(false);
          }
        });
    }, 300);

    return () => {
      isActive = false;
      window.clearTimeout(timer);
    };
  }, [activeTab, goalQuery, draft.goals]);

  const displayName = useMemo(() => {
    const fullName =
      `${currentUser?.name ?? ""} ${currentUser?.surname ?? ""}`.trim();
    return fullName || currentUser?.userName || "Member";
  }, [
    currentUser?.name,
    currentUser?.surname,
    currentUser?.userName,
  ]);

  const initials = useMemo(() => {
    return displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((item) => item[0])
      .join("")
      .toUpperCase();
  }, [displayName]);

  const currentSkills = draft.skills;
  const currentGoals = draft.goals;

  const handleAddSkill = (value: string) => {
    const normalized = value.trim();
    if (!normalized) {
      return;
    }

    if (
      !draft.skills.some(
        (skill) => skill.toLowerCase() === normalized.toLowerCase(),
      )
    ) {
      setDraft((prev) => ({ ...prev, skills: [...prev.skills, normalized] }));
      toast.success("Skill added", `${normalized} added to draft.`);
    }
    setNewSkill("");
    setSkillQuery("");
  };

  const handleAddGoal = (value: string) => {
    const normalized = value.trim();
    if (!normalized) {
      return;
    }

    if (
      !draft.goals.some(
        (goal) => goal.toLowerCase() === normalized.toLowerCase(),
      )
    ) {
      setDraft((prev) => ({ ...prev, goals: [...prev.goals, normalized] }));
      toast.success("Goal added", "Learning goal added to draft.");
    }
    setNewGoal("");
    setGoalQuery("");
  };

  const handleSaveProfile = async () => {


    if (draft.yearOfStudy !== undefined && draft.yearOfStudy >= 10) {
      toast.error(
        "Invalid year of study",
        "Year of study must be less than 10.",
      );
      return;
    }

    setIsSaving(true);

    try {
      await upsertMyProfile({
        ...profile,
        githubUsername: draft.githubUsername,
        avatarUrl: draft.avatarUrl,
        yearsOfExperience: draft.yearsOfExperience,
        yearOfStudy: draft.yearOfStudy,
        studyLevel: draft.studyLevel,
        bio: draft.bio,
        location: draft.location,
        skills: draft.skills,
        goals: draft.goals,
      });
      toast.success(
        "Profile saved",
        "Your profile has been updated.",
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to save profile.";
      toast.error("Save failed", message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    setIsUploadingAvatar(true);

    try {
      const uploaded = await uploadFile(file, "avatars");
      {
        const nextDraft = { ...draft, avatarUrl: uploaded.url };
        setDraft(nextDraft);

        await upsertMyProfile({
            ...profile,
            githubUsername: nextDraft.githubUsername,
            avatarUrl: nextDraft.avatarUrl,
            yearsOfExperience: nextDraft.yearsOfExperience,
            yearOfStudy: nextDraft.yearOfStudy,
            studyLevel: nextDraft.studyLevel,
            bio: nextDraft.bio,
            location: nextDraft.location,
            skills: nextDraft.skills,
            goals: nextDraft.goals,
          });
      }
      toast.success("Avatar uploaded", "Profile avatar has been updated.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to upload avatar right now.";
      toast.error("Upload failed", message);
    } finally {
      setIsUploadingAvatar(false);
    }
  };


  return (
    <div className={styles.page} data-ai-page="profile">
      <motion.div initial={false} animate={{ opacity: 1, y: 0 }}>
        <Typography.Title level={2} className={styles.pageTitle}>
          My Profile
        </Typography.Title>
        <Typography.Paragraph className={styles.pageSubtitle}>
          Manage your professional role, skills, learning goals, and career progression.
        </Typography.Paragraph>
      </motion.div>

      {(
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          className={styles.profileTabs}
          items={[
            { key: "profile", label: "Profile" },
            { key: "skills", label: "Skills" },
            { key: "goals", label: "Learning Goals" },
            { key: "learning", label: "Learning Path" },
            { key: "readiness", label: "Readiness Report" },
          ]}
        />
      )}

      {(activeTab === "profile") ? (
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Space direction="vertical" size={16} className={styles.fullWidth}>
            <motion.div initial={false} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <Space size={16} align="start" wrap>
                  <Avatar
                    src={
                      (draft.avatarUrl) || undefined
                    }
                    size={72}
                  >
                    {initials}
                  </Avatar>
                  <div>
                    <Typography.Title
                      level={4}
                      className={styles.noMarginTitle}
                    >
                      {displayName}
                    </Typography.Title>
                    <Typography.Text className={styles.mutedText}>
                      {currentUser?.emailAddress || "No email loaded"}
                    </Typography.Text>
                    <div className={styles.badges}>
                      <Link href="/app/build-profile"><Button type="primary">Edit availability & role</Button></Link>
                      <Link href="/app/reviews"><Button>Peer reviews</Button></Link>
                      <Button onClick={() => setActiveTab("readiness")}>View readiness report</Button>
                    </div>
                    <div className={styles.badges}>
                      {(
                        <>
                          <Badge count="Member" color="gold" />
                          <Badge
                            count={`${currentSkills.length} skills`}
                            color="blue"
                          />
                        </>
                      )}
                    </div>
                  </div>
                </Space>
              </Card>
            </motion.div>

            {(
              <>
                <motion.div initial={false} animate={{ opacity: 1, y: 0 }}>
                  <Card
                    title={
                      <Space>
                        <User size={16} /> Profile Details
                      </Space>
                    }
                  >
                    <div className={styles.detailsGrid}>
                      <div>
                        <Typography.Text type="secondary">
                          Years of Experience
                        </Typography.Text>
                        <InputNumber
                          min={0}
                          max={80}
                          value={draft.yearsOfExperience}
                          onChange={(value) =>
                            setDraft((prev) => ({
                              ...prev,
                              yearsOfExperience: value ?? undefined,
                            }))
                          }
                          className={styles.fullControl}
                        />
                      </div>
                      <div>
                        <Typography.Text type="secondary">
                          Year of Study
                        </Typography.Text>
                        <InputNumber
                          min={0}
                          max={9}
                          value={draft.yearOfStudy}
                          onChange={(value) =>
                            setDraft((prev) => ({
                              ...prev,
                              yearOfStudy: value ?? undefined,
                            }))
                          }
                          className={styles.fullControl}
                        />
                      </div>
                      <div>
                        <Typography.Text type="secondary">
                          Study Level
                        </Typography.Text>
                        <Select
                          className={styles.fullControl}
                          value={draft.studyLevel}
                          options={studyLevels.map((item) => ({
                            label: item.label,
                            value: item.value,
                          }))}
                          onChange={(value) =>
                            setDraft((prev) => ({
                              ...prev,
                              studyLevel: value,
                            }))
                          }
                        />
                      </div>
                      <div className={styles.fullSpan}>
                        <Typography.Text type="secondary">
                          Location
                        </Typography.Text>
                        <Input
                          value={draft.location}
                          onChange={(event) =>
                            setDraft((prev) => ({
                              ...prev,
                              location: event.target.value,
                            }))
                          }
                          placeholder="City, Country"
                          data-ai-field="profile-location"
                        />
                      </div>
                      <div className={styles.fullSpan}>
                        <Typography.Text type="secondary">Bio</Typography.Text>
                        <Input.TextArea
                          rows={4}
                          value={draft.bio}
                          onChange={(event) =>
                            setDraft((prev) => ({
                              ...prev,
                              bio: event.target.value,
                            }))
                          }
                          placeholder="Tell teams how you work and what you’re focused on."
                          data-ai-field="profile-bio"
                        />
                      </div>
                      <div className={styles.fullSpan}>
                        <Typography.Text type="secondary">
                          Teamwork Rating (System-calculated)
                        </Typography.Text>
                        <div className={styles.readOnlyRating}>
                          <Typography.Text strong>
                            {draft.teamworkRating.toFixed(1)}/10
                          </Typography.Text>
                          <Typography.Text type="secondary">
                            Based on peer reviews and any past AI simulation results.
                          </Typography.Text>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              </>
            )}
            <Button
              type="primary"
              onClick={handleSaveProfile}
              loading={isSaving || isPending}
              icon={<Save size={14} />}
              block
              data-ai-action="save-profile"
            >
              Save Profile
            </Button>
          </Space>
        </Col>

        <Col xs={24} lg={8}>
          <Space direction="vertical" size={16} className={styles.fullWidth}>
            <motion.div initial={false} animate={{ opacity: 1, y: 0 }}>
              <Card
                title={
                  <Space>
                    <GithubOutlined size={16} />{" "}
                    {"GitHub Integration"}
                  </Space>
                }
              >
                <Space
                  direction="vertical"
                  size={12}
                  className={styles.fullWidth}
                >
                  <Typography.Text type="secondary">Avatar</Typography.Text>
                  <div className={styles.avatarInputRow}>
                    <Upload
                      accept="image/*"
                      showUploadList={false}
                      beforeUpload={(file) => {
                        handleAvatarUpload(file);
                        return false;
                      }}
                    >
                      <Button
                        loading={isUploadingAvatar}
                        icon={<Plus size={14} />}
                      >
                        Upload Avatar
                      </Button>
                    </Upload>
                  </div>
                  {(
                    <Input
                      value={draft.githubUsername}
                      disabled
                      readOnly
                      placeholder="Connected GitHub username"
                      data-ai-field="profile-github-username"
                    />
                  )}
                  {(
                    <Typography.Text type="secondary">GitHub is optional. Connect it when you want to share repository work.</Typography.Text>
                  )}
                  {!draft.githubUsername && <Link href="/github/connect?returnPath=/app/profile"><Button>Connect GitHub</Button></Link>}
                </Space>
              </Card>
            </motion.div>

            {(
              <motion.div initial={false} animate={{ opacity: 1, y: 0 }}>
                <Card
                  title={
                    <Space>
                      <User size={16} /> Your Stats
                    </Space>
                  }
                >
                  <Space
                    direction="vertical"
                    size={12}
                    className={styles.fullWidth}
                  >
                    <div>
                      <div className={styles.statRow}>
                        <Typography.Text type="secondary">
                          Teamwork Rating
                        </Typography.Text>
                        <Typography.Text strong>
                          {draft.teamworkRating.toFixed(1)}/10
                        </Typography.Text>
                      </div>
                      <Progress
                        percent={Math.round(draft.teamworkRating * 10)}
                        showInfo={false}
                      />
                    </div>
                    <div>
                      <div className={styles.statRow}>
                        <Typography.Text type="secondary">
                          Skills
                        </Typography.Text>
                        <Typography.Text strong>
                          {currentSkills.length}
                        </Typography.Text>
                      </div>
                      <Progress percent={Math.min(currentSkills.length * 10, 100)} showInfo={false} />
                    </div>
                  </Space>
                </Card>
              </motion.div>
            )}

            {(
              <motion.div initial={false} animate={{ opacity: 1, y: 0 }}>
                <Card
                  title={
                    <Space>
                      <Award size={16} /> Progress & Badges
                    </Space>
                  }
                  data-ai-section="gamification"
                >
                  <Space
                    direction="vertical"
                    size={12}
                    className={styles.fullWidth}
                  >
                    {isGamificationPending ? (
                      <div className={styles.learningPathLoading}>
                        <Loader2 size={16} className={styles.spinIcon} />
                        <Typography.Text type="secondary">
                          Updating progression...
                        </Typography.Text>
                      </div>
                    ) : null}

                    <div className={styles.gamificationHeader}>
                      <Typography.Text strong>
                        Level {gamificationSummary?.level ?? 1}
                      </Typography.Text>
                      <Typography.Text>
                        {gamificationSummary?.totalPoints ?? 0} pts
                      </Typography.Text>
                    </div>

                    <Progress
                      percent={Math.round(
                        gamificationSummary?.progressPercent ?? 0,
                      )}
                      showInfo={false}
                    />
                    <Typography.Text type="secondary">
                      Next level at{" "}
                      {gamificationSummary?.nextLevelPoints ?? 100} pts
                    </Typography.Text>
                    {gamificationSummary?.careerProgression && <Button onClick={() => setActiveTab("learning")}>View career roadmap</Button>}

                    {gamificationSummary?.badges?.length ? (
                      <div className={styles.badgeGrid}>
                        {gamificationSummary.badges.slice(0, 6).map((badge) => (
                          <Tag key={badge.code} color="gold">
                            {badge.name}
                          </Tag>
                        ))}
                      </div>
                    ) : (
                      <Typography.Text type="secondary">
                        Complete reviews and projects to unlock
                        badges.
                      </Typography.Text>
                    )}
                  </Space>
                </Card>
              </motion.div>
            )}

          </Space>
        </Col>
      </Row>
      ) : null}

      {activeTab === "skills" ? (
        <section className={styles.profileTabPanel} aria-label="Skills">
          <div>
            <Typography.Title level={3} className={styles.tabTitle}>Skills</Typography.Title>
            <Typography.Text type="secondary">Keep your skills current so teams and project recommendations fit you.</Typography.Text>
          </div>
          <div className={styles.tagWrap}>
            {currentSkills.map((skill) => (
              <Tag key={skill} color="gold" className={styles.tag}>
                {skill}
                <button type="button" className={styles.iconButton} onClick={() => setDraft((previous) => ({ ...previous, skills: previous.skills.filter((item) => item !== skill) }))} aria-label={`Remove ${skill}`}>
                  <X size={12} />
                </button>
              </Tag>
            ))}
          </div>
          <div className={styles.inputRow}>
            <AutoComplete className={styles.fullControl} value={newSkill} options={toSuggestionOptions(skillSuggestions)} filterOption={false} onSelect={(value) => handleAddSkill(String(value))} onChange={(value) => { setNewSkill(value); setSkillQuery(value); }}>
              <Input placeholder="Add a skill" onPressEnter={() => handleAddSkill(newSkill)} />
            </AutoComplete>
            <Button icon={<Plus size={14} />} onClick={() => handleAddSkill(newSkill)}>Add</Button>
          </div>
          <div className={styles.suggestWrap}>{skillSuggestions.map((item) => <Button key={item} size="small" onClick={() => handleAddSkill(item)}>+ {item}</Button>)}</div>
          {isSkillSuggestionLoading ? <div className={styles.suggestionLoading}><Spin size="small" /><Typography.Text type="secondary">Loading AI skill suggestions...</Typography.Text></div> : null}
          <Button type="primary" onClick={handleSaveProfile} loading={isSaving || isPending} icon={<Save size={14} />}>Save skills</Button>
        </section>
      ) : null}

      {activeTab === "goals" ? (
        <section className={styles.profileTabPanel} aria-label="Learning goals">
          <div>
            <Typography.Title level={3} className={styles.tabTitle}>Learning Goals</Typography.Title>
            <Typography.Text type="secondary">Set the skills and career habits you want to build next.</Typography.Text>
          </div>
          <div className={styles.goalList}>
            {currentGoals.map((goal) => (
              <div key={goal} className={styles.goalItem}>
                <Typography.Text>{goal}</Typography.Text>
                <button type="button" className={styles.iconButton} onClick={() => setDraft((previous) => ({ ...previous, goals: previous.goals.filter((item) => item !== goal) }))} aria-label={`Remove ${goal}`}><X size={14} /></button>
              </div>
            ))}
          </div>
          <div className={styles.inputRow}>
            <AutoComplete className={styles.fullControl} value={newGoal} options={toSuggestionOptions(goalSuggestions)} filterOption={false} onSelect={(value) => handleAddGoal(String(value))} onChange={(value) => { setNewGoal(value); setGoalQuery(value); }}>
              <Input placeholder="Add a learning goal" onPressEnter={() => handleAddGoal(newGoal)} />
            </AutoComplete>
            <Button icon={<Plus size={14} />} onClick={() => handleAddGoal(newGoal)}>Add</Button>
          </div>
          <div className={styles.suggestWrap}>{goalSuggestions.map((item) => <Button key={item} size="small" onClick={() => handleAddGoal(item)}>+ {item}</Button>)}</div>
          {isGoalSuggestionLoading ? <div className={styles.suggestionLoading}><Spin size="small" /><Typography.Text type="secondary">Loading AI goal suggestions...</Typography.Text></div> : null}
          <Button type="primary" onClick={handleSaveProfile} loading={isSaving || isPending} icon={<Save size={14} />}>Save learning goals</Button>
        </section>
      ) : null}



      {activeTab === "readiness" && <IndustryReadinessReport />}
      {activeTab === "learning" ? (
        <section className={styles.learningTab} aria-label="Learning path">
          <div>
            <Typography.Title level={3} className={styles.tabTitle}>Learning Path</Typography.Title>
            <Typography.Text type="secondary">Your next steps, progress, and earned badges.</Typography.Text>
          </div>
          {gamificationSummary?.careerProgression && <CareerRoadmap progression={gamificationSummary.careerProgression} />}
          <div className={styles.learningLayout}>
            <div className={styles.learningPanel} data-ai-section="gamification">
              <Typography.Title level={4}>Progress & Badges</Typography.Title>
              {isGamificationPending ? <div className={styles.learningPathLoading}><Loader2 size={16} className={styles.spinIcon} /><Typography.Text type="secondary">Updating progression...</Typography.Text></div> : null}
              <div className={styles.gamificationHeader}><Typography.Text strong>Level {gamificationSummary?.level ?? 1}</Typography.Text><Typography.Text>{gamificationSummary?.totalPoints ?? 0} pts</Typography.Text></div>
              <Progress percent={Math.round(gamificationSummary?.progressPercent ?? 0)} showInfo={false} />
              <Typography.Text type="secondary">Next level at {gamificationSummary?.nextLevelPoints ?? 100} pts</Typography.Text>
              {gamificationSummary?.badges?.length ? <div className={styles.badgeGrid}>{gamificationSummary.badges.slice(0, 6).map((badge) => <Tag key={badge.code} color="gold">{badge.name}</Tag>)}</div> : <Typography.Text type="secondary">Complete reviews and projects to unlock badges.</Typography.Text>}
            </div>
            <div className={styles.learningPanel} data-ai-section="learning-path">
              <Typography.Title level={4}>AI Learning Path</Typography.Title>
              {isLearningPathPending ? <div className={styles.learningPathLoading}><Loader2 size={16} className={styles.spinIcon} /><Typography.Text type="secondary">Generating recommendations...</Typography.Text></div> : null}
              {learningPath?.summary ? <Typography.Text>{learningPath.summary}</Typography.Text> : <Typography.Text type="secondary">Save your profile with skills and goals to unlock recommendations.</Typography.Text>}
              {learningPath?.marketSignals?.length ? <div className={styles.marketSignals}>{learningPath.marketSignals.slice(0, 3).map((signal) => <Tag key={signal} color="blue">{signal}</Tag>)}</div> : null}
              {learningPath?.recommendations?.slice(0, 3).map((recommendation) => <div key={`${recommendation.goal}-${recommendation.priority}`} className={styles.learningPathItem}><div className={styles.learningPathHeader}><Typography.Text strong>{recommendation.goal}</Typography.Text><Tag color={recommendation.priority === "high" ? "red" : "gold"}>{recommendation.priority} - {recommendation.estimatedWeeks}w</Tag></div><Typography.Text type="secondary">{recommendation.gapSummary}</Typography.Text>{recommendation.recommendedSkills.length > 0 ? <div className={styles.marketSignals}>{recommendation.recommendedSkills.map((skill) => <Tag key={`${recommendation.goal}-${skill}`}>{skill}</Tag>)}</div> : null}{recommendation.suggestedActions.length > 0 ? <ul className={styles.insights}>{recommendation.suggestedActions.slice(0, 3).map((action) => <li key={`${recommendation.goal}-${action}`}>{action}</li>)}</ul> : null}</div>)}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
};

export default ProfilePage;
