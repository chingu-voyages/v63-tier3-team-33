export function isAuthorizedCronRequest(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  return !!secret && authorization === `Bearer ${secret}`;
}
