export const adminKeys = {
  stats: () => ['admin', 'stats'] as const,
  account: (studentId: string) => ['admin', 'account', studentId] as const,
};
