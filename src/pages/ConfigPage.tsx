import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import {
  getConfiguration,
  updateProviders,
  updateServices,
  updateServiceAreas,
} from "../api/configurationApi";
import {
  deleteProviderAvailability,
  deleteServiceAreaAssignment,
  getProviderAvailability,
  getServiceAreaAssignments,
  saveProviderAvailability,
  saveServiceAreaAssignment,
} from "../api/scheduling";
import {
  approveAdminUser,
  denyAdminUser,
  getAdminUsers,
  updateAdminUserActive,
  updateAdminUserRole,
  type AdminUser,
  type AdminUserRole,
} from "../api/adminUsersApi";
import type {
  ClinicConfiguration,
  Provider,
  ProviderAvailability,
  Service,
  ServiceArea,
  ServiceAreaAssignment,
} from "../schedule/types";
import "./ConfigPage.css";
import { useStatusNotification } from "../components/StatusNotification";
import ServicesSection from "./config/ServicesSection";
import UserAccessSection from "./config/UserAccessSection";
import ProvidersSection from "./config/ProvidersSection";
import ServiceAreasSection from "./config/ServiceAreasSection";
import RegistrationFieldsPage from "./RegistrationFieldsPage";

function formatDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);

  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function formatShortDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);

  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(year, month - 1, day));
}

function toTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(
    2,
    "0",
  )}`;
}

function fromTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);

  return hours * 60 + minutes;
}

function todayString() {
  const date = new Date();

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1,
  ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function sortServices(services: Service[]) {
  return [...services].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
}

function sortProviders(providers: Provider[]) {
  return [...providers].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
}

function sortServiceAreas(serviceAreas: ServiceArea[]) {
  return [...serviceAreas].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
}

type AvailabilityRow = {
  availabilityId: string;
  providerId: string;
  date: string;
  blockIndex: number;
  startMinutes: number;
  endMinutes: number;
};

export default function ConfigPage() {
  const { user } = useAuth();
  const notification = useStatusNotification();

  const [configuration, setConfiguration] =
    useState<ClinicConfiguration | null>(null);

  const [providerAvailability, setProviderAvailability] =
    useState<ProviderAvailability[]>([]);

  const [serviceAreaAssignments, setServiceAreaAssignments] =
    useState<ServiceAreaAssignment[]>([]);

  const [assignmentDate, setAssignmentDate] =
    useState(todayString());

  const [assignmentsLoading, setAssignmentsLoading] =
    useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const setMessage = (message: string) => message ? notification.success(message) : notification.clear();
  const setError = (message: string) => message ? notification.error(message) : notification.clear();

  const [section, setSection] = useState<
    "services" | "providers" | "serviceAreas" | "users" | "registrationFields"
  >("services");

  const [editingService, setEditingService] =
    useState<Service | null>(null);

  const [serviceDurationDraft, setServiceDurationDraft] =
    useState("");

  const [editingProvider, setEditingProvider] =
    useState<Provider | null>(null);

  const [expandedProviders, setExpandedProviders] =
    useState<Set<string>>(new Set());

  const [adminUsers, setAdminUsers] =
    useState<AdminUser[]>([]);

  const [usersLoading, setUsersLoading] =
    useState(false);

  const [editingServiceArea, setEditingServiceArea] =
    useState<ServiceArea | null>(null);

  const [addingAvailabilityFor, setAddingAvailabilityFor] =
    useState<string | null>(null);

  const [availabilityDraft, setAvailabilityDraft] = useState({
    date: todayString(),
    startMinutes: 8 * 60,
    endMinutes: 12 * 60,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadPage() {
      setLoading(true);
      setError("");

      try {
        const [result, availability] = await Promise.all([
          getConfiguration(),
          getProviderAvailability(),
        ]);

        if (cancelled) {
          return;
        }

        setConfiguration({
          ...result,
          services: sortServices(result.services),
          providers: sortProviders(result.providers),
          serviceAreas: sortServiceAreas(result.serviceAreas),
        });

        setProviderAvailability(availability);
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load clinic configuration.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadPage();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadAssignments() {
      setAssignmentsLoading(true);
      setError("");

      try {
        const assignments =
          await getServiceAreaAssignments(
            assignmentDate,
          );

        if (!cancelled) {
          setServiceAreaAssignments(assignments);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load provider assignments.",
          );
        }
      } finally {
        if (!cancelled) {
          setAssignmentsLoading(false);
        }
      }
    }

    void loadAssignments();

    return () => {
      cancelled = true;
    };
  }, [assignmentDate]);

  useEffect(() => {
    if (section !== "users") {
      return;
    }

    let cancelled = false;

    async function loadUsers() {
      setUsersLoading(true);
      setError("");

      try {
        const users = await getAdminUsers();

        if (!cancelled) {
          setAdminUsers(users);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load user accounts.",
          );
        }
      } finally {
        if (!cancelled) {
          setUsersLoading(false);
        }
      }
    }

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [section]);

  if (user?.role.toLowerCase() !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  if (loading) {
    return (
      <div className="config-page">
        <div className="page-heading">
          <span className="eyebrow">Configuration</span>
          <h1>Clinic setup</h1>
        </div>

        <div className="admin-panel">
          <p>Loading clinic configuration…</p>
        </div>
      </div>
    );
  }

  if (!configuration) {
    return (
      <div className="config-page">
        <div className="page-heading">
          <span className="eyebrow">Configuration</span>
          <h1>Clinic setup</h1>
        </div>

        <div className="admin-panel">
          <div
            className="admin-message error"
            role="alert"
          >
            Unable to load clinic configuration.
          </div>
        </div>
      </div>
    );
  }

  const currentConfiguration = configuration;

  async function saveServices(
    services: Service[],
  ): Promise<boolean> {
    setSaving(true);
    setError("");

    try {
      const saved = await updateServices(
        sortServices(services),
      );

      setConfiguration({
        ...saved,
        services: sortServices(saved.services),
        providers: sortProviders(saved.providers),
        serviceAreas: sortServiceAreas(saved.serviceAreas),
      });

      setMessage("Services saved.");

      return true;
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save services.",
      );

      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveProviders(
    providers: Provider[],
  ): Promise<boolean> {
    setSaving(true);
    setError("");

    try {
      const saved = await updateProviders(
        sortProviders(providers),
      );

      setConfiguration({
        ...saved,
        services: sortServices(saved.services),
        providers: sortProviders(saved.providers),
        serviceAreas: sortServiceAreas(saved.serviceAreas),
      });

      setMessage("Providers saved.");

      return true;
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save providers.",
      );

      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveServiceAreas(
    serviceAreas: ServiceArea[],
  ): Promise<boolean> {
    setSaving(true);
    setError("");

    try {
      const saved = await updateServiceAreas(
        sortServiceAreas(serviceAreas),
      );

      setConfiguration({
        ...saved,
        services: sortServices(saved.services),
        providers: sortProviders(saved.providers),
        serviceAreas: sortServiceAreas(saved.serviceAreas),
      });

      setMessage("Service areas saved.");

      return true;
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save service areas.",
      );

      return false;
    } finally {
      setSaving(false);
    }
  }

  function availabilityFor(
    providerId: string,
  ): ProviderAvailability[] {
    return providerAvailability
      .filter(
        (item) => item.providerId === providerId,
      )
      .sort((a, b) =>
        a.date.localeCompare(b.date),
      );
  }

  function availabilityRowsFor(
    providerId: string,
  ): AvailabilityRow[] {
    return availabilityFor(providerId)
      .flatMap((item) =>
        item.blocks.map(
          (block, blockIndex) => ({
            availabilityId: item.id,
            providerId: item.providerId,
            date: item.date,
            blockIndex,
            startMinutes: block.startMinutes,
            endMinutes: block.endMinutes,
          }),
        ),
      )
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          a.startMinutes - b.startMinutes,
      );
  }

  function providerHasAvailability(
    providerId: string,
    date: string,
  ): boolean {
    return providerAvailability.some(
      (availability) =>
        availability.providerId === providerId &&
        availability.date === date &&
        availability.blocks.length > 0,
    );
  }

  async function changeServiceAreaAssignment(
    serviceAreaId: string,
    providerId: string,
  ) {
    setSaving(true);
    setError("");

    try {
      if (!providerId) {
        await deleteServiceAreaAssignment(
          serviceAreaId,
          assignmentDate,
        );

        setServiceAreaAssignments(
          (current) =>
            current.filter(
              (assignment) =>
                !(
                  assignment.serviceAreaId ===
                    serviceAreaId &&
                  assignment.date ===
                    assignmentDate
                ),
            ),
        );

        setMessage("Provider assignment removed.");
      } else {
        const saved =
          await saveServiceAreaAssignment(
            serviceAreaId,
            providerId,
            assignmentDate,
          );

        setServiceAreaAssignments(
          (current) => [
            ...current.filter(
              (assignment) =>
                !(
                  assignment.serviceAreaId ===
                    serviceAreaId &&
                  assignment.date ===
                    assignmentDate
                ),
            ),
            saved,
          ],
        );

        setMessage("Provider assignment saved.");
      }
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save provider assignment.",
      );
    } finally {
      setSaving(false);
    }
  }

  function openServiceEditor(service: Service) {
    setEditingService({ ...service });
    setServiceDurationDraft(
      String(service.defaultDurationMinutes),
    );
  }

  function addService() {
    const maxOrder =
      currentConfiguration.services.reduce(
        (max, service) =>
          Math.max(max, service.displayOrder),
        -1,
      );

    const id = `service-${crypto.randomUUID()}`;

    setEditingService({
      id,
      name: "",
      defaultDurationMinutes: 60,
      active: true,
      displayOrder: maxOrder + 1,
    });

    setServiceDurationDraft("60");
    setSection("services");
  }

  function closeServiceEditor() {
    setEditingService(null);
    setServiceDurationDraft("");
  }

  function normalizeDurationOnBlur() {
    const parsed = Number.parseInt(
      serviceDurationDraft,
      10,
    );

    if (!Number.isFinite(parsed) || parsed < 20) {
      setServiceDurationDraft("20");
      return;
    }

    setServiceDurationDraft(
      String(Math.round(parsed / 20) * 20),
    );
  }

  async function saveServiceEdit() {
    if (!editingService) {
      return;
    }

    const name = editingService.name.trim();

    if (!name) {
      setError("Please enter a service name.");
      return;
    }

    const parsedDuration = Number.parseInt(
      serviceDurationDraft,
      10,
    );

    if (
      !Number.isFinite(parsedDuration) ||
      parsedDuration < 20
    ) {
      setError("Duration must be at least 20 minutes.");
      return;
    }

    const savedService: Service = {
      ...editingService,
      name,
      defaultDurationMinutes:
        Math.round(parsedDuration / 20) * 20,
    };

    const exists =
      currentConfiguration.services.some(
        (service) =>
          service.id === savedService.id,
      );

    const services = exists
      ? currentConfiguration.services.map(
          (service) =>
            service.id === savedService.id
              ? savedService
              : service,
        )
      : [
          ...currentConfiguration.services,
          savedService,
        ];

    const success = await saveServices(services);

    if (success) {
      closeServiceEditor();
    }
  }

  async function deleteService(id: string) {
    const used =
      currentConfiguration.providers.some(
        (provider) =>
          provider.serviceIds.includes(id),
      );

    if (used) {
      setError(
        "Remove this service from its providers before deleting it.",
      );
      return;
    }

    const success = await saveServices(
      currentConfiguration.services.filter(
        (service) => service.id !== id,
      ),
    );

    if (
      success &&
      editingService?.id === id
    ) {
      closeServiceEditor();
    }
  }

  function openProviderEditor(
    provider: Provider,
  ) {
    setEditingProvider({
      ...provider,
      serviceIds: [...provider.serviceIds],
    });
  }

  function addProvider() {
    const maxOrder =
      currentConfiguration.providers.reduce(
        (max, provider) =>
          Math.max(max, provider.displayOrder),
        -1,
      );

    const id = `provider-${crypto.randomUUID()}`;

    setEditingProvider({
      id,
      name: "",
      serviceIds: [],
      active: true,
      displayOrder: maxOrder + 1,
    });

    setSection("providers");

    setExpandedProviders(
      (current) =>
        new Set(current).add(id),
    );
  }

  function closeProviderEditor() {
    setEditingProvider(null);
  }

  async function saveProviderEdit() {
    if (!editingProvider) {
      return;
    }

    const name = editingProvider.name.trim();

    if (!name) {
      setError("Please enter the provider name.");
      return;
    }

    const savedProvider: Provider = {
      ...editingProvider,
      name,
    };

    const exists =
      currentConfiguration.providers.some(
        (provider) =>
          provider.id === savedProvider.id,
      );

    const providers = exists
      ? currentConfiguration.providers.map(
          (provider) =>
            provider.id === savedProvider.id
              ? savedProvider
              : provider,
        )
      : [
          ...currentConfiguration.providers,
          savedProvider,
        ];

    const success =
      await saveProviders(providers);

    if (success) {
      closeProviderEditor();
    }
  }

  function toggleDraftProviderService(
    serviceId: string,
  ) {
    if (!editingProvider) {
      return;
    }

    const serviceIds =
      editingProvider.serviceIds.includes(
        serviceId,
      )
        ? editingProvider.serviceIds.filter(
            (id) => id !== serviceId,
          )
        : [
            ...editingProvider.serviceIds,
            serviceId,
          ];

    setEditingProvider({
      ...editingProvider,
      serviceIds,
    });
  }

  function toggleProviderExpanded(
    providerId: string,
  ) {
    setExpandedProviders((current) => {
      const next = new Set(current);

      if (next.has(providerId)) {
        next.delete(providerId);
      } else {
        next.add(providerId);
      }

      return next;
    });
  }

  async function moveProvider(
    providerId: string,
    direction: -1 | 1,
  ) {
    const providers = sortProviders(
      currentConfiguration.providers,
    );

    const index = providers.findIndex(
      (provider) =>
        provider.id === providerId,
    );

    const targetIndex = index + direction;

    if (
      index < 0 ||
      targetIndex < 0 ||
      targetIndex >= providers.length
    ) {
      return;
    }

    const reordered = [...providers];

    [reordered[index], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[index],
    ];

    const normalized = reordered.map(
      (provider, position) => ({
        ...provider,
        displayOrder: position,
      }),
    );

    await saveProviders(normalized);
  }

  function openServiceAreaEditor(
    serviceArea: ServiceArea,
  ) {
    setEditingServiceArea({
      ...serviceArea,
    });
  }

  function addServiceArea() {
    const maxOrder =
      currentConfiguration.serviceAreas.reduce(
        (max, serviceArea) =>
          Math.max(
            max,
            serviceArea.displayOrder,
          ),
        -1,
      );

    const id =
      `service-area-${crypto.randomUUID()}`;

    setEditingServiceArea({
      id,
      name: "",
      active: true,
      displayOrder: maxOrder + 1,
    });

    setSection("serviceAreas");
  }

  function closeServiceAreaEditor() {
    setEditingServiceArea(null);
  }

  async function saveServiceAreaEdit() {
    if (!editingServiceArea) {
      return;
    }

    const name =
      editingServiceArea.name.trim();

    if (!name) {
      setError(
        "Please enter a service area name.",
      );
      return;
    }

    const savedServiceArea: ServiceArea = {
      ...editingServiceArea,
      name,
    };

    const exists =
      currentConfiguration.serviceAreas.some(
        (serviceArea) =>
          serviceArea.id ===
          savedServiceArea.id,
      );

    const serviceAreas = exists
      ? currentConfiguration.serviceAreas.map(
          (serviceArea) =>
            serviceArea.id ===
            savedServiceArea.id
              ? savedServiceArea
              : serviceArea,
        )
      : [
          ...currentConfiguration.serviceAreas,
          savedServiceArea,
        ];

    const success =
      await saveServiceAreas(
        serviceAreas,
      );

    if (success) {
      closeServiceAreaEditor();
    }
  }

  async function deleteServiceArea(
    id: string,
  ) {
    const serviceArea =
      currentConfiguration.serviceAreas.find(
        (item) => item.id === id,
      );

    if (!serviceArea) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${serviceArea.name}"?`,
    );

    if (!confirmed) {
      return;
    }

    const remaining =
      currentConfiguration.serviceAreas
        .filter((item) => item.id !== id)
        .map((item, index) => ({
          ...item,
          displayOrder: index,
        }));

    const success =
      await saveServiceAreas(
        remaining,
      );

    if (
      success &&
      editingServiceArea?.id === id
    ) {
      closeServiceAreaEditor();
    }
  }

  async function toggleServiceAreaActive(
    serviceAreaId: string,
  ) {
    const serviceAreas =
      currentConfiguration.serviceAreas.map(
        (serviceArea) =>
          serviceArea.id === serviceAreaId
            ? {
                ...serviceArea,
                active: !serviceArea.active,
              }
            : serviceArea,
      );

    await saveServiceAreas(
      serviceAreas,
    );
  }

  async function moveServiceArea(
    serviceAreaId: string,
    direction: -1 | 1,
  ) {
    const serviceAreas =
      sortServiceAreas(
        currentConfiguration.serviceAreas,
      );

    const index =
      serviceAreas.findIndex(
        (serviceArea) =>
          serviceArea.id ===
          serviceAreaId,
      );

    const targetIndex = index + direction;

    if (
      index < 0 ||
      targetIndex < 0 ||
      targetIndex >=
        serviceAreas.length
    ) {
      return;
    }

    const reordered = [...serviceAreas];

    [reordered[index], reordered[targetIndex]] =
      [
        reordered[targetIndex],
        reordered[index],
      ];

    const normalized =
      reordered.map(
        (serviceArea, position) => ({
          ...serviceArea,
          displayOrder: position,
        }),
      );

    await saveServiceAreas(
      normalized,
    );
  }

  function beginAddAvailability(
    providerId: string,
  ) {
    const existing =
      availabilityRowsFor(providerId)[0];

    setAvailabilityDraft({
      date:
        existing?.date ??
        todayString(),
      startMinutes: 8 * 60,
      endMinutes: 12 * 60,
    });

    setAddingAvailabilityFor(
      providerId,
    );

    setExpandedProviders(
      (current) =>
        new Set(current).add(
          providerId,
        ),
    );
  }

  function cancelAddAvailability() {
    setAddingAvailabilityFor(null);
  }

  async function addAvailability(
    providerId: string,
  ) {
    if (!availabilityDraft.date) {
      setError("Please choose a date.");
      return;
    }

    if (
      availabilityDraft.endMinutes <=
      availabilityDraft.startMinutes
    ) {
      setError(
        "The end time must be after the start time.",
      );
      return;
    }

    const existing =
      providerAvailability.find(
        (item) =>
          item.providerId ===
            providerId &&
          item.date ===
            availabilityDraft.date,
      );

    const overlaps =
      existing?.blocks.some(
        (block) =>
          availabilityDraft.startMinutes <
            block.endMinutes &&
          availabilityDraft.endMinutes >
            block.startMinutes,
      ) ?? false;

    if (overlaps) {
      setError(
        "That time overlaps an existing availability block.",
      );
      return;
    }

    const updated: ProviderAvailability =
      existing
        ? {
            ...existing,
            blocks: [
              ...existing.blocks,
              {
                startMinutes:
                  availabilityDraft.startMinutes,
                endMinutes:
                  availabilityDraft.endMinutes,
              },
            ].sort(
              (a, b) =>
                a.startMinutes -
                b.startMinutes,
            ),
          }
        : {
            id:
              `availability-${crypto.randomUUID()}`,
            providerId,
            date:
              availabilityDraft.date,
            blocks: [
              {
                startMinutes:
                  availabilityDraft.startMinutes,
                endMinutes:
                  availabilityDraft.endMinutes,
              },
            ],
          };

    setSaving(true);
    setError("");

    try {
      const saved =
        await saveProviderAvailability(
          updated,
        );

      setProviderAvailability(
        (current) => {
          const withoutSaved =
            current.filter(
              (item) =>
                item.id !== saved.id,
            );

          return [
            ...withoutSaved,
            saved,
          ];
        },
      );

      setAddingAvailabilityFor(
        null,
      );

      setMessage(
        "Availability saved.",
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save provider availability.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateAvailability(
    row: AvailabilityRow,
    patch: {
      startMinutes?: number;
      endMinutes?: number;
    },
  ) {
    const availability =
      providerAvailability.find(
        (item) =>
          item.id === row.availabilityId,
      );

    if (!availability) {
      return;
    }

    const currentBlock =
      availability.blocks[
        row.blockIndex
      ];

    if (!currentBlock) {
      return;
    }

    const updatedBlock = {
      ...currentBlock,
      ...patch,
    };

    if (
      updatedBlock.endMinutes <=
      updatedBlock.startMinutes
    ) {
      setError(
        "The end time must be after the start time.",
      );
      return;
    }

    const overlaps =
      availability.blocks.some(
        (block, index) => {
          if (
            index ===
            row.blockIndex
          ) {
            return false;
          }

          return (
            updatedBlock.startMinutes <
              block.endMinutes &&
            updatedBlock.endMinutes >
              block.startMinutes
          );
        },
      );

    if (overlaps) {
      setError(
        "That time overlaps an existing availability block.",
      );
      return;
    }

    const updated:
      ProviderAvailability = {
        ...availability,
        blocks:
          availability.blocks
            .map(
              (block, index) =>
                index ===
                row.blockIndex
                  ? updatedBlock
                  : block,
            )
            .sort(
              (a, b) =>
                a.startMinutes -
                b.startMinutes,
            ),
      };

    setSaving(true);
    setError("");

    try {
      const saved =
        await saveProviderAvailability(
          updated,
        );

      setProviderAvailability(
        (current) =>
          current.map(
            (item) =>
              item.id === saved.id
                ? saved
                : item,
          ),
      );

      setMessage(
        "Availability saved.",
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save provider availability.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeAvailability(
    row: AvailabilityRow,
  ) {
    const availability =
      providerAvailability.find(
        (item) =>
          item.id === row.availabilityId,
      );

    if (!availability) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (
        availability.blocks.length ===
        1
      ) {
        await deleteProviderAvailability(
          availability.providerId,
          availability.date,
        );

        setProviderAvailability(
          (current) =>
            current.filter(
              (item) =>
                item.id !==
                availability.id,
            ),
        );
      } else {
        const updated:
          ProviderAvailability = {
            ...availability,
            blocks:
              availability.blocks.filter(
                (
                  _,
                  index,
                ) =>
                  index !==
                  row.blockIndex,
              ),
          };

        const saved =
          await saveProviderAvailability(
            updated,
          );

        setProviderAvailability(
          (current) =>
            current.map(
              (item) =>
                item.id ===
                saved.id
                  ? saved
                  : item,
            ),
        );
      }

      setMessage(
        "Availability updated.",
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to remove provider availability.",
      );
    } finally {
      setSaving(false);
    }
  }

  function userName(user: AdminUser): string {
    const name = [
      user.firstName,
      user.lastName,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

    return name || user.email;
  }

  function formatUserDate(
    value: string,
  ): string {
    return new Intl.DateTimeFormat(
      "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
      },
    ).format(new Date(value));
  }

  function replaceAdminUser(
    updated: AdminUser,
  ) {
    setAdminUsers((current) =>
      current.map((user) =>
        user.id === updated.id
          ? updated
          : user,
      ),
    );
  }

  function sortApprovedUsers(
    users: AdminUser[],
  ): AdminUser[] {
    return [...users].sort(
      (a, b) =>
        Number(b.active) -
          Number(a.active) ||
        userName(a).localeCompare(
          userName(b),
        ),
    );
  }

  async function approveUser(
    id: string,
  ) {
    setSaving(true);
    setError("");

    try {
      const updated =
        await approveAdminUser(id);

      replaceAdminUser(updated);

      setMessage("User approved.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to approve user.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function denyUser(
    id: string,
  ) {
    setSaving(true);
    setError("");

    try {
      const updated =
        await denyAdminUser(id);

      replaceAdminUser(updated);

      setMessage("User denied.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to deny user.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeUserRole(
    id: string,
    role: AdminUserRole,
  ) {
    setSaving(true);
    setError("");

    try {
      const updated =
        await updateAdminUserRole(
          id,
          role,
        );

      replaceAdminUser(updated);

      setMessage("User role updated.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to update user role.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeUserActive(
    account: AdminUser,
    active: boolean,
  ) {
    if (!active) {
      const confirmed = window.confirm(
        `Disable ${userName(account)}'s clinic access?\n\nThey will no longer be able to sign in until the account is re-enabled.`,
      );

      if (!confirmed) {
        return;
      }
    }

    setSaving(true);
    setError("");

    try {
      const updated =
        await updateAdminUserActive(
          account.id,
          active,
        );

      replaceAdminUser(updated);

      setMessage(
        active
          ? "User account enabled."
          : "User account disabled.",
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to update user access.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="config-page">
      <div className="page-heading page-heading-row">
        <div>
          <span className="eyebrow">
            Configuration
          </span>

          <h1>Clinic setup</h1>

          <p>
            Manage services, providers,
            service areas, and provider
            availability.
          </p>
        </div>

        <span className="admin-badge">
          Admin only
        </span>
      </div>

      <div className="config-layout">
        <aside className="config-nav">
          <button
            type="button"
            className={
              section === "services"
                ? "active"
                : ""
            }
            onClick={() =>
              setSection("services")
            }
          >
            <strong>
              Services
            </strong>

            <span>
              Names and default
              durations
            </span>
          </button>

          <button
            type="button"
            className={
              section === "providers"
                ? "active"
                : ""
            }
            onClick={() =>
              setSection("providers")
            }
          >
            <strong>
              Providers
            </strong>

            <span>
              People and
              availability
            </span>
          </button>

          <button
            type="button"
            className={
              section === "serviceAreas"
                ? "active"
                : ""
            }
            onClick={() =>
              setSection("serviceAreas")
            }
          >
            <strong>
              Service Areas
            </strong>

            <span>
              Scheduler columns
            </span>
          </button>

          <button
            type="button"
            className={
              section === "users"
                ? "active"
                : ""
            }
            onClick={() =>
              setSection("users")
            }
          >
            <strong>
              User Access
            </strong>

            <span>
              Approvals and account access
            </span>
          </button>

          <button
            type="button"
            className={section === "registrationFields" ? "active" : ""}
            onClick={() => setSection("registrationFields")}
          >
            <strong>Registration Fields</strong>
            <span>Choices on the lists in the patient form</span>
          </button>
        </aside>

        <section className="admin-panel">
          {saving && (
            <div
              className="admin-message"
              role="status"
            >
              Saving…
            </div>
          )}

          {section === "services" && (
            <ServicesSection
              services={currentConfiguration.services}
              saving={saving}
              onAdd={addService}
              onEdit={openServiceEditor}
              onDelete={(id) => void deleteService(id)}
            />
          )}

          {section === "providers" && (
            <ProvidersSection
              configuration={currentConfiguration}
              saving={saving}
              expanded={expandedProviders}
              addingFor={addingAvailabilityFor}
              draft={availabilityDraft}
              setDraft={setAvailabilityDraft}
              rowsFor={availabilityRowsFor}
              onAddProvider={addProvider}
              onToggle={toggleProviderExpanded}
              onMove={(id, direction) => void moveProvider(id, direction)}
              onEdit={openProviderEditor}
              onBeginAvailability={beginAddAvailability}
              onCancelAvailability={cancelAddAvailability}
              onAddAvailability={(id) => void addAvailability(id)}
              onUpdateAvailability={(row, change) => void updateAvailability(row, change)}
              onRemoveAvailability={(row) => void removeAvailability(row)}
              formatDate={formatDate}
              formatShortDate={formatShortDate}
              toTime={toTime}
              fromTime={fromTime}
            />
          )}
          {section === "serviceAreas" && (
            <ServiceAreasSection
              configuration={currentConfiguration}
              assignments={serviceAreaAssignments}
              assignmentDate={assignmentDate}
              setAssignmentDate={setAssignmentDate}
              assignmentsLoading={assignmentsLoading}
              saving={saving}
              hasAvailability={providerHasAvailability}
              onAssign={(areaId, providerId) => void changeServiceAreaAssignment(areaId, providerId)}
              onAdd={addServiceArea}
              onMove={(id, direction) => void moveServiceArea(id, direction)}
              onToggleActive={(id) => void toggleServiceAreaActive(id)}
              onEdit={openServiceAreaEditor}
              onDelete={(id) => void deleteServiceArea(id)}
            />
          )}
          {section === "users" && (
            <UserAccessSection
              users={adminUsers}
              currentUserId={user?.id}
              loading={usersLoading}
              saving={saving}
              userName={userName}
              formatDate={formatUserDate}
              sortApprovedUsers={sortApprovedUsers}
              onApprove={(id) => void approveUser(id)}
              onDeny={(id) => void denyUser(id)}
              onChangeRole={(id, role) => void changeUserRole(id, role)}
              onChangeActive={(account, active) => void changeUserActive(account, active)}
            />
          )}
          {section === "registrationFields" && <RegistrationFieldsPage />}
        </section>
      </div>

      {editingService && (
        <div
          className="config-modal-backdrop"
          role="presentation"
        >
          <div
            className="config-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-service-title"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <div className="config-modal-header">
              <div>
                <span className="config-modal-eyebrow">
                  Service
                </span>

                <h3 id="edit-service-title">
                  Edit service
                </h3>
              </div>

              <button
                type="button"
                className="config-modal-close"
                aria-label="Close"
                onClick={closeServiceEditor}
                disabled={saving}
              >
                x
              </button>
            </div>

            <label>
              Name

              <input
                autoFocus
                value={editingService.name}
                onChange={(event) =>
                  setEditingService({
                    ...editingService,
                    name: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Default duration
              (minutes)

              <input
                type="number"
                min="20"
                step="20"
                inputMode="numeric"
                value={
                  serviceDurationDraft
                }
                onChange={(event) =>
                  setServiceDurationDraft(
                    event.target.value,
                  )
                }
                onBlur={
                  normalizeDurationOnBlur
                }
              />

              <span className="field-help">
                Durations are
                adjusted in
                20-minute
                increments.
              </span>
            </label>

            <div className="config-modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={
                  closeServiceEditor
                }
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={() =>
                  void saveServiceEdit()
                }
                disabled={saving}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {editingProvider && (
        <div
          className="config-modal-backdrop"
          role="presentation"
        >
          <div
            className="config-modal config-provider-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-provider-title"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <div className="config-modal-header">
              <div>
                <span className="config-modal-eyebrow">
                  Provider
                </span>

                <h3 id="edit-provider-title">
                  Edit provider
                </h3>
              </div>

              <button
                type="button"
                className="config-modal-close"
                aria-label="Close"
                onClick={
                  closeProviderEditor
                }
                disabled={saving}
              >
                x
              </button>
            </div>

            <label>
              Name

              <input
                autoFocus
                value={
                  editingProvider.name
                }
                onChange={(event) =>
                  setEditingProvider({
                    ...editingProvider,
                    name: event.target.value,
                  })
                }
              />
            </label>

            <div>
              <span className="editor-label">
                Services this
                provider can
                perform
              </span>

              <div className="service-checkboxes">
                {currentConfiguration.services.map(
                  (service) => (
                    <label
                      key={
                        service.id
                      }
                    >
                      <input
                        type="checkbox"
                        checked={editingProvider.serviceIds.includes(
                          service.id,
                        )}
                        onChange={() =>
                          toggleDraftProviderService(
                            service.id,
                          )
                        }
                      />

                      {service.name}
                    </label>
                  ),
                )}
              </div>
            </div>

            <div className="config-modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={
                  closeProviderEditor
                }
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={() =>
                  void saveProviderEdit()
                }
                disabled={saving}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {editingServiceArea && (
        <div
          className="config-modal-backdrop"
          role="presentation"
        >
          <div
            className="config-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-service-area-title"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <div className="config-modal-header">
              <div>
                <span className="config-modal-eyebrow">
                  Service Area
                </span>

                <h3 id="edit-service-area-title">
                  {currentConfiguration.serviceAreas.some(
                    (serviceArea) =>
                      serviceArea.id ===
                      editingServiceArea.id,
                  )
                    ? "Edit service area"
                    : "Add service area"}
                </h3>
              </div>

              <button
                type="button"
                className="config-modal-close"
                aria-label="Close"
                onClick={
                  closeServiceAreaEditor
                }
                disabled={saving}
              >
                x
              </button>
            </div>

            <label>
              Name

              <input
                autoFocus
                value={
                  editingServiceArea.name
                }
                onChange={(event) =>
                  setEditingServiceArea({
                    ...editingServiceArea,
                    name: event.target.value,
                  })
                }
              />
            </label>

            <label className="config-checkbox-label">
              <input
                type="checkbox"
                checked={
                  editingServiceArea.active
                }
                onChange={(event) =>
                  setEditingServiceArea({
                    ...editingServiceArea,
                    active:
                      event.target.checked,
                  })
                }
              />

              <span>Active</span>
            </label>

            <div className="config-modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={
                  closeServiceAreaEditor
                }
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={() =>
                  void saveServiceAreaEdit()
                }
                disabled={saving}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}