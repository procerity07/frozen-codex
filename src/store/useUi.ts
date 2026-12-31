/**
 * Session-only interface state shared between the shell and pages (not persisted, not part of profiles).
 * - tourOpen: the optional "Show me around" tour was requested. Only one tour can be open at a time.
 * - cyclePicker: the shared cycle-week picker sheet is open (Home banner, Events header).
 */
import { create } from 'zustand';

interface UiState {
  tourOpen: boolean; cyclePicker: boolean;
  openTour: () => void; closeTour: () => void; setCyclePicker: (v: boolean) => void;
}
export const useUi = create<UiState>((set) => ({
  tourOpen: false, cyclePicker: false,
  openTour: () => set({ tourOpen: true }), closeTour: () => set({ tourOpen: false }),
  setCyclePicker: (cyclePicker) => set({ cyclePicker }),
}));
