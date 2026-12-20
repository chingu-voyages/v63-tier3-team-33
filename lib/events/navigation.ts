export function shouldConfirmHistoryNavigation(event: Event): boolean {
  return "navigationType" in event && event.navigationType === "traverse" &&
    "destination" in event && typeof event.destination === "object" && event.destination !== null &&
    "sameDocument" in event.destination && event.destination.sameDocument === true && event.cancelable;
}
