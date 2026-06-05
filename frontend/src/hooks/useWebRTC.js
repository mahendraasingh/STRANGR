import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

export const useWebRTC = () => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMatching, setIsMatching] = useState(false);
  const [isChatting, setIsChatting] = useState(false);
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);

  // Tone Generator
  const playTone = (type) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      if (type === 'connect') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
      } else if (type === 'disconnect') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(349.23, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.3);
        gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
      }
    } catch (e) { console.error('Audio error', e); }
  };

  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const peerConnection = useRef(null);
  const socketRef = useRef(null);
  const peerIdRef = useRef(null);

  // Initialize Media and Socket
  useEffect(() => {
    const init = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setLocalStream(stream);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        const newSocket = io('https://strangr-s26r.onrender.com');
        socketRef.current = newSocket;
        setSocket(newSocket);

        newSocket.on('waiting_for_peer', () => {
          setIsMatching(true);
          setIsChatting(false);
        });

        newSocket.on('peer_found', async ({ peerId, initiator }) => {
          peerIdRef.current = peerId;
          setIsMatching(false);
          setIsChatting(true);
          setMessages([]);
          playTone('connect');
          createPeerConnection(initiator, stream);
        });

        newSocket.on('chat_message', (msg) => {
          setMessages((prev) => [...prev, msg]);
        });

        newSocket.on('signal', async ({ sender, signal }) => {
          if (!peerConnection.current) return;
          
          if (signal.type === 'offer') {
            await peerConnection.current.setRemoteDescription(new RTCSessionDescription(signal));
            const answer = await peerConnection.current.createAnswer();
            await peerConnection.current.setLocalDescription(answer);
            newSocket.emit('signal', { target: sender, signal: peerConnection.current.localDescription });
          } else if (signal.type === 'answer') {
            await peerConnection.current.setRemoteDescription(new RTCSessionDescription(signal));
          } else if (signal.candidate) {
            await peerConnection.current.addIceCandidate(new RTCIceCandidate(signal));
          }
        });

        newSocket.on('peer_disconnected', () => {
          cleanupConnection();
          setIsChatting(false);
          playTone('disconnect');
          // Wait briefly, then re-queue
          setTimeout(() => {
             startMatching();
          }, 1000);
        });

      } catch (err) {
        console.error('Error accessing media devices.', err);
      }
    };
    init();

    return () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
      if (socketRef.current) socketRef.current.disconnect();
      cleanupConnection();
    };
  }, []);

  const createPeerConnection = (initiator, stream) => {
    peerConnection.current = new RTCPeerConnection(ICE_SERVERS);

    // Add local stream tracks
    stream.getTracks().forEach(track => {
      peerConnection.current.addTrack(track, stream);
    });

    // Listen for remote stream
    peerConnection.current.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    // Listen for ICE candidates
    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('signal', {
          target: peerIdRef.current,
          signal: event.candidate
        });
      }
    };

    if (initiator) {
      peerConnection.current.createOffer()
        .then(offer => {
          return peerConnection.current.setLocalDescription(offer);
        })
        .then(() => {
          socketRef.current.emit('signal', {
            target: peerIdRef.current,
            signal: peerConnection.current.localDescription
          });
        });
    }
  };

  const cleanupConnection = () => {
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }
    setRemoteStream(null);
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    peerIdRef.current = null;
  };

  const startMatching = () => {
    cleanupConnection();
    socketRef.current.emit('start_matching');
    setIsMatching(true);
    setMessages([]);
  };

  const nextPeer = () => {
    cleanupConnection();
    socketRef.current.emit('next');
    setIsChatting(false);
    setIsMatching(true);
  };

  const endChat = () => {
    cleanupConnection();
    socketRef.current.emit('end_chat');
    setIsChatting(false);
    setIsMatching(false);
    playTone('disconnect');
  };

  const sendMessage = (text) => {
    socketRef.current.emit('chat_message', { text });
    setMessages((prev) => [...prev, { text, sender: 'me' }]);
  };

  return {
    localVideoRef,
    remoteVideoRef,
    isMatching,
    isChatting,
    startMatching,
    nextPeer,
    endChat,
    localStream,
    messages,
    sendMessage
  };
};
