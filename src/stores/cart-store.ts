import { create } from "zustand";

export interface CartItem {
  serviceId: string;
  vendorId: string;
  title: string;
  price: number;
  durationMinutes: number;
  vendorName: string;
}

interface CartState {
  item: CartItem | null;
  scheduledAt: string | null;
  notes: string;
  setItem: (item: CartItem) => void;
  setScheduledAt: (date: string | null) => void;
  setNotes: (notes: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  item: null,
  scheduledAt: null,
  notes: "",
  setItem: (item) => set({ item }),
  setScheduledAt: (scheduledAt) => set({ scheduledAt }),
  setNotes: (notes) => set({ notes }),
  clearCart: () => set({ item: null, scheduledAt: null, notes: "" }),
}));
