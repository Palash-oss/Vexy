import { Room, RoomEvent, RemoteParticipant, RemoteTrack, RemoteTrackPublication, Track } from 'livekit-client';
import { AccessToken } from 'livekit-server-sdk';
import 'dotenv/config';

/**
 * Production-Grade LiveKit Voice Worker (TypeScript)
 * Note: While this handles room connection, for advanced Voice AI (VAD/STT), 
 * the Python Voice Agent is recommended.
 */
export class VoiceWorker {
  private room: Room;
  private url = 'ws://localhost:7880';

  constructor() {
    this.room = new Room({
      adaptiveStream: true,
      dynacast: true,
    });

    this.setupEventListeners();
  }

  private setupEventListeners() {
    this.room
      .on(RoomEvent.TrackSubscribed, (track: RemoteTrack, publication: RemoteTrackPublication, participant: RemoteParticipant) => {
        if (track.kind === Track.Kind.Audio) {
          console.log(`[Voice] Subscribed to audio from ${participant.identity}`);
          // In a real production setup, you would pipe this audio buffer to an STT engine
        }
      })
      .on(RoomEvent.Disconnected, () => {
        console.warn('[Voice] Disconnected from LiveKit');
      });
  }

  async connect(roomName: string, participantName: string) {
    const token = await this.generateToken(roomName, participantName);
    
    try {
      await this.room.connect(this.url, token);
      console.log(`[Voice] Connected to room: ${roomName} as ${participantName}`);
    } catch (error) {
      console.error('[Voice] Connection failed:', error);
    }
  }

  private async generateToken(roomName: string, participantName: string): Promise<string> {
    // Generate a token for the worker to join the room
    const at = new AccessToken(
      process.env.LIVEKIT_API_KEY,
      process.env.LIVEKIT_API_SECRET,
      {
        identity: participantName,
      }
    );
    at.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true });
    return at.toJwt();
  }
}

// Auto-start if run directly
if (import.meta.main) {
  const worker = new VoiceWorker();
  worker.connect('vexy-voice-room', 'vexy-agent-ts').catch(console.error);
}
