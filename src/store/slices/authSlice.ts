import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { authAPI, fetchGoogleUserProfile } from '@/services/authService.ts';
import { isLocalLoginEnabled, getStaticUserData } from '@/config/localAuth.ts';
import myselfService from '@/services/myselfService';

export interface User {
  id: string;
  email: string;
  name: string;
  picture: string;
  googleId: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};


// Google OAuth Login
export const googleLogin = createAsyncThunk(
  'auth/googleLogin',
  async (accessToken: string, { rejectWithValue }) => {
    try {
      // Fetch user profile from Google
      const googleProfile = await fetchGoogleUserProfile(accessToken);

      if (!googleProfile.email) {
        throw new Error('No email received from Google');
      }

      // Verify authorization via /user/myself before storing session
      try {
        await myselfService.getMyself(googleProfile.email);
      } catch (e: any) {
        const status = e?.status;
        if (status === 401 || status === 403) {
          return rejectWithValue('Unauthorized user');
        }
        return rejectWithValue('Login authorization check failed');
      }

      // Return user data in the format expected by the app
      return {
        user: {
          id: googleProfile.sub,
          email: googleProfile.email,
          name: googleProfile.name || googleProfile.email.split('@')[0],
          picture: googleProfile.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(googleProfile.name || googleProfile.email)}&background=0D8ABC&color=fff`,
          googleId: googleProfile.sub,
        },
        token: accessToken, // Store the Google access token
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Google login failed');
    }
  }
);

// [SWA AUTH - DEPRECATED] Async thunks
export const azureLogin = createAsyncThunk(
  'auth/azureLogin',
  async (_, { rejectWithValue }) => {
    try {
      // [SWA AUTH - DEPRECATED] Old SWA auth check
      const response = await authAPI.checkAuth();
      if (!response) {
        throw new Error('Not authenticated');
      }

      // Verify authorization via /user/myself before storing session
      try {
        await myselfService.getMyself(response.user.email);
      } catch (e: any) {
        const status = e?.status;
        if (status === 401 || status === 403) {
          return rejectWithValue('Unauthorized user');
        }
        return rejectWithValue('Login authorization check failed');
      }

      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Azure login failed');
    }
  }
);



export const localLogin = createAsyncThunk(
  'auth/localLogin',
  async (_, { rejectWithValue }) => {
    try {
      if (!isLocalLoginEnabled()) {
        throw new Error('Local login is not enabled');
      }

      const staticUser = getStaticUserData();
      // Verify authorization via /user/myself before storing session
      try {
        await myselfService.getMyself(staticUser.userDetails);
      } catch (e: any) {
        const status = e?.status;
        if (status === 401 || status === 403) {
          return rejectWithValue('Unauthorized user');
        }
        return rejectWithValue('Login authorization check failed');
      }

      return {
        user: {
          id: staticUser.userId,
          email: staticUser.userDetails,
          name: staticUser.name,
          picture: `https://ui-avatars.com/api/?name=${encodeURIComponent(staticUser.name)}&background=0D8ABC&color=fff`,
          googleId: staticUser.userId
        },
        token: 'local-dev-token'
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Local login failed');
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authAPI.logout(); // server-side / Azure logout if needed
    } catch (e: any) {
      console.error('Logout API failed', e);
      // still continue to clear client-side auth
    } finally {
      // FORCE CLEAR on client
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch (err) {
        console.error('Storage clear error', err);
      }
    }

    return null;
  }
);
;

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCredentials: (state, action: PayloadAction<{ user: User; token: string }>) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.error = null;
    },
    clearAuth: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Google Login
      .addCase(googleLogin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(googleLogin.fulfilled, (state, action) => {
        console.log('Google login fulfilled', action.payload);
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(googleLogin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // [SWA AUTH - DEPRECATED] Azure Login
      .addCase(azureLogin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(azureLogin.fulfilled, (state, action) => {
        console.log('azure login fulfilled', action.payload);
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(azureLogin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Local Login
      .addCase(localLogin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(localLogin.fulfilled, (state, action) => {
        console.log('local login fulfilled ', action.payload);
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(localLogin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.error = null;
      });
  },
});

export const { clearError, setCredentials, clearAuth } = authSlice.actions;
export default authSlice.reducer;