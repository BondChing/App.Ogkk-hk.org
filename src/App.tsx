import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { SessionProvider, useSession } from './lib/session'
import { GateScreen } from './screens/GateScreen'
import { PlayScreen } from './screens/PlayScreen'
import { ResultsScreen } from './screens/ResultsScreen'
import { SettingsScreen } from './screens/SettingsScreen'

function AppRoutes() {
  const { playNonce } = useSession()
  return (
    <Routes>
      <Route path="/" element={<GateScreen />} />
      <Route path="/drill" element={<SettingsScreen />} />
      <Route path="/drill/play" element={<PlayScreen key={playNonce} />} />
      <Route path="/drill/result" element={<ResultsScreen />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <SessionProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </SessionProvider>
  )
}
