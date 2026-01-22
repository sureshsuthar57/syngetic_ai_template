import { useEffect, useState } from "react";
import { Bot, Sparkles, Zap, Cpu, Network, Brain } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

interface ConnectionUIProps {
  isVisible: boolean;
  isDisconnecting?: boolean;
  agentName?: string;
  onComplete?: () => void;
}

const ConnectionUI = ({
  isVisible,
  isDisconnecting = false,
  agentName = "AI Agent",
  onComplete,
}: ConnectionUIProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const { theme } = useTheme();
  const isLight = theme === "light";

  // Check if agent graphics are enabled via environment variable
  const enableGraphics = import.meta.env.VITE_ENABLE_AGENT_GRAPHICS === "true";

  useEffect(() => {
    if (!isVisible) {
      setCurrentStep(0);
      setProgress(0);
      return;
    }

    const steps = isDisconnecting
      ? [
          "Disconnecting from current agent...",
          "Clearing session data...",
          "Establishing new connection...",
          "Connecting to " + agentName + "...",
        ]
      : [
          "Initializing connection...",
          "Establishing secure channel...",
          "Loading agent data...",
          "Connecting to " + agentName + "...",
        ];

    const stepDuration = 300; // 0.3 seconds per step
    const totalDuration = steps.length * stepDuration;

    let startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / totalDuration) * 100, 100);
      setProgress(newProgress);

      const currentStepIndex = Math.floor(elapsed / stepDuration);
      if (currentStepIndex < steps.length) {
        setCurrentStep(currentStepIndex);
      } else {
        clearInterval(interval);
        setTimeout(() => {
          onComplete?.();
        }, 200);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [isVisible, isDisconnecting, agentName, onComplete]);

  if (!isVisible) return null;

  const steps = isDisconnecting
    ? [
        "Disconnecting from current agent...",
        "Clearing session data...",
        "Establishing new connection...",
        "Connecting to " + agentName + "...",
      ]
    : [
        "Initializing connection...",
        "Establishing secure channel...",
        "Loading agent data...",
        "Connecting to " + agentName + "...",
      ];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm ${
        isLight
          ? "bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50"
          : "bg-gradient-to-br from-slate-950 via-blue-950/95 to-indigo-950"
      }`}
    >
      {/* Background gradient layers */}
      <div
        className={`absolute inset-0 ${
          isLight
            ? "bg-gradient-to-br from-slate-100 via-blue-100/70 to-indigo-100"
            : "bg-gradient-to-br from-slate-950 via-blue-950/90 to-indigo-950"
        }`}
      >
        <div
          className={`absolute inset-0 bg-gradient-to-tr ${
            isLight
              ? "from-blue-200/40 via-indigo-100/50 to-slate-100/40"
              : "from-blue-950/30 via-indigo-950/35 to-slate-950/40"
          }`}
        ></div>
        <div
          className={`absolute inset-0 ${
            isLight
              ? "bg-[radial-gradient(circle_at_30%_70%,rgba(191,219,254,0.5),transparent_60%)]"
              : "bg-[radial-gradient(circle_at_30%_70%,rgba(15,23,42,0.4),transparent_60%)]"
          }`}
        ></div>
        <div
          className={`absolute inset-0 ${
            isLight
              ? "bg-[radial-gradient(circle_at_70%_30%,rgba(221,214,254,0.45),transparent_50%)]"
              : "bg-[radial-gradient(circle_at_70%_30%,rgba(30,41,59,0.3),transparent_50%)]"
          }`}
        ></div>
      </div>

      {/* Subtle tech pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
        <div
          className={`absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(59,130,246,0.12)_1px,transparent_1px)] bg-[length:50px_50px]`}
        ></div>
        <div
          className={`absolute inset-0 bg-[radial-gradient(circle_at_75%_75%,rgba(139,92,246,0.1)_1px,transparent_1px)] bg-[length:70px_70px]`}
        ></div>
      </div>

      {/* Animated connection lines (optional) */}
      {enableGraphics && (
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
      )}

      {/* AI node elements (optional) */}
      {enableGraphics && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Main AI nodes */}
          <div className="absolute top-1/4 left-1/6 w-6 h-6 bg-cyan-400/40 rounded-full animate-pulse shadow-2xl shadow-cyan-500/30 ring-2 ring-cyan-400/20"></div>
          <div className="absolute top-1/3 right-1/4 w-4 h-4 bg-blue-400/50 rounded-full animate-ping shadow-2xl shadow-blue-500/30 ring-1 ring-blue-400/30"></div>
          <div className="absolute bottom-1/3 left-1/3 w-7 h-7 bg-purple-400/40 rounded-full animate-pulse animation-delay-2000 shadow-2xl shadow-purple-500/30 ring-2 ring-purple-400/20"></div>
          <div className="absolute bottom-1/4 right-1/6 w-5 h-5 bg-cyan-400/50 rounded-full animate-ping animation-delay-4000 shadow-2xl shadow-cyan-500/30 ring-1 ring-cyan-400/30"></div>
          <div className="absolute top-1/2 left-1/2 w-3 h-3 bg-blue-400/60 rounded-full animate-pulse animation-delay-1000 shadow-xl shadow-blue-500/40"></div>

          {/* Circuit-like patterns */}
          <div className="absolute top-20 left-20 w-12 h-2 bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent animate-pulse rounded-full"></div>
          <div className="absolute top-20 left-20 w-2 h-12 bg-gradient-to-b from-transparent via-cyan-400/50 to-transparent animate-pulse rounded-full"></div>
          <div className="absolute bottom-32 right-32 w-16 h-2 bg-gradient-to-r from-transparent via-purple-400/50 to-transparent animate-pulse animation-delay-2000 rounded-full"></div>
          <div className="absolute bottom-32 right-32 w-2 h-16 bg-gradient-to-b from-transparent via-purple-400/50 to-transparent animate-pulse animation-delay-2000 rounded-full"></div>

          {/* Data flow indicators */}
          <div className="absolute top-1/2 left-8 flex space-x-2">
            <div className="w-2 h-2 bg-blue-400/70 rounded-full animate-ping shadow-lg shadow-blue-500/50"></div>
            <div className="w-2 h-2 bg-cyan-400/70 rounded-full animate-ping animation-delay-1000 shadow-lg shadow-cyan-500/50"></div>
            <div className="w-2 h-2 bg-purple-400/70 rounded-full animate-ping animation-delay-2000 shadow-lg shadow-blue-500/50"></div>
          </div>
          <div className="absolute bottom-1/3 right-8 flex flex-col space-y-2">
            <div className="w-2 h-2 bg-purple-400/70 rounded-full animate-ping shadow-lg shadow-purple-500/50"></div>
            <div className="w-2 h-2 bg-blue-400/70 rounded-full animate-ping animation-delay-1000 shadow-lg shadow-blue-500/50"></div>
            <div className="w-2 h-2 bg-cyan-400/70 rounded-full animate-ping animation-delay-2000 shadow-lg shadow-cyan-500/50"></div>
          </div>
        </div>
      )}

      {/* Floating blobs (optional) */}
      {enableGraphics && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/5 left-1/4 w-80 h-80 bg-gradient-to-br from-cyan-500/8 to-blue-500/12 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
          <div className="absolute top-2/5 right-1/4 w-96 h-96 bg-gradient-to-br from-blue-500/8 to-purple-500/12 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
          <div className="absolute bottom-1/4 left-1/3 w-88 h-88 bg-gradient-to-br from-purple-500/8 to-cyan-500/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
        </div>
      )}

      {/* Main content */}
      <div
        className={`relative z-10 text-center space-y-8 max-w-md mx-auto px-6 ${
          isLight ? "text-slate-900" : "text-white"
        }`}
      >
        {/* Central AI icon */}
        <div className="relative">
          {/* Outer ring */}
          <div
            className={`w-32 h-32 border-4 rounded-full animate-spin-slow mx-auto mb-6 ${
              isLight ? "border-cyan-400/40" : "border-cyan-500/30"
            }`}
          ></div>

          {/* Middle ring */}
          <div
            className={`absolute inset-4 w-24 h-24 border-4 rounded-full animate-spin-slow-reverse mx-auto ${
              isLight ? "border-blue-400/50" : "border-blue-500/40"
            }`}
          ></div>

          {/* Inner circle */}
          <div
            className={`absolute inset-8 w-16 h-16 rounded-full flex items-center justify-center animate-pulse ${
              isLight
                ? "bg-gradient-to-br from-cyan-500 to-blue-500"
                : "bg-gradient-to-br from-cyan-600 to-blue-600"
            }`}
          >
            <Bot className="w-8 h-8 text-white" />
          </div>

          {/* Orbiting elements */}
          {enableGraphics && (
            <div className="absolute inset-0 w-32 h-32">
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="w-4 h-4 bg-cyan-400 rounded-full animate-ping"></div>
              </div>
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2">
                <div
                  className="w-3 h-3 bg-blue-400 rounded-full animate-ping"
                  style={{ animationDelay: "0.5s" }}
                ></div>
              </div>
              <div className="absolute left-0 top-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div
                  className="w-3 h-3 bg-purple-400 rounded-full animate-ping"
                  style={{ animationDelay: "1s" }}
                ></div>
              </div>
              <div className="absolute right-0 top-1/2 transform translate-x-1/2 -translate-y-1/2">
                <div
                  className="w-4 h-4 bg-indigo-400 rounded-full animate-ping"
                  style={{ animationDelay: "1.5s" }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Connection status */}
        <div className="space-y-4">
          <h2
            className={`text-2xl font-bold ${
              isLight ? "text-slate-900" : "text-white"
            }`}
          >
            {isDisconnecting ? "Switching Agents" : "Connecting to Agent"}
          </h2>

          <p
            className={`text-lg ${isLight ? "text-blue-700" : "text-cyan-300"}`}
          >
            {steps[currentStep]}
          </p>

          {/* Progress bar */}
          <div
            className={`w-full rounded-full h-2 overflow-hidden backdrop-blur-sm ${
              isLight ? "bg-slate-200/80" : "bg-slate-800/50"
            }`}
          >
            <div
              className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          <p
            className={
              isLight ? "text-slate-500 text-sm" : "text-slate-400 text-sm"
            }
          >
            {Math.round(progress)}% Complete
          </p>
        </div>

        {/* Status icons */}
        <div className="flex justify-center space-x-6">
          <div className="flex flex-col items-center space-y-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                currentStep >= 0
                  ? "bg-cyan-500"
                  : isLight
                  ? "bg-slate-300"
                  : "bg-slate-600"
              }`}
            >
              <Network className="w-4 h-4 text-white" />
            </div>
            <span
              className={`text-xs ${
                isLight ? "text-slate-500" : "text-slate-400"
              }`}
            >
              Network
            </span>
          </div>

          <div className="flex flex-col items-center space-y-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                currentStep >= 1
                  ? "bg-blue-500"
                  : isLight
                  ? "bg-slate-300"
                  : "bg-slate-600"
              }`}
            >
              <Cpu className="w-4 h-4 text-white" />
            </div>
            <span
              className={`text-xs ${
                isLight ? "text-slate-500" : "text-slate-400"
              }`}
            >
              Processing
            </span>
          </div>

          <div className="flex flex-col items-center space-y-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                currentStep >= 2
                  ? "bg-purple-500"
                  : isLight
                  ? "bg-slate-300"
                  : "bg-slate-600"
              }`}
            >
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span
              className={`text-xs ${
                isLight ? "text-slate-500" : "text-slate-400"
              }`}
            >
              AI Core
            </span>
          </div>

          <div className="flex flex-col items-center space-y-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                currentStep >= 3
                  ? "bg-indigo-500"
                  : isLight
                  ? "bg-slate-300"
                  : "bg-slate-600"
              }`}
            >
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span
              className={`text-xs ${
                isLight ? "text-slate-500" : "text-slate-400"
              }`}
            >
              Ready
            </span>
          </div>
        </div>

        {/* Agent name */}
        <div
          className={`rounded-lg p-4 border backdrop-blur-sm ${
            isLight
              ? "bg-white/70 border-slate-200 shadow-sm"
              : "bg-slate-800/50 border-slate-700"
          }`}
        >
          <div className="flex items-center justify-center space-x-3">
            <Bot
              className={`w-5 h-5 ${
                isLight ? "text-cyan-500" : "text-cyan-400"
              }`}
            />
            <span
              className={`font-medium ${
                isLight ? "text-slate-900" : "text-white"
              }`}
            >
              {agentName}
            </span>
            <Zap className="w-5 h-5 text-yellow-400 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Bottom decorative dots */}
      {enableGraphics && (
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex space-x-4">
          <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"></div>
          <div
            className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
            style={{ animationDelay: "0.2s" }}
          ></div>
          <div
            className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
            style={{ animationDelay: "0.4s" }}
          ></div>
          <div
            className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"
            style={{ animationDelay: "0.6s" }}
          ></div>
        </div>
      )}
    </div>
  );
};

export default ConnectionUI;
