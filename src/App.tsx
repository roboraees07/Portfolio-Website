import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { HomePage } from './pages/HomePage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'

// Rio loads after the page, so the chat never slows down the first paint.
const Rio = lazy(() => import('./components/rio/Rio').then((mod) => ({ default: mod.Rio })))

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/project/:id" element={<ProjectDetailPage />} />
      </Routes>
      <Suspense fallback={null}>
        <Rio />
      </Suspense>
    </HashRouter>
  )
}

export default App
