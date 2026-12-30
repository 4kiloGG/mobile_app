export const courseRunKeys = {
  registrationRequestsPrefix: () => ['course-runs', 'registration-requests'] as const,
  registrationRequests: (runId: string) => ['course-runs', 'registration-requests', runId] as const,
};
