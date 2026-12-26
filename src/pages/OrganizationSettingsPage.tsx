import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { PageHeader, RoleBadge } from "../components";
import { useAppError, useAuth } from "../context";
import { DashboardLayout } from "../layouts";
import { organizationService } from "../services";
import type { OrganizationMember, OrganizationRole } from "../types";

const ASSIGNABLE_ROLES: OrganizationRole[] = ["Owner", "Admin", "Analyst", "Viewer"];

export function OrganizationSettingsPage() {
  const {
    user,
    activeOrgId,
    activeMembership,
    setActiveOrgId,
    hasPermission,
    refreshProfile,
  } = useAuth();
  const { reportError, clearError } = useAppError();

  const [newOrgName, setNewOrgName] = useState("");
  const [creatingOrg, setCreatingOrg] = useState(false);

  const [editOrgName, setEditOrgName] = useState(activeMembership?.organization_name ?? "");
  const [updatingOrg, setUpdatingOrg] = useState(false);

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrganizationRole>("Viewer");
  const [addingMember, setAddingMember] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    setEditOrgName(activeMembership?.organization_name ?? "");
  }, [activeMembership?.organization_name]);

  const loadMembers = useCallback(async () => {
    if (!activeOrgId) {
      setMembers([]);
      return;
    }
    setLoadingMembers(true);
    try {
      const data = await organizationService.listMembers(activeOrgId);
      setMembers(data);
    } catch (err) {
      reportError(err);
    } finally {
      setLoadingMembers(false);
    }
  }, [activeOrgId, reportError]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const handleCreateOrg = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreatingOrg(true);
    setStatusMessage(null);
    clearError();

    try {
      const created = await organizationService.create({ name: newOrgName });
      setNewOrgName("");
      await refreshProfile();
      setActiveOrgId(created.id);
      setStatusMessage(`Organization "${created.name}" created.`);
    } catch (err) {
      reportError(err);
    } finally {
      setCreatingOrg(false);
    }
  };

  const handleUpdateOrg = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeOrgId) return;
    setUpdatingOrg(true);
    setStatusMessage(null);
    clearError();

    try {
      const updated = await organizationService.update(activeOrgId, { name: editOrgName });
      await refreshProfile();
      setStatusMessage(`Organization renamed to "${updated.name}".`);
    } catch (err) {
      reportError(err);
    } finally {
      setUpdatingOrg(false);
    }
  };

  const handleDeleteOrg = async () => {
    if (!activeOrgId || !activeMembership) return;
    setStatusMessage(null);
    clearError();

    try {
      await organizationService.remove(activeOrgId);
      await refreshProfile();
      setStatusMessage(`Organization "${activeMembership.organization_name}" deleted.`);
    } catch (err) {
      reportError(err);
    }
  };

  const handleAddMember = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeOrgId) return;
    setAddingMember(true);
    setStatusMessage(null);
    clearError();

    try {
      const added = await organizationService.addMember(activeOrgId, {
        email: inviteEmail,
        role: inviteRole,
      });
      setInviteEmail("");
      setInviteRole("Viewer");
      setMembers((prev) => [...prev, added]);
      setStatusMessage(`Added ${added.email} as ${added.role}.`);
    } catch (err) {
      reportError(err);
    } finally {
      setAddingMember(false);
    }
  };

  const handleRoleChange = async (memberUserId: string, role: OrganizationRole) => {
    if (!activeOrgId) return;
    setStatusMessage(null);
    clearError();

    try {
      const updated = await organizationService.updateMemberRole(activeOrgId, memberUserId, {
        role,
      });
      setMembers((prev) => prev.map((m) => (m.user_id === memberUserId ? updated : m)));
      if (memberUserId === user?.id) {
        await refreshProfile();
      }
      setStatusMessage(`Updated ${updated.email} to ${updated.role}.`);
    } catch (err) {
      reportError(err);
    }
  };

  const handleRemoveMember = async (memberUserId: string) => {
    if (!activeOrgId) return;
    setStatusMessage(null);
    clearError();

    try {
      await organizationService.removeMember(activeOrgId, memberUserId);
      if (memberUserId === user?.id) {
        await refreshProfile();
      } else {
        setMembers((prev) => prev.filter((m) => m.user_id !== memberUserId));
      }
      setStatusMessage("Member removed from organization.");
    } catch (err) {
      reportError(err);
    }
  };

  const canManageMembers = hasPermission("members:manage");
  const canUpdateOrg = hasPermission("org:update");
  const canDeleteOrg = hasPermission("org:delete");
  const isOwner = activeMembership?.role === "Owner";

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Organization Settings"
          description="Create workspaces, manage organization settings, and control role-based membership."
          mode="live_api"
          actions={
            <Link
              to="/profile"
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              User Profile
            </Link>
          }
        />

        {statusMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {statusMessage}
          </div>
        )}

        <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">Create Organization</h2>
          <form onSubmit={(e) => void handleCreateOrg(e)} className="mt-3 flex flex-wrap gap-3">
            <input
              type="text"
              required
              minLength={2}
              value={newOrgName}
              onChange={(e) => setNewOrgName(e.target.value)}
              placeholder="New organization name"
              className="min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={creatingOrg}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {creatingOrg ? "Creating..." : "Create Organization"}
            </button>
          </form>
        </section>

        {activeMembership ? (
          <>
            <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    General Settings &middot; {activeMembership.organization_name}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Slug: {activeMembership.organization_slug}
                  </p>
                </div>
                <RoleBadge role={activeMembership.role} />
              </div>

              <form onSubmit={(e) => void handleUpdateOrg(e)} className="mt-4 flex flex-wrap gap-3">
                <input
                  type="text"
                  required
                  minLength={2}
                  disabled={!canUpdateOrg}
                  value={editOrgName}
                  onChange={(e) => setEditOrgName(e.target.value)}
                  className="min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                />
                {canUpdateOrg && (
                  <button
                    type="submit"
                    disabled={updatingOrg}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {updatingOrg ? "Saving..." : "Rename Organization"}
                  </button>
                )}
                {canDeleteOrg && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteOrg()}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                  >
                    Delete Organization
                  </button>
                )}
              </form>
            </section>

            <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Organization Members</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Owners have full access; Admins manage members and data; Analysts upload data
                  and access analytics; Viewers are read-only.
                </p>
              </div>

              {canManageMembers && (
                <form
                  onSubmit={(e) => void handleAddMember(e)}
                  className="mt-4 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Registered user email"
                    className="min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                  <select
                    aria-label="New member role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as OrganizationRole)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {ASSIGNABLE_ROLES.filter((role) => isOwner || role !== "Owner").map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={addingMember}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {addingMember ? "Adding..." : "Add Member"}
                  </button>
                </form>
              )}

              <div className="mt-4 space-y-2">
                {loadingMembers ? (
                  <div className="py-4 text-xs text-slate-500">Loading members...</div>
                ) : (
                  members.map((member) => {
                    const canModifyTarget =
                      canManageMembers && (isOwner || member.role !== "Owner");
                    const canRemoveTarget = canModifyTarget || member.user_id === user?.id;

                    return (
                      <div
                        key={member.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/40 px-4 py-3"
                      >
                        <div>
                          <div className="text-sm font-medium text-slate-900">
                            {member.full_name}{" "}
                            {member.user_id === user?.id && (
                              <span className="text-xs text-slate-400">(You)</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">{member.email}</div>
                        </div>

                        <div className="flex items-center gap-2">
                          {canModifyTarget ? (
                            <select
                              aria-label={`Role for ${member.email}`}
                              value={member.role}
                              onChange={(e) =>
                                void handleRoleChange(
                                  member.user_id,
                                  e.target.value as OrganizationRole,
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                            >
                              {ASSIGNABLE_ROLES.filter((role) => isOwner || role !== "Owner").map(
                                (role) => (
                                  <option key={role} value={role}>
                                    {role}
                                  </option>
                                ),
                              )}
                            </select>
                          ) : (
                            <RoleBadge role={member.role} />
                          )}

                          {canRemoveTarget && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(member.user_id)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                            >
                              {member.user_id === user?.id ? "Leave" : "Remove"}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Create an organization above to manage settings and members.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
