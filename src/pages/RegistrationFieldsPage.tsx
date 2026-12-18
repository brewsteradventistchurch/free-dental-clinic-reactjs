import { useEffect, useState } from "react";
import { getConfiguration, updateRegistrationFieldSection } from "../api/configurationApi";
import type { ClinicConfiguration, RegistrationFieldLists, RegistrationFieldOption } from "../schedule/types";
import { useStatusNotification } from "../components/StatusNotification";
import "./RegistrationFieldsPage.css";

const definitions = [
  { key: "bookingStatuses", title: "Booking status" },
  { key: "requestSources", title: "Source of request" },
  { key: "preferredLanguages", title: "Language" },
  { key: "states", title: "State" },
  { key: "communityFollowUps", title: "Community follow-up" },
] as const;
const usStates = ["Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming"];

type ListKey = typeof definitions[number]["key"];

function makeOptions(names: string[]): RegistrationFieldOption[] {
  return names.map((name, displayOrder) => ({ id: crypto.randomUUID(), name, active: true, displayOrder }));
}

function legacyOptions(configuration: ClinicConfiguration): RegistrationFieldLists {
  const states = makeOptions(usStates).map((state) => ({ ...state, id: state.name }));
  return {
    bookingStatuses: configuration.bookingStatuses.map((item) => ({ ...item })),
    requestSources: makeOptions(configuration.requestSources),
    preferredLanguages: makeOptions(configuration.preferredLanguages),
    states,
    communityFollowUps: makeOptions(configuration.communityFollowUps),
    defaultStateId: states.find((state) => state.name === "Washington")?.id ?? "",
  };
}

export default function RegistrationFieldsPage() {
  const [lists, setLists] = useState<RegistrationFieldLists | null>(null);
  const [editing, setEditing] = useState<{ key: ListKey; id: string } | null>(null);
  const [editName, setEditName] = useState("");
  const [adding, setAdding] = useState<ListKey | null>(null);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const notification = useStatusNotification();

  useEffect(() => {
    let cancelled = false;
    getConfiguration().then((configuration) => {
      if (!cancelled) setLists(configuration.registrationFields ?? legacyOptions(configuration));
    }).catch((error: unknown) => {
      if (!cancelled) notification.error(error instanceof Error ? error.message : "Unable to load registration field lists.");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function saveSection(key: ListKey, updated: RegistrationFieldLists, successMessage: string) {
    if (saving) return false;
    setSaving(true);
    try {
      if (key === "states" && !updated.states.some((state) => state.id === updated.defaultStateId && state.active)) {
        updated = { ...updated, defaultStateId: updated.states.find((state) => state.active)?.id ?? "" };
      }
      const saved = await updateRegistrationFieldSection(key, updated);
      setLists(saved.registrationFields ?? updated);
      notification.success(successMessage);
      return true;
    } catch (error) {
      notification.error(error instanceof Error ? error.message : "Unable to update registration fields.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function changeOption(key: ListKey, id: string, change: Partial<RegistrationFieldOption>) {
    if (!lists || saving) return;
    const updated: RegistrationFieldLists = {
      ...lists,
      [key]: lists[key].map((item) => item.id === id ? {
        ...item,
        ...change,
        ...(key === "states" && change.name ? { id: change.name } : {}),
      } : item),
      ...(key === "states" && lists.defaultStateId === id && change.name
        ? { defaultStateId: change.name }
        : key === "states" && lists.defaultStateId === id && change.active === false
          ? { defaultStateId: lists.states.find((state) => state.id !== id && state.active)?.id ?? "" }
          : {}),
    };
    const title = definitions.find((item) => item.key === key)?.title ?? "Registration fields";
    await saveSection(key, updated, `${title} updated.`);
  }

  async function removeOption(key: ListKey, id: string) {
    if (!lists || saving) return;
    const remaining = lists[key].filter((item) => item.id !== id);
    const updated: RegistrationFieldLists = {
      ...lists,
      [key]: remaining.map((item, displayOrder) => ({ ...item, displayOrder })),
      ...(key === "states" && lists.defaultStateId === id
        ? { defaultStateId: remaining.find((item) => item.active)?.id ?? "" }
        : {}),
    };
    const title = definitions.find((item) => item.key === key)?.title ?? "Registration fields";
    await saveSection(key, updated, `${title} value deleted.`);
  }

  async function addOption(key: ListKey) {
    const name = newName.trim();
    if (!name || !lists || saving) return;
    if (lists[key].some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      notification.error("That value is already in this list.");
      return;
    }
    const item = { id: key === "states" ? name : crypto.randomUUID(), name, active: true, displayOrder: lists[key].length };
    const updated: RegistrationFieldLists = {
      ...lists,
      [key]: [...lists[key], item],
      ...(key === "states" && !lists.defaultStateId ? { defaultStateId: item.id } : {}),
    };
    const title = definitions.find((entry) => entry.key === key)?.title ?? "Registration fields";
    if (await saveSection(key, updated, `${title} value added.`)) {
      setNewName("");
      setAdding(null);
    }
  }

  return <main className="registration-fields-page">
    <div className="page-heading"><div><span className="eyebrow">Configuration</span><h1>Registration fields</h1><p>Changes are saved as you add, edit, activate, or delete a value.</p></div></div>
    {loading && <div className="admin-panel">Loading registration fields…</div>}
    {lists && <div className="registration-field-groups">
      {definitions.map(({ key, title }) => <section className="admin-panel registration-field-group" key={key}>
        <header><div><h2>{title}</h2><p>Inactive choices stay configured but are hidden from registration.</p></div><button type="button" className="secondary-button" disabled={saving} onClick={() => { setAdding(key); setNewName(""); }}>Add value</button></header>
        {key === "states" && <label className="default-state">Default state<select disabled={saving} value={lists.defaultStateId} onChange={(event) => void saveSection("states", { ...lists, defaultStateId: event.target.value }, "Default state updated.")}><option value="">No default</option>{lists.states.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        {adding === key && <form className="add-field-option" onSubmit={(event) => { event.preventDefault(); void addOption(key); }}><input autoFocus disabled={saving} value={newName} onChange={(event) => setNewName(event.target.value)} aria-label={`New ${title.toLowerCase()}`} placeholder="Enter a value"/><button className="primary-button" type="submit" disabled={saving}>Add</button><button className="secondary-button" type="button" disabled={saving} onClick={() => setAdding(null)}>Cancel</button></form>}
        <ul>{lists[key].slice().sort((a, b) => a.displayOrder - b.displayOrder).map((item) => <li key={item.id} className={!item.active ? "inactive" : ""}>
          {editing?.key === key && editing.id === item.id ? <input className="edit-field-name" autoFocus disabled={saving} value={editName} onChange={(event) => setEditName(event.target.value)} aria-label={`Edit ${title.toLowerCase()}`} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); if (editName.trim()) void changeOption(key, item.id, { name: editName.trim() }).then(() => setEditing(null)); } if (event.key === "Escape") setEditing(null); }} /> : <span className="field-option-name">{item.name}</span>}
          <label className="field-active"><input type="checkbox" disabled={saving} checked={item.active} onChange={(event) => void changeOption(key, item.id, { active: event.target.checked })}/><span>Active</span></label>
          {editing?.key === key && editing.id === item.id ? <button className="field-action" type="button" disabled={saving} onClick={async () => { if (editName.trim()) await changeOption(key, item.id, { name: editName.trim() }); setEditing(null); }}>Done</button> : <button className="field-action" type="button" disabled={saving} onClick={() => { setEditing({ key, id: item.id }); setEditName(item.name); }}>Edit</button>}
          <button className="field-action delete" type="button" disabled={saving} onClick={() => void removeOption(key, item.id)}>Delete</button>
        </li>)}</ul>
        {!lists[key].length && <p className="empty-field-list">No values configured.</p>}
      </section>)}
    </div>}
  </main>;
}