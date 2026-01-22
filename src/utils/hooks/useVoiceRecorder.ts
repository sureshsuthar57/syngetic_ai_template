// src/hooks/useVoiceRecorder.ts
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

interface UseVoiceRecorderOptions {
  /** whether parent allows recording (e.g. has selectedConversation) */
  canRecord?: boolean;
  /** whether AI is currently thinking */
  isThinking?: boolean;
  /** whether messages are loading */
  loadingMessages?: boolean;
  /** parent callback to update the text input */
  onTranscriptChange: (text: string) => void;
}

export const useVoiceRecorder = ({
  canRecord = true,
  isThinking = false,
  loadingMessages = false,
  onTranscriptChange,
}: UseVoiceRecorderOptions) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isAudioSupported, setIsAudioSupported] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0); // seconds

  const recognitionRef = useRef<any | null>(null);
  const recordingTimerRef = useRef<number | null>(null);

  // init SpeechRecognition
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SR) {
      setIsAudioSupported(false);
      return;
    }

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US"; // change if needed

    recognitionRef.current = recognition;
    setIsAudioSupported(true);

    return () => {
      // cleanup on unmount
      if (recognitionRef.current) {
        recognitionRef.current.stop?.();
      }
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
      }
    };
  }, []);

  const startRecording = useCallback(() => {
    if (!canRecord) {
      toast.error("Please select a conversation first");
      return;
    }

    const recognition = recognitionRef.current;
    if (!recognition) {
      toast.error("Voice recording not supported in this browser");
      return;
    }

    // clear previous text and timer
    onTranscriptChange("");
    setRecordingDuration(0);

    // timer for UI
    const startTime = Date.now();
    recordingTimerRef.current = window.setInterval(() => {
      setRecordingDuration(Math.floor((Date.now() - startTime) / 1000));
    }, 500);

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      console.log(transcript, "Verify Transcript");
      onTranscriptChange(transcript);
    };

    recognition.onend = () => {
      setIsRecording(false);
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    };

    recognition.onerror = (e: any) => {
      console.error("Speech recognition error", e);
      toast.error("Voice recognition error");
      setIsRecording(false);
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    };

    recognition.start();
    setIsRecording(true);
  }, [canRecord, onTranscriptChange]);

  const stopRecording = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.stop();
    }
    // onend handler will clean up timer & state
  }, []);

  const cancelRecording = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onresult = null;
      recognition.stop();
    }

    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    setIsRecording(false);
    setRecordingDuration(0);
    onTranscriptChange(""); // clear dictated text
  }, [onTranscriptChange]);

  const toggleRecording = useCallback(() => {
    if (!isAudioSupported || isThinking || loadingMessages) return;

    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [
    isAudioSupported,
    isThinking,
    loadingMessages,
    isRecording,
    startRecording,
    stopRecording,
  ]);

  // extra alias so you can use handleStopRecording in UI
  const handleStopRecording = useCallback(() => {
    stopRecording();
  }, [stopRecording]);

  return {
    isRecording,
    isAudioSupported,
    recordingDuration,
    startRecording,
    stopRecording,       // original
    handleStopRecording, // new alias
    cancelRecording,
    toggleRecording,
  };
};
