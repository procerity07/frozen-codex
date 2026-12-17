/**
 * Session-only interface state shared between the shell and pages (not persisted, not part of profiles).
 * - homeBannerVisible: Home's Living Kingdom banner is on screen, so the top bar can hide its duplicate cycle and reset.
 * - tourOpen: the optional "Show me around" tour was requested. Only one tour can be open at a time.
 * - cyclePicker: the shared cycle-week picker sheet is open (Home banner, Events header).
 */
import { create } from 'zustand';

interface UiState {
  homeBannerVisible: boolean; tourOpen: boolean; cyclePicker: boolean;
  setHomeBannerVisible: (v: boolean) => void; openTour: () => void; closeTour: () => void; setCyclePicker: (v: boolean) => void;
}
export const useUi = create<UiState>((set) => ({
  homeBannerVisible: false, tourOpen: false, cyclePicker: false,
  setHomeBannerVisible: (homeBannerVisible) => set((s) => (s.homeBannerVisible === homeBannerVisible ? s : { homeBannerVisible })),
  openTour: () => set({ tourOpen: true }), closeTour: () => set({ tourOpen: false }),
  setCyclePicker: (cyclePicker) => set({ cyclePicker }),
}));
