"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Alert, Button, Tag } from "antd";
import { useBuildActions } from "@/providers/build-provider";
import { joinRequestStatusLabel, type ProjectJoinRequest } from "@/lib/projectAdmission";
import { professionalRoleLabel } from "@/lib/careerRoles";
import { useJourneyStyles } from "./styles";

export const HomeJoinRequests = () => {
  const [requests, setRequests] = useState<ProjectJoinRequest[]>([]);
  const [busy, setBusy] = useState("");
  const [failure, setFailure] = useState("");
  const { loadMyJoinRequests, withdrawJoinRequest } = useBuildActions();
  const { styles } = useJourneyStyles();
  const load = async () => {
    try { setRequests(await loadMyJoinRequests()); setFailure(""); }
    catch { setFailure("Join requests could not be loaded."); }
  };
  useEffect(() => {
    let active = true;
    loadMyJoinRequests()
      .then(items => {
        if (active) {
          setRequests(items);
          setFailure("");
        }
      })
      .catch(() => {
        if (active) setFailure("Join requests could not be loaded.");
      });
    return () => { active = false; };
  }, [loadMyJoinRequests]);
  const withdraw = async (request: ProjectJoinRequest) => {
    if (busy) return;
    setBusy(request.id);
    try { await withdrawJoinRequest(request.projectId, request.id, false); await load(); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Could not withdraw request."); }
    finally { setBusy(""); }
  };
  if (!requests.length && !failure) return null;
  return <section className={styles.stack} aria-label="My join requests">
    <div className={styles.sectionHeader}><h2 className={styles.sectionTitle}>My join requests</h2><Button onClick={() => void load()}>Refresh</Button></div>
    {failure && <Alert type="error" title={failure} />}
    {requests.map(request => <article key={request.id} className={styles.panel}>
      <div className={styles.sectionHeader}>
        <div><strong>{request.projectTitle}</strong><p className={styles.small}>{professionalRoleLabel(request.professionalRole)}</p><Tag>{joinRequestStatusLabel(request.status)}</Tag>{request.decisionReason && <p className={styles.small}>{request.decisionReason}</p>}</div>
        {request.status === 0 ? <Button loading={busy === request.id} disabled={!!busy} onClick={() => void withdraw(request)}>Withdraw</Button> : request.status === 1 && <Link href={`/app/build/${request.projectId}`}><Button>Open project</Button></Link>}
      </div>
    </article>)}
  </section>;
};
