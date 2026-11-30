import { apiClient } from "@api/apiClient";
import { authSessionRequest } from "@api/authSessionRequest";
import type {
  AuthRequest,
  AuthResponse,
  ChangePasswordRequest,
} from '@appTypes/AuthTypes';

async function signIn(operation: "login" | "register", request: AuthRequest): Promise<AuthResponse> {
    const response = await authSessionRequest(operation, request);
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.message || body?.Message || response.statusText);
    return body;
}

export const registerUser = (request: AuthRequest) => signIn("register", request);
export const loginUser = (request: AuthRequest) => signIn("login", request);

export async function changePassword(request: ChangePasswordRequest) {
    return apiClient<{ message: string }>('/Auth/change-password', {
        method: 'POST',
        body: request,

    });
}
