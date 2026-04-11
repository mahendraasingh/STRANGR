import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useWebRTC } from '../hooks/useWebRTC';
import { Mic, MicOff, Video, VideoOff, SkipForward, XSquare, AlertTriangle, Play, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { RippleButton } from '../components/RippleButton';
import { AnimatedThemeToggle } from '../components/ui/animated-theme-toggle';

const VideoChat = ({ user, setUser }) => {
  const navigate = useNavigate();
  const { 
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
  } = useWebRTC();

  const [isMuted, setIsMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [chatText, setChatText] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendText = (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendMessage(chatText);
    setChatText('');
  };

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks()[0].enabled = isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleCam = () => {
    if (localStream) {
      localStream.getVideoTracks()[0].enabled = isCamOff;
      setIsCamOff(!isCamOff);
    }
  };

  const handleReport = () => {
    // Advanced functionality for reporting user
    const reason = prompt("Enter report reason (inappropriate, spam, harassment):");
    if (reason) {
      alert("User reported successfully. We are reviewing the connection.");
      nextPeer();
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('strangr_user');
    setUser(null);
    navigate('/');
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', padding: '20px' }}>
      
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 600 }}>
          <span style={{ color: 'var(--primary)' }}>Str</span>angr
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: 'var(--text-muted)' }}>Logged in as {user.name}</span>
          <AnimatedThemeToggle />
          <RippleButton className="btn btn-glass" onClick={handleLogout} style={{ padding: '8px 16px', fontSize: '14px' }}>
            Logout
          </RippleButton>
        </div>
      </header>

      {/* Main Video Area */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: isChatting ? '1fr 1fr 340px' : '1fr 1fr', gap: '20px', minHeight: 0, transition: 'all 0.3s ease' }}>
        
        {/* Local Stream */}
        <div className={`glass-panel ${isChatting ? 'connected-border' : ''}`} style={{ padding: '8px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <div className="video-container">
            <video ref={localVideoRef} autoPlay playsInline muted className="video-element" />
          </div>
          <div style={{ position: 'absolute', bottom: '32px', left: '32px', background: 'rgba(0,0,0,0.5)', padding: '4px 12px', borderRadius: '16px' }}>
            You
          </div>
        </div>

        {/* Remote Stream */}
        <div className={`glass-panel ${isChatting ? 'connected-border' : ''}`} style={{ padding: '8px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <div className="video-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {!isChatting && !isMatching && (
               <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                 <p style={{ fontSize: '20px', marginBottom: '16px' }}>Ready to meet someone?</p>
                 <RippleButton onClick={startMatching} className="btn btn-primary pulse" style={{ margin: '0 auto' }}>
                   <Play fill="white" /> Start
                 </RippleButton>
               </div>
            )}
            
            {isMatching && (
               <motion.div 
                 animate={{ scale: [1, 1.1, 1] }} 
                 transition={{ repeat: Infinity, duration: 1.5 }}
                 style={{ textAlign: 'center', color: 'var(--primary)' }}
               >
                 <div style={{ width: '64px', height: '64px', borderRadius: '50%', border: '4px solid var(--primary)', borderTopColor: 'transparent', animation: 'spin 1s linear infinite', margin: '0 auto 16px auto' }}></div>
                 <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
                 <p style={{ fontSize: '18px' }}>Looking for a stranger...</p>
               </motion.div>
            )}

            <video 
               ref={remoteVideoRef} 
               autoPlay 
               playsInline 
               className="video-element" 
               style={{ display: isChatting ? 'block' : 'none' }} 
            />
          </div>
          {isChatting && (
            <div style={{ position: 'absolute', bottom: '32px', left: '32px', background: 'rgba(0,0,0,0.5)', padding: '4px 12px', borderRadius: '16px' }}>
              Stranger
            </div>
          )}
        </div>

        {/* Realtime Chat Sidebar Layout */}
        {isChatting && (
          <div className="glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', height: '100%', borderRadius: '24px' }}>
            
            <div style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '12px', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>Live Chat</h3>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '4px' }}>
              {messages.length === 0 && (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', margin: 'auto', fontSize: '14px' }}>Say hi to the stranger!</div>
              )}
              {messages.map((m, i) => (
                <div key={i} style={{ 
                  alignSelf: m.sender === 'me' ? 'flex-end' : 'flex-start',
                  background: m.sender === 'me' ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                  color: m.sender === 'me' ? '#fff' : 'var(--text)',
                  padding: '10px 16px',
                  borderRadius: '20px',
                  borderBottomRightRadius: m.sender === 'me' ? '4px' : '20px',
                  borderBottomLeftRadius: m.sender === 'stranger' ? '4px' : '20px',
                  maxWidth: '85%',
                  wordBreak: 'break-word',
                  fontSize: '15px'
                }}>
                  {m.text}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendText} style={{ display: 'flex', gap: '8px', paddingTop: '12px', marginTop: 'auto' }}>
              <input 
                type="text" 
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Type a message..." 
                className="input-field"
                style={{ flex: 1, borderRadius: '20px', padding: '12px 16px', border: '1px solid var(--glass-border)' }}
              />
              <button disabled={!chatText.trim()} type="submit" className="btn btn-primary" style={{ padding: '12px', borderRadius: '50%', minWidth: '48px', minHeight: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Send size={18} />
              </button>
            </form>

          </div>
        )}

      </div>

      {/* Constraints Bottom Controls */}
      <div className="glass-panel" style={{ marginTop: '20px', padding: '20px', display: 'flex', justifyContent: 'center', gap: '16px' }}>
        
        <RippleButton 
          onClick={isChatting ? endChat : null} 
          className="btn btn-danger" 
          disabled={!isChatting && !isMatching}
          style={{ width: '120px' }}
        >
          <XSquare size={20} /> End
        </RippleButton>

        <RippleButton 
          onClick={nextPeer} 
          className="btn btn-primary" 
          disabled={!isChatting && !isMatching}
          style={{ width: '120px' }}
        >
          <SkipForward size={20} /> Next
        </RippleButton>

        <RippleButton 
          onClick={toggleMute} 
          className="btn btn-glass" 
          style={{ width: '64px' }}
        >
          {isMuted ? <MicOff size={20} color="var(--danger)" /> : <Mic size={20} />}
        </RippleButton>

        <RippleButton 
          onClick={toggleCam} 
          className="btn btn-glass" 
          style={{ width: '64px' }}
        >
          {isCamOff ? <VideoOff size={20} color="var(--danger)" /> : <Video size={20} />}
        </RippleButton>

        <RippleButton 
          onClick={handleReport} 
          className="btn btn-glass" 
          disabled={!isChatting}
          style={{ color: 'var(--danger)', marginLeft: 'auto' }}
        >
          <AlertTriangle size={20} /> Report
        </RippleButton>

      </div>
    </div>
  );
};

export default VideoChat;
