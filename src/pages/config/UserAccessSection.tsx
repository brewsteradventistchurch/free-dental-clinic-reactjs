import type { AdminUser, AdminUserRole } from "../../api/adminUsersApi";

type Props = {
  users: AdminUser[];
  currentUserId?: string;
  loading: boolean;
  saving: boolean;
  userName: (user: AdminUser) => string;
  formatDate: (date: string) => string;
  sortApprovedUsers: (users: AdminUser[]) => AdminUser[];
  onApprove: (id: string) => void;
  onDeny: (id: string) => void;
  onChangeRole: (id: string, role: AdminUserRole) => void;
  onChangeActive: (user: AdminUser, active: boolean) => void;
};

export default function UserAccessSection({ users, currentUserId, loading, saving, userName, formatDate, sortApprovedUsers, onApprove, onDeny, onChangeRole, onChangeActive }: Props) {
  const pending = users.filter((user) => user.status === "PENDING");
  const approved = sortApprovedUsers(users.filter((user) => user.status === "APPROVED"));
  const denied = users.filter((user) => user.status === "DENIED").sort((a, b) => userName(a).localeCompare(userName(b)));

  return <>
    <div className="admin-panel-header"><div><h2>User Access</h2><p>Approve new clinic volunteers and manage access for existing users.</p></div></div>
    {loading ? <div className="availability-empty">Loading user accounts…</div> : <>
      <div className="user-access-group">
        <div className="user-access-group-header"><div><h3>Pending approval</h3><p>New Google accounts waiting for clinic approval.</p></div><span className="user-count">{pending.length}</span></div>
        <div className="user-access-list">
          {pending.sort((a, b) => b.createdDate.localeCompare(a.createdDate)).map((account) => <div className="user-access-row" key={account.id}>
            <div className="user-access-identity"><strong>{userName(account)}</strong><span>{account.email}</span><small>Requested {formatDate(account.createdDate)}</small></div>
            <div className="user-row-actions"><button type="button" className="primary-button" onClick={() => onApprove(account.id)} disabled={saving}>Approve</button><button type="button" className="danger-button" onClick={() => onDeny(account.id)} disabled={saving}>Deny</button></div>
          </div>)}
          {!pending.length && <div className="availability-empty">No users are waiting for approval.</div>}
        </div>
      </div>

      <div className="user-access-group">
        <div className="user-access-group-header"><div><h3>Approved users</h3><p>Active accounts appear first. Disabled accounts remain here for easy reactivation.</p></div><span className="user-count">{approved.length}</span></div>
        <div className="user-access-list">
          {approved.map((account) => {
            const isCurrentAdmin = account.id === currentUserId;
            return <div className={`user-access-row ${account.active ? "" : "disabled"}`} key={account.id}>
              <div className="user-access-identity"><strong>{userName(account)}</strong><span>{account.email}</span>{!account.active && <small className="user-disabled-note">Disabled</small>}</div>
              <div className="user-access-controls">
                <label className="user-role-field"><span>Role</span><select value={account.role} onChange={(event) => onChangeRole(account.id, event.target.value as AdminUserRole)} disabled={saving || isCurrentAdmin}><option value="VOLUNTEER">Volunteer</option><option value="ADMIN">Administrator</option></select></label>
                <label className="user-active-label" title={isCurrentAdmin ? "You cannot change your own account access." : undefined}><input type="checkbox" checked={account.active} onChange={(event) => onChangeActive(account, event.target.checked)} disabled={saving || isCurrentAdmin}/><span>Active</span></label>
              </div>
            </div>;
          })}
          {!approved.length && <div className="availability-empty">No approved users yet.</div>}
        </div>
      </div>

      <div className="user-access-group">
        <div className="user-access-group-header"><div><h3>Denied users</h3><p>Previously denied accounts can be approved later if appropriate.</p></div><span className="user-count">{denied.length}</span></div>
        <div className="user-access-list">
          {denied.map((account) => <div className="user-access-row disabled" key={account.id}>
            <div className="user-access-identity"><strong>{userName(account)}</strong><span>{account.email}</span><small className="user-disabled-note">Denied</small></div>
            <div className="user-row-actions"><button type="button" className="primary-button" onClick={() => onApprove(account.id)} disabled={saving}>Approve</button></div>
          </div>)}
          {!denied.length && <div className="availability-empty">No denied users.</div>}
        </div>
      </div>
    </>}
  </>;
}