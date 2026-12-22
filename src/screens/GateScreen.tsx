import { useNavigate } from 'react-router-dom'
import { GateArt } from '../components/GateArt'
import { PortraitShell } from '../components/PortraitShell'
import { unlockAudio } from '../lib/audio'
import { DOJO_URL, GATE_ART } from '../lib/types'

function zoneStyle(zone: { x: number; y: number; w: number; h: number }) {
  return {
    left: `${(zone.x / GATE_ART.width) * 100}%`,
    top: `${(zone.y / GATE_ART.height) * 100}%`,
    width: `${(zone.w / GATE_ART.width) * 100}%`,
    height: `${(zone.h / GATE_ART.height) * 100}%`,
  }
}

export function GateScreen() {
  const navigate = useNavigate()

  function openDojo() {
    void unlockAudio()
    // Full-page redirect: zero coupling with the existing 道場錄 SPA.
    window.location.assign(DOJO_URL)
  }

  function openDrill() {
    void unlockAudio()
    navigate('/drill')
  }

  return (
    <PortraitShell>
      <GateArt />

      <a
        href={DOJO_URL}
        aria-label="道場錄"
        className="absolute z-10 rounded-sm bg-transparent transition hover:bg-gold/10 active:bg-gold/20"
        style={zoneStyle(GATE_ART.left)}
        onClick={(event) => {
          event.preventDefault()
          openDojo()
        }}
      >
        <span className="sr-only">道場錄</span>
      </a>

      <button
        type="button"
        aria-label="30秒小修煉"
        className="absolute z-10 cursor-pointer rounded-sm bg-transparent transition hover:bg-navy/10 active:bg-navy/20"
        style={zoneStyle(GATE_ART.right)}
        onClick={openDrill}
      >
        <span className="sr-only">30秒小修煉</span>
      </button>
    </PortraitShell>
  )
}
