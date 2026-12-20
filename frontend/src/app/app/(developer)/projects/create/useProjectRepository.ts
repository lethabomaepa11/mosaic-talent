"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Form, type FormInstance } from "antd";
import { toast } from "@/components/providers";
import { useProjectAction } from "@/providers/project-provider";
import { useAuthAction } from "@/providers/auth-provider";
import type { IRepoSafetyResult } from "@/providers/project-provider/context";

export const useProjectRepository = (form: FormInstance, enabled: boolean) => {
  const [repoForm] = Form.useForm();
  const lastAutofilledTitle = useRef("");
  const { beginGithubConnection } = useAuthAction();
  const { getGithubConnectionStatus, getMyGithubRepositories, createGithubRepository,
    getRepositoryReadme, scanRepoSafetyByGithubUrl } = useProjectAction();
  const selectedGithubRepo = Form.useWatch("githubRepo", form);
  const [isLoadingReadme, setIsLoadingReadme] = useState(false);
  const [githubContextLoaded, setGithubContextLoaded] = useState(false);
  const [githubStatusLoaded, setGithubStatusLoaded] = useState(false);
  const [isRepoCreateOpen, setIsRepoCreateOpen] = useState(false);
  const [isRepoCreating, setIsRepoCreating] = useState(false);
  const [repoSafetyResolvedUrl, setRepoSafetyResolvedUrl] = useState<string>();
  const [repoSafetyResultValue, setRepoSafetyResultValue] = useState<IRepoSafetyResult>();
  const [repoSafetyErrorValue, setRepoSafetyErrorValue] = useState("");
  const [githubConnection, setGithubConnection] = useState({
    isConnected: false,
    githubUsername: "",
  });
  const [githubRepos, setGithubRepos] = useState<
    Array<{
      fullName: string;
      name: string;
      isPrivate: boolean;
    }>
  >([]);

  const repoOptions = useMemo(
    () =>
      githubRepos.map((repo) => {
        const repoKey = repo.fullName || repo.name;
        return {
          value: repoKey,
          label: `${repoKey}${repo.isPrivate ? " (private)" : ""}`,
        };
      }),
    [githubRepos],
  );
  const isGithubLoading = enabled && !githubContextLoaded;
  const isGithubStatusLoading = enabled && !githubStatusLoaded;

  const resolveSelectedRepoUrl = useCallback(
    (value: string) => {
      const selected = githubRepos.find((repo) => {
        const repoKey = repo.fullName || repo.name;
        return repoKey === value;
      });

      if (selected?.fullName) {
        return `https://github.com/${selected.fullName}`;
      }

      return value.startsWith("https://github.com/") ? value : "";
    },
    [githubRepos],
  );
  const selectedRepoUrl = selectedGithubRepo
    ? resolveSelectedRepoUrl(String(selectedGithubRepo))
    : "";
  const repoSafetyResolved = Boolean(selectedRepoUrl) && repoSafetyResolvedUrl === selectedRepoUrl;
  const repoSafetyResult = repoSafetyResolved ? repoSafetyResultValue : undefined;
  const repoSafetyError = !githubConnection.isConnected || !selectedGithubRepo
    ? ""
    : !selectedRepoUrl
      ? "Select a repository from the list to run safety checks."
      : repoSafetyResolved
        ? repoSafetyErrorValue
        : "";
  const isRepoSafetyChecking =
    Boolean(githubConnection.isConnected && selectedRepoUrl) && !repoSafetyResolved;

  const fetchGithubContext = useCallback(async () => {
    const status = await getGithubConnectionStatus();
    const repositories = status.isConnected ? await getMyGithubRepositories() : [];
    return { status, repositories };
  }, [getGithubConnectionStatus, getMyGithubRepositories]);

  const applyGithubContext = useCallback(
    ({ status, repositories }: Awaited<ReturnType<typeof fetchGithubContext>>) => {
      setGithubConnection(status);
      setGithubStatusLoaded(true);
      setGithubRepos(repositories);
      if (!status.isConnected) {
        form.setFieldValue("githubRepo", undefined);
      }
    },
    [form],
  );

  const reportGithubContextError = useCallback((error: unknown) => {
    setGithubStatusLoaded(true);
    const message =
      error instanceof Error ? error.message : "Failed to load GitHub context.";
    toast.error("GitHub unavailable", message);
  }, []);

  const loadGithubContext = useCallback(async () => {
    try {
      applyGithubContext(await fetchGithubContext());
    } catch (error) {
      reportGithubContextError(error);
    } finally {
      setGithubContextLoaded(true);
    }
  }, [applyGithubContext, fetchGithubContext, reportGithubContextError]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchGithubContext()
      .then((context) => {
        if (active) applyGithubContext(context);
      })
      .catch((error) => {
        if (active) reportGithubContextError(error);
      })
      .finally(() => {
        if (active) setGithubContextLoaded(true);
      });
    return () => { active = false; };
  }, [enabled, fetchGithubContext, applyGithubContext, reportGithubContextError]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const isGithubConnected = params.get("githubConnected");
    const githubConnectError = params.get("githubConnectError");
    if (isGithubConnected === "1") {
      toast.success("GitHub connected", "Your GitHub account is now connected.");
      fetchGithubContext()
        .then((context) => {
          if (active) applyGithubContext(context);
        })
        .catch((error) => {
          if (active) reportGithubContextError(error);
        })
        .finally(() => {
          if (active) setGithubContextLoaded(true);
        });
    }
    if (isGithubConnected === "0" && githubConnectError) {
      toast.error("GitHub connect failed", githubConnectError);
    }

    if (isGithubConnected !== null || githubConnectError !== null) {
      params.delete("githubConnected");
      params.delete("githubConnectError");
      const query = params.toString();
      const nextUrl = query
        ? `${window.location.pathname}?${query}`
        : window.location.pathname;
      window.history.replaceState({}, "", nextUrl);
    }
    return () => { active = false; };
  }, [fetchGithubContext, applyGithubContext, reportGithubContextError]);

  useEffect(() => {
    const selectedRepo = githubRepos.find((repo) => (repo.fullName || repo.name) === selectedGithubRepo);
    if (!selectedRepo) {
      lastAutofilledTitle.current = "";
      return;
    }

    const currentTitle = String(form.getFieldValue("title") ?? "").trim();
    if (!currentTitle || currentTitle === lastAutofilledTitle.current) {
      form.setFieldValue("title", selectedRepo.name);
      lastAutofilledTitle.current = selectedRepo.name;
    }
  }, [selectedGithubRepo, githubRepos, form]);

  useEffect(() => {
    if (!githubConnection.isConnected || !selectedGithubRepo || !selectedRepoUrl) {
      return;
    }

    let isActive = true;
    scanRepoSafetyByGithubUrl(selectedRepoUrl)
      .then((scan) => {
        if (!isActive) {
          return;
        }

        setRepoSafetyResultValue(scan?.result);
        setRepoSafetyErrorValue("");
        setRepoSafetyResolvedUrl(selectedRepoUrl);
      })
      .catch((error) => {
        if (!isActive) {
          return;
        }

        setRepoSafetyResultValue(undefined);
        setRepoSafetyErrorValue(
          error instanceof Error ? error.message : "Repository safety scan failed.",
        );
        setRepoSafetyResolvedUrl(selectedRepoUrl);
      });

    return () => {
      isActive = false;
    };
  }, [selectedGithubRepo, selectedRepoUrl, githubConnection.isConnected, scanRepoSafetyByGithubUrl]);

  const handleConnectGithub = async () => {
    try {
      const url = await beginGithubConnection("/app/projects/create");
      window.location.assign(url);
    } catch {
      toast.error("GitHub unavailable", "You can continue without GitHub and try connecting again later.");
    }
  };

  const handleCreateRepository = async () => {
    try {
      const values = await repoForm.validateFields();
      setIsRepoCreating(true);
      const created = await createGithubRepository({
        name: values.name,
        description: values.description,
        isPrivate: Boolean(values.isPrivate),
      });

      setGithubContextLoaded(false);
      setGithubStatusLoaded(false);
      await loadGithubContext();
      if (created) {
        form.setFieldValue("githubRepo", created.fullName || created.name);
      }
      repoForm.resetFields();
      setIsRepoCreateOpen(false);
      toast.success("Repository created", "New GitHub repository is ready.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to create GitHub repository.";
      toast.error("Repository creation failed", message);
    } finally {
      setIsRepoCreating(false);
    }
  };

  const handleUseReadme = async () => {
    const repoKey = String(form.getFieldValue("githubRepo") ?? "");
    if (!repoKey) {
      toast.error("Select repository", "Choose a repository first.");
      return;
    }

    setIsLoadingReadme(true);
    try {
      const readme = await getRepositoryReadme(repoKey);
      if (!readme?.content) {
        throw new Error("README was empty.");
      }

      form.setFieldValue("description", readme.content);
      toast.success("README copied", "Project description has been filled from README.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not load README content.";
      toast.error("README load failed", message);
    } finally {
      setIsLoadingReadme(false);
    }
  };

  return { repoForm, isGithubLoading, isGithubStatusLoading, isRepoCreateOpen,
    setIsRepoCreateOpen, isRepoCreating, isRepoSafetyChecking, repoSafetyError,
    repoSafetyResult, isLoadingReadme, githubConnection, repoOptions, selectedGithubRepo,
    resolveSelectedRepoUrl, loadGithubContext, handleConnectGithub,
    handleCreateRepository, handleUseReadme };
};
