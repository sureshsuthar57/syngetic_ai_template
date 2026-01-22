/**
 * Azure TTS Service using Microsoft Cognitive Services Speech SDK
 */

import * as sdk from "microsoft-cognitiveservices-speech-sdk";

export interface AzureTTSConfig {
  subscriptionKey: string;
  region: string;
  voiceName?: string;
}

export class AzureTTSService {
  private synthesizer: sdk.SpeechSynthesizer | null = null;
  private config: AzureTTSConfig;
  private isPlaying: boolean = false;
  private isPaused: boolean = false;
  private audioContext: AudioContext | null = null;
  private audioSource: AudioBufferSourceNode | null = null;
  private audioBuffer: AudioBuffer | null = null;

  constructor(config: AzureTTSConfig) {
    this.config = {
      voiceName: "en-US-JaneNeural",
      ...config,
    };
  }

  /**
   * Initialize the speech synthesizer
   */
  private initializeSynthesizer(): sdk.SpeechSynthesizer {
    if (this.synthesizer) {
      return this.synthesizer;
    }

    const speechConfig = sdk.SpeechConfig.fromSubscription(
      this.config.subscriptionKey,
      this.config.region
    );

    // Set the voice
    if (this.config.voiceName) {
      speechConfig.speechSynthesisVoiceName = this.config.voiceName;
    }

    // Create synthesizer
    this.synthesizer = new sdk.SpeechSynthesizer(speechConfig, null);

    return this.synthesizer;
  }

  /**
   * Generate SSML for the text
   */
  private generateSSML(text: string): string {
    // Escape XML special characters
    const escapedText = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");

    return `<?xml version="1.0" encoding="UTF-8"?>
<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis"
       xmlns:mstts="http://www.w3.org/2001/mstts" xml:lang="en-US">
  <voice name="${this.config.voiceName || "en-US-JaneNeural"}">
    <mstts:express-as style="professional">
      <prosody rate="-5%" pitch="-2%">
        ${escapedText}
      </prosody>
    </mstts:express-as>
  </voice>
</speak>`;
  }

  /**
   * Synthesize speech from text
   */
  async synthesize(text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.isPlaying) {
        this.stop();
      }

      const synthesizer = this.initializeSynthesizer();

      // Generate SSML
      const ssml = this.generateSSML(text);

      synthesizer.speakSsmlAsync(
        ssml,
        (result) => {
          if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
            // Get audio data
            const audioData = result.audioData;
            this.playAudioData(audioData)
              .then(() => {
                this.isPlaying = false;
                this.isPaused = false;
                resolve();
              })
              .catch(reject);
          } else if (result.reason === sdk.ResultReason.Canceled) {
            const cancellation = sdk.CancellationDetails.fromResult(result);
            reject(new Error(`Speech synthesis canceled: ${cancellation.reason}`));
          } else {
            reject(new Error(`Speech synthesis failed: ${result.reason}`));
          }
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  /**
   * Play audio data using Web Audio API
   */
  private async playAudioData(audioData: ArrayBuffer): Promise<void> {
    return new Promise((resolve, reject) => {
      // Create or reuse AudioContext
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext ||
          (window as any).webkitAudioContext)();
      }

      const audioContext = this.audioContext;

      // Ensure AudioContext is running (required for autoplay policies)
      if (audioContext.state === "suspended") {
        audioContext.resume();
      }

      // Decode audio data
      audioContext.decodeAudioData(audioData.slice(0)).then(
        (buffer) => {
          this.audioBuffer = buffer;

          // Create source node
          const source = audioContext.createBufferSource();
          source.buffer = buffer;

          // Set up event handlers
          source.onended = () => {
            this.isPlaying = false;
            this.isPaused = false;
            this.audioSource = null;
            resolve();
          };

          // Note: AudioBufferSourceNode doesn't have onerror property
          // Errors are handled via decodeAudioData promise rejection

          // Connect to destination and play
          source.connect(audioContext.destination);
          source.start(0);

          this.audioSource = source;
          this.isPlaying = true;
          this.isPaused = false;
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  /**
   * Pause playback
   */
  pause(): void {
    if (this.audioContext && this.audioSource && this.isPlaying) {
      try {
        // Note: AudioBufferSourceNode doesn't support pause/resume directly
        // We need to stop and recreate from the saved buffer
        // For now, we'll suspend the AudioContext
        this.audioContext.suspend();
        this.isPaused = true;
        this.isPlaying = false;
      } catch (e) {
        console.warn("Error pausing audio:", e);
      }
    }
  }

  /**
   * Resume playback
   */
  resume(): void {
    if (this.audioContext && this.audioBuffer && this.isPaused) {
      // Since AudioBufferSourceNode can't be resumed, we need to recreate it
      // Stop the current source if it exists
      if (this.audioSource) {
        try {
          this.audioSource.stop();
        } catch (e) {
          // Source may already be stopped
        }
      }

      // Resume AudioContext
      this.audioContext.resume().then(() => {
        // Recreate source from buffer
        const source = this.audioContext!.createBufferSource();
        source.buffer = this.audioBuffer!;

        source.onended = () => {
          this.isPlaying = false;
          this.isPaused = false;
          this.audioSource = null;
        };

        // Note: AudioBufferSourceNode doesn't have onerror property

        source.connect(this.audioContext!.destination);
        source.start(0);

        this.audioSource = source;
        this.isPlaying = true;
        this.isPaused = false;
      });
    }
  }

  /**
   * Stop playback
   */
  stop(): void {
    if (this.audioSource) {
      try {
        this.audioSource.stop();
      } catch (e) {
        // Source may already be stopped
      }
      this.audioSource = null;
    }

    // Don't close AudioContext, just suspend it for reuse
    if (this.audioContext && this.audioContext.state !== "closed") {
      this.audioContext.suspend();
    }

    this.isPlaying = false;
    this.isPaused = false;
    this.audioBuffer = null;
  }

  /**
   * Get current playback state
   */
  getState(): { isPlaying: boolean; isPaused: boolean } {
    return {
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
    };
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    this.stop();
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    if (this.synthesizer) {
      this.synthesizer.close();
      this.synthesizer = null;
    }
  }
}

/**
 * Get Azure TTS configuration from environment or window
 */
export const getAzureTTSConfig = (): AzureTTSConfig | null => {
  // Try to get from window object (can be set by app)
  const windowConfig = (window as any).AZURE_TTS_CONFIG;
  if (windowConfig) {
    return {
      subscriptionKey: windowConfig.subscriptionKey,
      region: windowConfig.region,
      voiceName: windowConfig.voiceName || "en-US-JaneNeural",
    };
  }

  // Try to get from environment variables
  const subscriptionKey =
    import.meta.env.VITE_AZURE_SPEECH_KEY ||
    import.meta.env.VITE_AZURE_TTS_SUBSCRIPTION_KEY;
  const region =
    import.meta.env.VITE_AZURE_SPEECH_REGION ||
    import.meta.env.VITE_AZURE_TTS_REGION;

  if (subscriptionKey && region) {
    return {
      subscriptionKey,
      region,
      voiceName: "en-US-JaneNeural",
    };
  }

  return null;
};

