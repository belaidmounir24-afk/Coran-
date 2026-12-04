export interface ManagedFileEntry {
  name: string;
  sizeBytes: number;
  updatedAt: string;
}

export interface AdminStatusResponse {
  configured: boolean;
  authenticated: boolean;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error || `HTTP ${response.status}`;
  } catch {
    return `HTTP ${response.status}`;
  }
}

export async function getAdminStatus(
  token: string | null
): Promise<AdminStatusResponse> {
  const headers: HeadersInit = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch('/api/admin/status', { headers });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return (await response.json()) as AdminStatusResponse;
}

export async function setupAdminPasscode(passcode: string): Promise<string> {
  const response = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = (await response.json()) as { token: string };
  return data.token;
}

export async function loginAdminPasscode(passcode: string): Promise<string> {
  const response = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = (await response.json()) as { token: string };
  return data.token;
}

export async function fetchManagedFiles(
  token: string
): Promise<ManagedFileEntry[]> {
  const response = await fetch('/api/files', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = (await response.json()) as { files: ManagedFileEntry[] };
  return data.files;
}

export async function saveSurahManagedFile(
  token: string,
  filename: string,
  content: string
): Promise<ManagedFileEntry> {
  const response = await fetch('/api/files', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ filename, content }),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = (await response.json()) as { file: ManagedFileEntry };
  return data.file;
}

export async function deleteSingleFile(
  token: string,
  filename: string
): Promise<void> {
  const response = await fetch(
    `/api/files/${encodeURIComponent(filename)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
}

export async function deleteAllFiles(token: string): Promise<number> {
  const response = await fetch('/api/files', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = (await response.json()) as { deletedCount: number };
  return data.deletedCount;
}
