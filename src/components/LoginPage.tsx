import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useDispatch } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppDispatch } from "@/store";
import { azureLogin, localLogin, googleLogin } from "../store/slices/authSlice";
import { authAPI } from "../services/authService";
import { useAuth } from "../hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import aiBackground from "@/assets/ai-background.jpg";
import { isLocalLoginEnabled } from "../config/localAuth";
import { initializeGoogleAuth, triggerGoogleLogin } from "../config/googleAuth";

const PENDING_SSO_KEY = "PENDING_SSO_LOGIN";

const LoginPage = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, isLoading, error } = useAuth();
  const hasTriedAuthRef = useRef(false);
  const [isGoogleAuthReady, setIsGoogleAuthReady] = useState(false);

  // redirect + logout flag from URL
  const redirectUrl = searchParams.get("redirect") || "/dashboard";
  const loggedOut = searchParams.get("loggedOut") === "true";

  // Initialize Google Auth on component mount
  useEffect(() => {
    if (isLocalLoginEnabled()) {
      setIsGoogleAuthReady(false);
      return;
    }

    initializeGoogleAuth()
      .then(() => {
        console.log('[AUTH] Google Identity Services initialized');
        setIsGoogleAuthReady(true);
      })
      .catch((error) => {
        console.error('[AUTH] Failed to initialize Google Auth:', error);
        toast({
          title: "Google Auth Error",
          description: "Failed to initialize Google authentication. Please refresh the page.",
          variant: "destructive",
        });
      });
  }, []);

  // [SWA AUTH - DEPRECATED] 🔐 Hydrate auth ONLY when:
  // - not loggedOut
  // - and we have a pending SSO flag (for Google/Azure)
  // - OR local dev mode is enabled
  useEffect(() => {
    const handleAuthentication = async () => {
      if (hasTriedAuthRef.current) return;
      hasTriedAuthRef.current = true;

      if (loggedOut) {
        console.log("[AUTH] Skipping auto-login because loggedOut=true in URL");
        return;
      }

      const pendingSSO = sessionStorage.getItem(PENDING_SSO_KEY);

      // ⚙️ Local dev: keep existing behavior (auto-login)
      if (isLocalLoginEnabled()) {
        console.log(
          "[AUTH] Local login enabled - auto-authenticating from LoginPage..."
        );
        try {
          const res = await dispatch(localLogin()).unwrap();
          console.log("[AUTH] Local login success (LoginPage)", res);
        } catch (err) {
          console.error("[AUTH] Local auto-login failed:", err);
        }
        return;
      }

      // [SWA AUTH - DEPRECATED] 🌐 Azure/Google: only auto-hydrate if we KNOW we just came back from SSO
      // This is for old SWA redirect flow - not needed for Google OAuth popup
      if (pendingSSO === "azure") {
        console.log(
          `[AUTH] Pending SSO = ${pendingSSO}, hydrating session with azureLogin()`
        );
        try {
          const res = await dispatch(azureLogin()).unwrap();
          console.log("[AUTH] Azure session hydrated", res);
        } catch (err) {
          console.log("[AUTH] SSO hydration failed:", err);
        } finally {
          sessionStorage.removeItem(PENDING_SSO_KEY);
        }
      } else {
        console.log(
          "[AUTH] No pending SSO flag. Not auto-logging in (user must click button)."
        );
      }
    };

    if (!isAuthenticated) {
      handleAuthentication();
    }
  }, [dispatch, isAuthenticated, loggedOut]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      console.log(
        "[AUTH] User is authenticated, redirecting to:",
        redirectUrl
      );
      navigate(redirectUrl, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectUrl]);

  // Show error toast
  useEffect(() => {
    if (error) {
      toast({
        title: "Authentication Error",
        description: error,
        variant: "destructive",
      });
    }
  }, [error]);

  const handleGoogleLogin = async () => {
    console.log("[AUTH] Google login button clicked");

    if (isLocalLoginEnabled()) {
      try {
        const res = await dispatch(localLogin()).unwrap();
        console.log("[AUTH] Local login fulfilled from Google button:", res);
        navigate(redirectUrl, { replace: true });
      } catch (error) {
        console.error("Local login failed:", error);
        toast({
          title: "Login Failed",
          description: "Local login failed. Please try again.",
          variant: "destructive",
        });
      }
      return;
    }

    // Check if Google Auth is ready
    if (!isGoogleAuthReady) {
      toast({
        title: "Google Auth Not Ready",
        description: "Google authentication is still initializing. Please wait a moment and try again.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Trigger Google OAuth popup and get access token
      console.log("[AUTH] Opening Google OAuth popup...");
      const accessToken = await triggerGoogleLogin();
      console.log("[AUTH] Google OAuth popup completed, received access token");

      // Dispatch googleLogin with the access token
      const res = await dispatch(googleLogin(accessToken)).unwrap();
      console.log("[AUTH] Google login successful:", res);
      
      // Navigate to dashboard
      navigate(redirectUrl, { replace: true });
    } catch (error: any) {
      console.error("[AUTH] Google login failed:", error);
      
      // Don't show error toast if user cancelled
      if (error.message && !error.message.includes('popup_closed') && !error.message.includes('cancelled')) {
        toast({
          title: "Google Login Failed",
          description: error.message || "Failed to authenticate with Google. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const handleLocalLogin = async () => {
    console.log("[AUTH] Explicit local login button clicked");
    try {
      const res = await dispatch(localLogin()).unwrap();
      console.log("[AUTH] Local login fulfilled from local button:", res);
      navigate(redirectUrl, { replace: true });
    } catch (error) {
      console.error("Local login failed:", error);
    }
  };

  const showLocalLoginInfo = isLocalLoginEnabled();

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden p-4">
      {/* AI Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40"
        style={{ backgroundImage: `url(${aiBackground})` }}
      />

      {/* AI-Themed Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-blue-950/90 to-indigo-950">
        <div className="absolute inset-0 bg-gradient-to-tr from-blue-950/30 via-indigo-950/35 to-slate-950/40"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_70%,rgba(15,23,42,0.4),transparent_60%)]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(30,41,59,0.3),transparent_50%)]"></div>
      </div>

      {/* Subtle Tech Pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(59,130,246,0.1)_1px,transparent_1px)] bg-[length:50px_50px]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_75%,rgba(139,92,246,0.08)_1px,transparent_1px)] bg-[length:70px_70px]"></div>
      </div>

      {/* Animated Connection Lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <svg className="absolute inset-0 w-full h-full">
          <g className="animate-fade-in">
            <line
              x1="10%"
              y1="20%"
              x2="30%"
              y2="40%"
              stroke="url(#gradient1)"
              strokeWidth="2"
              opacity="0.8"
              className="animate-pulse"
            />
            <line
              x1="70%"
              y1="30%"
              x2="90%"
              y2="60%"
              stroke="url(#gradient2)"
              strokeWidth="2"
              opacity="0.7"
              className="animate-pulse animation-delay-2000"
            />
            <line
              x1="20%"
              y1="80%"
              x2="60%"
              y2="70%"
              stroke="url(#gradient3)"
              strokeWidth="2"
              opacity="0.6"
              className="animate-pulse animation-delay-4000"
            />
            <line
              x1="50%"
              y1="10%"
              x2="80%"
              y2="30%"
              stroke="url(#gradient1)"
              strokeWidth="1.5"
              opacity="0.5"
              className="animate-pulse animation-delay-1000"
            />
            <line
              x1="15%"
              y1="60%"
              x2="45%"
              y2="45%"
              stroke="url(#gradient2)"
              strokeWidth="1.5"
              opacity="0.6"
              className="animate-pulse animation-delay-3000"
            />
          </g>
          <defs>
            <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0" />
              <stop offset="50%" stopColor="#3b82f6" stopOpacity="1" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="gradient2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0" />
              <stop offset="50%" stopColor="#06b6d4" stopOpacity="1" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="gradient3" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
              <stop offset="50%" stopColor="#8b5cf6" stopOpacity="1" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* AI Node Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/6 w-6 h-6 bg-cyan-400/40 rounded-full animate-pulse shadow-2xl shadow-cyan-500/30 ring-2 ring-cyan-400/20"></div>
        <div className="absolute top-1/3 right-1/4 w-4 h-4 bg-blue-400/50 rounded-full animate-ping shadow-2xl shadow-blue-500/30 ring-1 ring-blue-400/30"></div>
        <div className="absolute bottom-1/3 left-1/3 w-7 h-7 bg-purple-400/40 rounded-full animate-pulse animation-delay-2000 shadow-2xl shadow-purple-500/30 ring-2 ring-purple-400/20"></div>
        <div className="absolute bottom-1/4 right-1/6 w-5 h-5 bg-cyan-400/50 rounded-full animate-ping animation-delay-4000 shadow-2xl shadow-cyan-500/30 ring-1 ring-cyan-400/30"></div>
        <div className="absolute top-1/2 left-1/2 w-3 h-3 bg-blue-400/60 rounded-full animate-pulse animation-delay-1000 shadow-xl shadow-blue-500/40"></div>

        <div className="absolute top-20 left-20 w-12 h-2 bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent animate-pulse rounded-full"></div>
        <div className="absolute top-20 left-20 w-2 h-12 bg-gradient-to-b from-transparent via-cyan-400/50 to-transparent animate-pulse rounded-full"></div>
        <div className="absolute bottom-32 right-32 w-16 h-2 bg-gradient-to-r from-transparent via-purple-400/50 to-transparent animate-pulse animation-delay-2000 rounded-full"></div>
        <div className="absolute bottom-32 right-32 w-2 h-16 bg-gradient-to-b from-transparent via-purple-400/50 to-transparent animate-pulse animation-delay-2000 rounded-full"></div>

        <div className="absolute top-1/2 left-8 flex space-x-2">
          <div className="w-2 h-2 bg-blue-400/70 rounded-full animate-ping shadow-lg shadow-blue-500/50"></div>
          <div className="w-2 h-2 bg-cyan-400/70 rounded-full animate-ping animation-delay-1000 shadow-lg shadow-blue-500/50"></div>
          <div className="w-2 h-2 bg-purple-400/70 rounded-full animate-ping animation-delay-2000 shadow-lg shadow-purple-500/50"></div>
        </div>
        <div className="absolute bottom-1/3 right-8 flex flex-col space-y-2">
          <div className="w-2 h-2 bg-purple-400/70 rounded-full animate-ping shadow-lg shadow-purple-500/50"></div>
          <div className="w-2 h-2 bg-blue-400/70 rounded-full animate-ping animation-delay-1000 shadow-lg shadow-blue-500/50"></div>
          <div className="w-2 h-2 bg-cyan-400/70 rounded-full animate-ping animation-delay-2000 shadow-lg shadow-cyan-500/50"></div>
        </div>
      </div>

      {/* Floating AI-themed Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/5 left-1/4 w-80 h-80 bg-gradient-to-br from-cyan-500/8 to-blue-500/12 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
        <div className="absolute top-2/5 right-1/4 w-96 h-96 bg-gradient-to-br from-blue-500/8 to-purple-500/12 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-1/4 left-1/3 w-88 h-88 bg-gradient-to-br from-purple-500/8 to-cyan-500/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
      </div>

      <Card className="relative w-full max-w-md shadow-2xl border-0 bg-white rounded-2xl backdrop-blur-sm z-10">
        <CardHeader className="text-center space-y-6 px-12 py-12">
          <div className="mx-auto w-32 h-32 bg-gradient-to-br from-primary to-purple-600 rounded-3xl flex items-center justify-center mb-6 shadow-lg">
            <img
              src="/image.png"
              alt="Logo"
              className="w-24 h-24 object-contain"
            />
          </div>
          <CardTitle className="text-3xl font-bold text-gray-900">
            {showLocalLoginInfo
              ? "Local Development Mode"
              : "Welcome to Syngentix"}
          </CardTitle>
          <CardDescription className="text-gray-600 text-base">
            {showLocalLoginInfo
              ? "Auto-authenticating with local development user..."
              : "Sign in with Google to access your agent management dashboard"}
          </CardDescription>

          {showLocalLoginInfo && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
              <p className="font-medium">Local Login Active</p>
              <p>Using static user: hemant.solanki@freshcodes.net</p>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-4 px-12 pb-12">
          <Button
            onClick={handleGoogleLogin}
            disabled={isLoading || (!isLocalLoginEnabled() && !isGoogleAuthReady)}
            className="w-full h-12 bg-white hover:bg-gray-50 border border-gray-300 shadow-sm rounded-lg text-gray-700 hover:text-gray-900 font-medium transition-all duration-200 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            variant="outline"
          >
            {isLoading ? (
              <div className="w-5 h-5 mr-3 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
            ) : (
              <div className="w-5 h-5 mr-3">
                <svg viewBox="0 0 24 24" className="w-5 h-5">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              </div>
            )}
            {isLoading
              ? "Authenticating..."
              : !isLocalLoginEnabled() && !isGoogleAuthReady
              ? "Initializing Google Auth..."
              : showLocalLoginInfo
              ? "Continue with Local Login"
              : "Continue with Google"}
          </Button>

          {showLocalLoginInfo && (
            <Button
              onClick={handleLocalLogin}
              disabled={isLoading}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium transition-all duration-300 rounded-full shadow-md"
            >
              {isLoading ? (
                <div className="w-5 h-5 mr-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <svg
                  className="w-5 h-5 mr-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              )}
              {isLoading ? "Authenticating..." : "Quick Local Login"}
            </Button>
          )}

          <p className="text-xs text-gray-500 text-center leading-relaxed">
            {showLocalLoginInfo
              ? "Local development mode - no external authentication required"
              : "By continuing, you agree to our terms of service and privacy policy"}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginPage;
