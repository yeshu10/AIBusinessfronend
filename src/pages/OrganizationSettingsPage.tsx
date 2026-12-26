import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button, Input, PageHeader, RoleBadge, Select } from "../components";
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
              className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              User Profile
            </Link>
          }
        />

        {statusMessage && (
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#16A34A]">
            {statusMessage}
          </div>
        )}

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
          <h2 className="text-sm font-semibold text-[#0F172A]">Create Organization</h2>
          <form onSubmit={(e) => void handleCreateOrg(e)} className="mt-3 flex flex-wrap gap-3">
            <Input
              type="text"
              required
              minLength={2}
              value={newOrgName}
              onChange={(e) => setNewOrgName(e.target.value)}
              placeholder="New organization name"
              className="min-w-[240px] flex-1"
            />
            <Button type="submit" disabled={creatingOrg}>
              {creatingOrg ? "Creating..." : "Create Organization"}
            </Button>
          </form>
        </section>

        {activeMembership ? (
          <>
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    General Settings &middot; {activeMembership.organization_name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Slug: {activeMembership.organization_slug}
                  </p>
                </div>
                <RoleBadge role={activeMembership.role} />
              </div>

              <form onSubmit={(e) => void handleUpdateOrg(e)} className="mt-4 flex flex-wrap gap-3">
                <Input
                  type="text"
                  required
                  minLength={2}
                  disabled={!canUpdateOrg}
                  value={editOrgName}
                  onChange={(e) => setEditOrgName(e.target.value)}
                  className="min-w-[240px] flex-1"
                />
                {canUpdateOrg && (
                  <Button type="submit" disabled={updatingOrg}>
                    {updatingOrg ? "Saving..." : "Rename Organization"}
                  </Button>
                )}
                {canDeleteOrg && (
                  <Button variant="danger" onClick={() => void handleDeleteOrg()}>
                    Delete Organization
                  </Button>
                )}
              </form>
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">Organization Members</h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Owners have full access; Admins manage members and data; Analysts upload data
                  and access analytics; Viewers are read-only.
                </p>
              </div>

              {canManageMembers && (
                <form
                  onSubmit={(e) => void handleAddMember(e)}
                  className="mt-4 flex flex-wrap gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <Input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Registered user email"
                    className="min-w-[220px] flex-1"
                  />
                  <Select
                    aria-label="New member role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as OrganizationRole)}
                  >
                    {ASSIGNABLE_ROLES.filter((role) => isOwner || role !== "Owner").map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </Select>
                  <Button type="submit" disabled={addingMember}>
                    {addingMember ? "Adding..." : "Add Member"}
                  </Button>
                </form>
              )}

              <div className="mt-4 space-y-2">
                {loadingMembers ? (
                  <div className="py-4 text-xs text-[#64748B]">Loading members...</div>
                ) : (
                  members.map((member) => {
                    const canModifyTarget =
                      canManageMembers && (isOwner || member.role !== "Owner");
                    const canRemoveTarget = canModifyTarget || member.user_id === user?.id;

                    return (
                      <div
                        key={member.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3"
                      >
                        <div>
                          <div className="text-sm font-medium text-[#0F172A]">
                            {member.full_name}{" "}
                            {member.user_id === user?.id && (
                              <span className="text-xs text-[#64748B]">(You)</span>
                            )}
                          </div>
                          <div className="text-xs text-[#64748B]">{member.email}</div>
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
                              className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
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
                              className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs text-[#64748B] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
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
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-sm text-[#64748B]">
            Create an organization above to manage settings and members.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
