import { HttpErrorResponse } from '@angular/common/http';

export function getSimulationErrorMessage(error: unknown, activity: 'dungeons' | 'arena fights' | 'pet dungeons'): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 0:
        return 'Could not reach the simulation server. Check your connection and try again.';
      case 400:
        if (activity === 'pet dungeons') {
          return 'The simulation server could not process these pet settings.';
        }
        return 'The character data could not be processed. Try relogging to your character again.';
      case 408:
      case 504:
        return 'The simulation timed out. Please try again.';
      case 429:
        return 'Too many simulation requests. Please wait a moment and try again.';
    }

    if (error.status >= 500) {
      return 'The simulation server is temporarily unavailable. Please try again shortly.';
    }
  }

  return `Something went wrong while simulating ${activity}. Please try again.`;
}
