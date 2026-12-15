import type { Dispatch, SetStateAction } from "react";
import type { ClinicConfiguration, ServiceArea, ServiceAreaAssignment } from "../../schedule/types";

type Props = {
  configuration: ClinicConfiguration;
  assignments: ServiceAreaAssignment[];
  assignmentDate: string;
  setAssignmentDate: Dispatch<SetStateAction<string>>;
  assignmentsLoading: boolean;
  saving: boolean;
  hasAvailability: (providerId: string, date: string) => boolean;
  onAssign: (serviceAreaId: string, providerId: string) => void;
  onAdd: () => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onToggleActive: (id: string) => void;
  onEdit: (serviceArea: ServiceArea) => void;
  onDelete: (id: string) => void;
};

export default function ServiceAreasSection(props: Props) {
  const serviceAreas = [...props.configuration.serviceAreas].sort((a, b) => a.displayOrder - b.displayOrder);
  const providers = [...props.configuration.providers].sort((a, b) => a.displayOrder - b.displayOrder);
  return <>
    <div className="service-area-assignment-section">
      <div className="service-area-assignment-header"><div><h3>Daily provider assignments</h3><p>Choose a clinic date, then assign the provider working in each service area. Assignments apply only to that date.</p></div>
        <label className="assignment-date-label" htmlFor="assignment-date">Clinic date<input id="assignment-date" type="date" value={props.assignmentDate} onChange={(event) => props.setAssignmentDate(event.target.value)} disabled={props.assignmentsLoading || props.saving}/></label>
      </div>
      {props.assignmentsLoading ? <div className="availability-empty">Loading assignments…</div> : <div className="service-area-assignment-list">
        {serviceAreas.map((serviceArea) => {
          const assignment = props.assignments.find((item) => item.serviceAreaId === serviceArea.id);
          const assignedProviderId = assignment?.providerId ?? "";
          const providerOptions = providers.filter((provider) => provider.active || provider.id === assignedProviderId);
          const available = assignedProviderId ? props.hasAvailability(assignedProviderId, props.assignmentDate) : false;
          return <div className={`service-area-assignment-row ${serviceArea.active ? "" : "inactive"}`} key={serviceArea.id}>
            <div className="service-area-assignment-name"><strong>{serviceArea.name}</strong><span>{serviceArea.active ? "Active service area" : "Inactive service area"}</span></div>
            <div className="service-area-assignment-provider"><select value={assignedProviderId} onChange={(event) => props.onAssign(serviceArea.id, event.target.value)} disabled={props.saving || !serviceArea.active}><option value="">Unassigned</option>{providerOptions.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}{!provider.active ? " (inactive)" : ""}</option>)}</select>
              {!assignedProviderId ? <span className="assignment-status">No provider assigned</span> : available ? <span className="assignment-status configured">✓ Availability configured</span> : <span className="assignment-status warning">⚠ No availability</span>}
            </div>
          </div>;
        })}
        {!serviceAreas.length && <div className="availability-empty">No service areas configured yet.</div>}
      </div>}
    </div>
    <div className="admin-panel-header"><div><h2>Service Areas</h2><p>These are the scheduling columns. A provider is assigned to a service area for each clinic date.</p></div><button type="button" className="primary-button" onClick={props.onAdd} disabled={props.saving}>+ Add service area</button></div>
    <div className="admin-list">
      {serviceAreas.map((serviceArea, index) => <div className="admin-list-row" key={serviceArea.id}>
        <div><strong>{serviceArea.name}</strong><span>{serviceArea.active ? "Active" : "Inactive"}</span></div>
        <div className="admin-row-actions">
          <button type="button" className="icon-order-button" disabled={index === 0 || props.saving} onClick={() => props.onMove(serviceArea.id, -1)} aria-label={`Move ${serviceArea.name} up`}>↑</button>
          <button type="button" className="icon-order-button" disabled={index === serviceAreas.length - 1 || props.saving} onClick={() => props.onMove(serviceArea.id, 1)} aria-label={`Move ${serviceArea.name} down`}>↓</button>
          <button type="button" className="secondary-button" onClick={() => props.onToggleActive(serviceArea.id)} disabled={props.saving}>{serviceArea.active ? "Deactivate" : "Activate"}</button>
          <button type="button" className="secondary-button" onClick={() => props.onEdit(serviceArea)} disabled={props.saving}>Edit</button>
          <button type="button" className="danger-button" onClick={() => props.onDelete(serviceArea.id)} disabled={props.saving}>Delete</button>
        </div>
      </div>)}
      {!serviceAreas.length && <div className="availability-empty">No service areas configured yet.</div>}
    </div>
  </>;
}