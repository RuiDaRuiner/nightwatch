import { OfficeAudioEngine } from '../game/audio/audioEngine';
import { AwosDesktop } from './awos/AwosDesktop';

interface SocWorkstationOverlayProps {
  audioEngine: OfficeAudioEngine;
}

export function SocWorkstationOverlay({ audioEngine }: SocWorkstationOverlayProps) {
  return (
    <div data-testid="soc-workstation-ui" className="fixed inset-0 z-20">
      <AwosDesktop audioEngine={audioEngine} />
    </div>
  );
}
