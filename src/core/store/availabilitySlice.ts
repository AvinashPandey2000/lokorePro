import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

// The provider's "available for booking" switch, shown in the drawer, on the
// Dashboard and on My Profile — several screens must agree on it. Not persisted,
// so it resets to the safe default (available) on a fresh launch.

export interface AvailabilityState {
  available: boolean;
}

const initialState: AvailabilityState = { available: true };

export const availabilitySlice = createSlice({
  name: 'availability',
  initialState,
  reducers: {
    availabilityChanged: (state, action: PayloadAction<boolean>) => {
      state.available = action.payload;
    },
    availabilityToggled: (state) => {
      state.available = !state.available;
    },
  },
});

export const { availabilityChanged, availabilityToggled } = availabilitySlice.actions;
