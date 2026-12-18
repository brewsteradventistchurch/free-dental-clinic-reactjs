import type {
  ClinicConfiguration,
  Provider,
  Service,
  ServiceArea,
  RegistrationFieldLists,
} from "../schedule/types";

const CONFIGURATION_URL = "/api/v1/configuration";

type ConfigOption = {
  id: string;
  name: string;
  active: boolean;
  displayOrder: number;
};

type BackendConfiguration = {
  id: string;
  services: ClinicConfiguration["services"];
  providers: ClinicConfiguration["providers"];
  serviceAreas: ClinicConfiguration["serviceAreas"];
  bookingStatuses: ConfigOption[];
  requestSources: ConfigOption[];
  preferredLanguages: ConfigOption[];
  states: ConfigOption[];
  defaultState: ConfigOption | null;
  communityFollowUps: ConfigOption[];
  updatedAt: string | null;
};

function toClinicConfiguration(
  response: BackendConfiguration,
): ClinicConfiguration {
  const registrationFields: RegistrationFieldLists = {
    bookingStatuses: response.bookingStatuses,
    requestSources: response.requestSources,
    preferredLanguages: response.preferredLanguages,
    states: response.states,
    communityFollowUps: response.communityFollowUps,
    defaultStateId: response.defaultState?.id ?? "",
  };

  return {
    id: response.id,
    services: response.services,
    providers: response.providers,
    serviceAreas: response.serviceAreas,
    bookingStatuses: response.bookingStatuses,
    requestSources: response.requestSources.map(({ name }) => name),
    preferredLanguages: response.preferredLanguages.map(({ name }) => name),
    communityFollowUps: response.communityFollowUps.map(({ name }) => name),
    registrationFields,
    updatedAt: response.updatedAt,
    version: null,
  };
}

type CsrfResponse = {
  headerName: string;
  token: string;
};

let csrfToken: CsrfResponse | null = null;

async function getCsrfToken(): Promise<CsrfResponse> {
  if (csrfToken) {
    return csrfToken;
  }

  const response = await fetch("/api/v1/auth/csrf", {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      `Loading CSRF token failed: ${response.status}`,
    );
  }

  csrfToken = (await response.json()) as CsrfResponse;

  return csrfToken;
}

async function parseError(response: Response): Promise<never> {
  let message = `Request failed with status ${response.status}.`;

  try {
    const problem = await response.json();

    if (
      typeof problem.detail === "string" &&
      problem.detail.trim()
    ) {
      message = problem.detail;
    } else if (
      typeof problem.message === "string" &&
      problem.message.trim()
    ) {
      message = problem.message;
    }
  } catch {
    // Keep the fallback message.
  }

  throw new Error(message);
}

async function request<T>(
  url: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      ...options?.headers,
    },
  });

  if (!response.ok) {
    await parseError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function writeRequest<T>(
  url: string,
  options: RequestInit,
): Promise<T> {
  const csrf = await getCsrfToken();

  return request<T>(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
      ...options.headers,
    },
  });
}

export async function getConfiguration(): Promise<ClinicConfiguration> {
  const response = await request<BackendConfiguration>(CONFIGURATION_URL);
  return toClinicConfiguration(response);
}

export async function updateServices(
  services: Service[],
): Promise<ClinicConfiguration> {
  const response = await writeRequest<BackendConfiguration>(
    `${CONFIGURATION_URL}/services`,
    {
      method: "PUT",
      body: JSON.stringify(services),
    },
  );
  return toClinicConfiguration(response);
}

export async function updateProviders(
  providers: Provider[],
): Promise<ClinicConfiguration> {
  const response = await writeRequest<BackendConfiguration>(
    `${CONFIGURATION_URL}/providers`,
    {
      method: "PUT",
      body: JSON.stringify(providers),
    },
  );
  return toClinicConfiguration(response);
}

export async function updateServiceAreas(
  serviceAreas: ServiceArea[],
): Promise<ClinicConfiguration> {
  const response = await writeRequest<BackendConfiguration>(
    `${CONFIGURATION_URL}/service-areas`,
    {
      method: "PUT",
      body: JSON.stringify(serviceAreas),
    },
  );
  return toClinicConfiguration(response);
}

type RegistrationFieldKey = keyof Omit<RegistrationFieldLists, "defaultStateId">;

export async function updateRegistrationFieldSection(
  section: RegistrationFieldKey,
  registrationFields: RegistrationFieldLists,
): Promise<ClinicConfiguration> {
  const sections: Record<RegistrationFieldKey, { path: string; body: unknown }> = {
    bookingStatuses: { path: "booking-statuses", body: registrationFields.bookingStatuses },
    requestSources: { path: "request-sources", body: registrationFields.requestSources },
    preferredLanguages: { path: "preferred-languages", body: registrationFields.preferredLanguages },
    states: {
      path: "states",
      body: {
      states: registrationFields.states,
      defaultState: registrationFields.states.find(
        (state) => state.id === registrationFields.defaultStateId,
      ) ?? null,
      },
    },
    communityFollowUps: { path: "community-follow-ups", body: registrationFields.communityFollowUps },
  };
  const update = sections[section];
  const response = await writeRequest<BackendConfiguration>(
    `${CONFIGURATION_URL}/${update.path}`,
    { method: "PUT", body: JSON.stringify(update.body) },
  );
  return toClinicConfiguration(response);
}