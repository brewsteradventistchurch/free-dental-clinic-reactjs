import type { Service } from "../../schedule/types";

type Props = {
  services: Service[];
  saving: boolean;
  onAdd: () => void;
  onEdit: (service: Service) => void;
  onDelete: (id: string) => void;
};

export default function ServicesSection({ services, saving, onAdd, onEdit, onDelete }: Props) {
  const orderedServices = [...services].sort((a, b) => a.displayOrder - b.displayOrder);

  return <>
    <div className="admin-panel-header">
      <div>
        <h2>Services</h2>
        <p>These are the services staff can schedule. Duration is the default appointment length.</p>
      </div>
      <button type="button" className="primary-button" onClick={onAdd} disabled={saving}>+ Add service</button>
    </div>
    <div className="admin-list">
      {orderedServices.map((service) => <div className="admin-list-row" key={service.id}>
        <div>
          <strong>{service.name}</strong>
          <span>{service.defaultDurationMinutes} minute default</span>
        </div>
        <div className="admin-row-actions">
          <button type="button" className="secondary-button" onClick={() => onEdit(service)} disabled={saving}>Edit</button>
          <button type="button" className="danger-button" onClick={() => onDelete(service.id)} disabled={saving}>Delete</button>
        </div>
      </div>)}
      {!services.length && <div className="availability-empty">No services configured yet.</div>}
    </div>
  </>;
}