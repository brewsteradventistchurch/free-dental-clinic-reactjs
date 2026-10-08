// import type { Role } from "../types/auth";

const ADMIN_USERS_URL = "/api/v1/admin/users";

export type AdminUserStatus =
  | "PENDING"
  | "APPROVED"
  | "DENIED";

export type AdminUserRole =
  | "ADMIN"
  | "VOLUNTEER";

export type AdminUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: AdminUserRole;
  status: AdminUserStatus;
  active: boolean;
  createdDate: string;
  approvedAt: string | null;
  lastLogin: string | null;
};

type CsrfResponse = {
  headerName: string;
  token: string;
};

let csrfToken: CsrfResponse | null = null;

async function getCsrfToken(): Promise<CsrfResponse> {
  if (csrfToken) {
    return csrfToken;
  }

  const response = await fetch(
    "/api/v1/auth/csrf",
    {
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw new Error(
      `Loading CSRF token failed: ${response.status}`,
    );
  }

  csrfToken =
    (await response.json()) as CsrfResponse;

  return csrfToken;
}

async function parseError(
  response: Response,
): Promise<never> {
  let message =
    `Request failed with status ${response.status}.`;

  try {
    const body = await response.text();

    if (body.trim()) {
      try {
        const problem = JSON.parse(body) as {
          detail?: unknown;
          message?: unknown;
          title?: unknown;
        };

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
        } else if (
          typeof problem.title === "string" &&
          problem.title.trim()
        ) {
          message = problem.title;
        } else {
          message = body;
        }
      } catch {
        message = body;
      }
    }
  } catch {
    // Keep fallback.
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

export async function getAdminUsers(): Promise<
  AdminUser[]
> {
  return request<AdminUser[]>(
    ADMIN_USERS_URL,
  );
}

export async function approveAdminUser(
  id: string,
): Promise<AdminUser> {
  return writeRequest<AdminUser>(
    `${ADMIN_USERS_URL}/${encodeURIComponent(id)}/approve`,
    {
      method: "PUT",
    },
  );
}

export async function denyAdminUser(
  id: string,
): Promise<AdminUser> {
  return writeRequest<AdminUser>(
    `${ADMIN_USERS_URL}/${encodeURIComponent(id)}/deny`,
    {
      method: "PUT",
    },
  );
}

export async function updateAdminUserRole(
  id: string,
  role: AdminUserRole,
): Promise<AdminUser> {
  return writeRequest<AdminUser>(
    `${ADMIN_USERS_URL}/${encodeURIComponent(id)}/role`,
    {
      method: "PUT",
      body: JSON.stringify({ role }),
    },
  );
}

export async function updateAdminUserActive(
  id: string,
  active: boolean,
): Promise<AdminUser> {
  return writeRequest<AdminUser>(
    `${ADMIN_USERS_URL}/${encodeURIComponent(id)}/active`,
    {
      method: "PUT",
      body: JSON.stringify({ active }),
    },
  );
}