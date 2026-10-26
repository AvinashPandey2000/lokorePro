import { useQuery } from '@tanstack/react-query';

import {
  getAssignedEmployee,
  getPublicDocument,
  getRecentDocuments,
  getSignRequests,
  getUserAppointments,
  legacyKeys,
} from './api/legacyService';

export const useAssignedEmployee = (userId: string | null) =>
  useQuery({ queryKey: legacyKeys.assignedEmployee(userId ?? ''), queryFn: () => getAssignedEmployee(userId ?? ''), enabled: !!userId });

export const useUserAppointments = (userId: string | null) =>
  useQuery({ queryKey: legacyKeys.userAppointments(userId ?? ''), queryFn: () => getUserAppointments(userId ?? ''), enabled: !!userId });

export const useRecentDocuments = (userId: string | null) =>
  useQuery({ queryKey: legacyKeys.recentDocuments(userId ?? ''), queryFn: () => getRecentDocuments(userId ?? ''), enabled: !!userId });

export const useSignRequests = (documentId: string | null) =>
  useQuery({ queryKey: legacyKeys.signRequests(documentId ?? ''), queryFn: () => getSignRequests(documentId ?? ''), enabled: !!documentId });

export const usePublicDocument = (documentId: string | null) =>
  useQuery({ queryKey: legacyKeys.publicDocument(documentId ?? ''), queryFn: () => getPublicDocument(documentId ?? ''), enabled: !!documentId });
