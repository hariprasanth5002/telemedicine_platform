import React from 'react';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';

const VideoConsultation = ({ token, serverUrl, onReadyToClose, height = '100%', width = '100%' }) => {
  const [hasConnected, setHasConnected] = React.useState(false);

  if (!token || !serverUrl) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: height, 
        width: width, 
        background: '#0f172a', 
        color: '#94a3b8',
        borderRadius: 8 
      }}>
        <span>Initializing LiveKit video consultation...</span>
      </div>
    );
  }

  return (
    <div style={{ width: width, height: height, background: '#0f172a', borderRadius: 12, overflow: 'hidden', position: 'relative' }}>
      <LiveKitRoom
        video={true}
        audio={true}
        token={token}
        serverUrl={serverUrl}
        connect={true}
        onConnected={() => setHasConnected(true)}
        onDisconnected={() => {
          if (hasConnected && onReadyToClose) {
            onReadyToClose();
          }
        }}
        data-lk-theme="default"
        style={{ height: '100%' }}
      >
        <VideoConference />
      </LiveKitRoom>
    </div>
  );
};

export default VideoConsultation;
