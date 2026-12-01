export function formatRpcError(rawMessage: string | undefined | null): string {
  if (!rawMessage) {
    return 'Something went wrong while communicating with the expedition server.';
  }

  if (rawMessage.includes('ROOM_FULL:')) {
    return rawMessage.split('ROOM_FULL:')[1].trim();
  }
  if (rawMessage.includes('ROOM_NOT_FOUND:')) {
    return rawMessage.split('ROOM_NOT_FOUND:')[1].trim();
  }
  if (rawMessage.includes('INVALID_CODE:')) {
    return rawMessage.split('INVALID_CODE:')[1].trim();
  }
  if (rawMessage.includes('NO_TOKENS:')) {
    return rawMessage.split('NO_TOKENS:')[1].trim();
  }

  const lower = rawMessage.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Network connection lost. Check your internet connection and try again.';
  }
  if (lower.includes('jwt') || lower.includes('not authenticated') || lower.includes('authentication required')) {
    return 'Your session has expired. Please sign in again.';
  }

  return rawMessage;
}
