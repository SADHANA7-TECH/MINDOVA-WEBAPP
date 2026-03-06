import React, { useEffect, useRef, useState } from 'react';
import Peer from 'peerjs';
import { Button, Card } from './UI';
import { Video, VideoOff, Mic, MicOff, PhoneOff, Users } from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';

interface StudyCallProps {
  groupId: string;
  userId: string;
  username: string;
  onClose: () => void;
}

export const StudyCall = ({ groupId, userId, username, onClose }: StudyCallProps) => {
  const [peer, setPeer] = useState<Peer | null>(null);
  const [myStream, setMyStream] = useState<MediaStream | null>(null);
  const [peers, setPeers] = useState<Record<string, { stream: MediaStream; username: string }>>({});
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const myVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const initPeer = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });
        setMyStream(stream);
        if (myVideoRef.current) myVideoRef.current.srcObject = stream;

        const newPeer = new Peer(`${groupId}-${userId}`, {
          host: '0.peerjs.com',
          port: 443,
          secure: true
        });

        newPeer.on('open', async (id) => {
          console.log('My peer ID is: ' + id);
          setPeer(newPeer);

          // Try to call other members
          const { data: membersData } = await supabase
            .from('group_members')
            .select('user_id')
            .eq('group_id', groupId);

          if (membersData) {
            membersData.forEach(member => {
              if (member.user_id !== userId) {
                const targetId = `${groupId}-${member.user_id}`;
                console.log('Attempting to call:', targetId);
                const call = newPeer.call(targetId, stream);
                
                call.on('stream', async (remoteStream) => {
                  const remoteUserId = member.user_id;
                  let remoteUsername = 'Group Member';
                  const { data } = await supabase.from('profiles').select('username').eq('id', remoteUserId).single();
                  if (data) remoteUsername = data.username;
                  
                  setPeers(prev => {
                    if (prev[targetId]) return prev;
                    return {
                      ...prev,
                      [targetId]: { stream: remoteStream, username: remoteUsername }
                    };
                  });
                });
              }
            });
          }
        });

        newPeer.on('call', (call) => {
          console.log('Incoming call from:', call.peer);
          call.answer(stream);
          call.on('stream', async (remoteStream) => {
            const remoteUserId = call.peer.split('-').pop();
            let remoteUsername = 'Group Member';
            if (remoteUserId) {
              const { data } = await supabase.from('profiles').select('username').eq('id', remoteUserId).single();
              if (data) remoteUsername = data.username;
            }
            setPeers(prev => {
              if (prev[call.peer]) return prev;
              return {
                ...prev,
                [call.peer]: { stream: remoteStream, username: remoteUsername }
              };
            });
          });
        });

        // In a real app, we'd use a signaling server to find other peers.
        // For this demo, we'll assume peers are named predictably: groupId-userId
        // We'll need a way to discover who else is in the call.
        // For now, let's just handle incoming calls.
      } catch (err) {
        console.error('Failed to get local stream', err);
        alert('Could not access camera/microphone. Please check permissions.');
      }
    };

    initPeer();

    return () => {
      myStream?.getTracks().forEach(track => track.stop());
      peer?.destroy();
    };
  }, []);

  const toggleVideo = () => {
    if (myStream) {
      const videoTrack = myStream.getVideoTracks()[0];
      videoTrack.enabled = !videoTrack.enabled;
      setVideoEnabled(videoTrack.enabled);
    }
  };

  const toggleAudio = () => {
    if (myStream) {
      const audioTrack = myStream.getAudioTracks()[0];
      audioTrack.enabled = !audioTrack.enabled;
      setAudioEnabled(audioTrack.enabled);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#04d9ff]/20 flex items-center justify-center">
            <Users className="text-[#04d9ff]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Study Call</h2>
            <p className="text-sm text-white/40">Group ID: {groupId}</p>
          </div>
        </div>
        <Button variant="danger" onClick={onClose} className="gap-2">
          <PhoneOff size={18} /> Leave Call
        </Button>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto pb-24">
        {/* My Video */}
        <Card className="relative p-0 aspect-video bg-white/5 border-white/10 overflow-hidden group">
          <video
            ref={myVideoRef}
            autoPlay
            muted
            playsInline
            className={cn("w-full h-full object-cover", !videoEnabled && "hidden")}
          />
          {!videoEnabled && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#1a1b3b]">
              <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center text-3xl">
                👤
              </div>
            </div>
          )}
          <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-bold border border-white/10">
            {username} (You)
          </div>
        </Card>

        {/* Remote Videos */}
        {Object.entries(peers).map(([peerId, { stream, username: remoteUser }]) => (
          <RemoteVideo key={peerId} stream={stream} username={remoteUser} />
        ))}
      </div>

      {/* Controls */}
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 flex gap-4 bg-white/5 backdrop-blur-xl p-4 rounded-2xl border border-white/10 shadow-2xl">
        <button
          onClick={toggleAudio}
          className={cn(
            "w-14 h-14 rounded-xl flex items-center justify-center transition-all",
            audioEnabled ? "bg-white/10 text-white hover:bg-white/20" : "bg-red-500 text-white"
          )}
        >
          {audioEnabled ? <Mic size={24} /> : <MicOff size={24} />}
        </button>
        <button
          onClick={toggleVideo}
          className={cn(
            "w-14 h-14 rounded-xl flex items-center justify-center transition-all",
            videoEnabled ? "bg-white/10 text-white hover:bg-white/20" : "bg-red-500 text-white"
          )}
        >
          {videoEnabled ? <Video size={24} /> : <VideoOff size={24} />}
        </button>
        <div className="w-px bg-white/10 mx-2" />
        <button
          onClick={onClose}
          className="w-14 h-14 rounded-xl bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-all"
        >
          <PhoneOff size={24} />
        </button>
      </div>
    </div>
  );
};

const RemoteVideo = ({ stream, username }: { stream: MediaStream; username: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <Card className="relative p-0 aspect-video bg-white/5 border-white/10 overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
      />
      <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-bold border border-white/10">
        {username}
      </div>
    </Card>
  );
};
