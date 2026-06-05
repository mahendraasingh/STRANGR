import { useNavigate } from 'react-router-dom';
import { Waves } from '../components/ui/wave-background';
import { StarButton } from '../components/ui/star-button';
import { Video } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div style={{ height: '100vh', width: '100vw', background: '#000000', position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      
      {/* Background Effect */}
      <Waves className="absolute inset-0 z-0 h-full w-full" strokeColor="rgba(255, 255, 255, 0.5)" backgroundColor="#000000" pointerSize={0} />

      {/* Foreground Content */}
      <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '32px' }}>
        
        {/* Shimmering Text */}
        <h1 
          className="shimmering-text"
          style={{ fontSize: 'clamp(5rem, 15vw, 10rem)', fontWeight: 800, lineHeight: 1, letterSpacing: '4px', textAlign: 'center', margin: 0 }}
        >
          STRANGR
        </h1>

        {/* Action Button */}
        <div onClick={() => navigate('/chat')}>
          <StarButton lightColor="#FAFAFA" duration={2} borderWidth={2} className="cursor-pointer font-bold text-2xl px-12 py-6 shadow-2xl">
            Start Match
          </StarButton>
        </div>

      </div>
    </div>
  );
};

export default LandingPage;
