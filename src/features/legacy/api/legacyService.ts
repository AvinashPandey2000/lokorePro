import { ENDPOINTS } from '@/core/api/endpoints';
import { getJson } from '@/core/api/client';

// Endpoints carried over from the first app shell (home / document thunks).
// They have no pod behind them on the gateway yet (see ENDPOINTS TODO), so the
// hooks below are only enabled for a signed-in user id and fail loudly with a
// 404 until the backend routes them.

export type LegacyRecord = Record<string, unknown>;

export const legacyKeys = {
  all: ['legacy'] as const,
  assignedEmployee: (userId: string) => [...legacyKeys.all, 'assignedEmployee', userId] as const,
  userAppointments: (userId: string) => [...legacyKeys.all, 'userAppointments', userId] as const,
  recentDocuments: (userId: string) => [...legacyKeys.all, 'recentDocuments', userId] as const,
  signRequests: (documentId: string) => [...legacyKeys.all, 'signRequests', documentId] as const,
  publicDocument: (documentId: string) => [...legacyKeys.all, 'publicDocument', documentId] as const,
};

export const getAssignedEmployee = (userId: string) => getJson<LegacyRecord>(ENDPOINTS.assignedEmployee(userId));
export const getUserAppointments = (userId: string) => getJson<LegacyRecord>(ENDPOINTS.userAppointments(userId));
export const getRecentDocuments = (userId: string) => getJson<LegacyRecord>(ENDPOINTS.recentDocuments(userId));
export const getSignRequests = (documentId: string) => getJson<unknown[]>(ENDPOINTS.signRequests(documentId));
export const getPublicDocument = (documentId: string) => getJson<LegacyRecord>(ENDPOINTS.publicDocument(documentId));
