import type { Dispatch, SetStateAction } from "react";
import type { ClinicConfiguration, Provider } from "../../schedule/types";
import type { AvailabilityChange, AvailabilityDraft, AvailabilityRow } from "./types";

type Props = {
  configuration: ClinicConfiguration;
  saving: boolean;
  expanded: Set<string>;
  addingFor: string | null;
  draft: AvailabilityDraft;
  setDraft: Dispatch<SetStateAction<AvailabilityDraft>>;
  rowsFor: (providerId: string) => AvailabilityRow[];
  onAddProvider: () => void;
  onToggle: (providerId: string) => void;
  onMove: (providerId: string, direction: -1 | 1) => void;
  onEdit: (provider: Provider) => void;
  onBeginAvailability: (providerId: string) => void;
  onCancelAvailability: () => void;
  onAddAvailability: (providerId: string) => void;
  onUpdateAvailability: (row: AvailabilityRow, change: AvailabilityChange) => void;
  onRemoveAvailability: (row: AvailabilityRow) => void;
  formatDate: (date: string) => string;
  formatShortDate: (date: string) => string;
  toTime: (minutes: number) => string;
  fromTime: (value: string) => number;
};

export default function ProvidersSection(props: Props) {
  const providers = [...props.configuration.providers].sort((a, b) => a.displayOrder - b.displayOrder);
  return <>
    <div className="admin-panel-header"><div><h2>Providers</h2><p>Keep providers collapsed for a clean overview. Expand one to manage services and availability.</p></div><button type="button" className="primary-button" onClick={props.onAddProvider} disabled={props.saving}>+ Add provider</button></div>
    <div className="admin-list">
      {providers.map((provider, index) => {
        const isExpanded = props.expanded.has(provider.id);
        const rows = props.rowsFor(provider.id);
        const serviceNames = provider.serviceIds.map((id) => props.configuration.services.find((service) => service.id === id)?.name ?? id);
        return <article className={`provider-admin-card ${isExpanded ? "expanded" : ""}`} key={provider.id}>
          <div className="provider-admin-heading">
            <button type="button" className="provider-expand-button" onClick={() => props.onToggle(provider.id)} aria-expanded={isExpanded}>
              <span className="provider-chevron">{isExpanded ? "⌄" : "›"}</span><span><strong>{provider.name}</strong><small>{provider.serviceIds.length} {provider.serviceIds.length === 1 ? "service" : "services"}</small></span>
            </button>
            <div className="provider-card-actions">
              <button type="button" className="icon-order-button" disabled={index === 0 || props.saving} onClick={() => props.onMove(provider.id, -1)} aria-label={`Move ${provider.name} up`}>↑</button>
              <button type="button" className="icon-order-button" disabled={index === providers.length - 1 || props.saving} onClick={() => props.onMove(provider.id, 1)} aria-label={`Move ${provider.name} down`}>↓</button>
              <button type="button" className="secondary-button" onClick={() => props.onEdit(provider)} disabled={props.saving}>Edit</button>
            </div>
          </div>
          {!isExpanded && <div className="provider-collapsed-summary"><div className="provider-service-chips compact">{serviceNames.length ? serviceNames.map((name) => <span key={name}>{name}</span>) : <em>No services assigned</em>}</div><span className="availability-summary">{rows.length} availability {rows.length === 1 ? "block" : "blocks"}</span></div>}
          {isExpanded && <div className="provider-expanded-content">
            <div className="provider-service-chips">{serviceNames.length ? serviceNames.map((name) => <span key={name}>{name}</span>) : <em>No services assigned</em>}</div>
            <div className="availability-header"><div><strong>Availability</strong><span>Add separate blocks for breaks, lunch, or split shifts.</span></div><button type="button" className="secondary-button" onClick={() => props.onBeginAvailability(provider.id)} disabled={props.saving}>+ Add time</button></div>
            <div className="availability-grid">
              {rows.map((row) => <div className="availability-row available" key={`${row.availabilityId}-${row.blockIndex}`}>
                <div className="availability-date"><strong>{props.formatShortDate(row.date)}</strong><span>{props.formatDate(row.date)}</span></div>
                <div className="availability-times"><input type="time" value={props.toTime(row.startMinutes)} onChange={(event) => props.onUpdateAvailability(row, { startMinutes: props.fromTime(event.target.value) })} disabled={props.saving}/><span>to</span><input type="time" value={props.toTime(row.endMinutes)} onChange={(event) => props.onUpdateAvailability(row, { endMinutes: props.fromTime(event.target.value) })} disabled={props.saving}/><button type="button" className="danger-button" onClick={() => props.onRemoveAvailability(row)} disabled={props.saving}>Remove</button></div>
              </div>)}
              {!rows.length && props.addingFor !== provider.id && <div className="availability-empty">No availability configured yet. Add the first time block.</div>}
            </div>
            {props.addingFor === provider.id && <div className="availability-add-editor">
              <div><strong>Add availability</strong><span>Choose a date and one continuous working period.</span></div>
              <label>Date<input type="date" value={props.draft.date} onChange={(event) => props.setDraft((current) => ({ ...current, date: event.target.value }))}/></label>
              <label>Start<input type="time" value={props.toTime(props.draft.startMinutes)} onChange={(event) => props.setDraft((current) => ({ ...current, startMinutes: props.fromTime(event.target.value) }))}/></label>
              <label>End<input type="time" value={props.toTime(props.draft.endMinutes)} onChange={(event) => props.setDraft((current) => ({ ...current, endMinutes: props.fromTime(event.target.value) }))}/></label>
              <div className="availability-add-actions"><button type="button" className="secondary-button" onClick={props.onCancelAvailability}>Cancel</button><button type="button" className="primary-button" onClick={() => props.onAddAvailability(provider.id)} disabled={props.saving}>Add time</button></div>
            </div>}
            <p className="availability-note">Enter separate blocks for split shifts, such as 8:00 AM–12:00 PM and 1:00 PM–5:00 PM.</p>
          </div>}
        </article>;
      })}
      {!providers.length && <div className="availability-empty">No providers configured yet.</div>}
    </div>
  </>;
}