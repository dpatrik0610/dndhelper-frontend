import { jwtDecode, type JwtPayload } from "jwt-decode";

interface JwtClaims extends JwtPayload {
  nameid?: string;
  unique_name?: string;
  email?: string;
  IsActive?: boolean | string;
  role?: string | string[];
  sid?: string;
}

export interface TokenPayload {
  id?: string;
  username?: string;
  email?: string;
  isActive?: boolean;
  roles?: string[];
  exp?: number;
  iat?: number;
  sessionId?: string;
}

export function decodeToken(token: string): TokenPayload | null {
  try {
    const decoded = jwtDecode<JwtClaims>(token);

    return {
      id: decoded.nameid,
      username: decoded.unique_name,
      email: decoded.email,
      isActive: decoded.IsActive === "True" || decoded.IsActive === true,
      roles: Array.isArray(decoded.role) ? decoded.role : decoded.role ? [decoded.role] : [],
      exp: decoded.exp,
      iat: decoded.iat,
      sessionId: decoded.sid,
    };
  } catch (e) {
    console.error('Invalid token', e);
    return null;
  }
}
