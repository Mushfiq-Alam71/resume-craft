import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from '@/components/layout/Shell'
import { ToastViewport } from '@/components/ui/overlays'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useApplyThemeMode } from '@/hooks/use-theme'
import { HomePage } from '@/pages/HomePage'
import { EditorPage } from '@/pages/EditorPage'
import { TemplatesPage } from '@/pages/TemplatesPage'
import { ImportPage } from '@/pages/ImportPage'
import { DesignPage } from '@/pages/DesignPage'
import { SettingsPage } from '@/pages/SettingsPage'

const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
}

/** The app's own chrome: sidebar on desktop, tab bar on mobile. */
function AppLayout() {
  return (
    <Shell>
      <Outlet />
    </Shell>
  )
}

export function App() {
  useApplyThemeMode()
  const location = useLocation()

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            variants={pageTransition}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="h-full"
          >
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route element={<AppLayout />}>
                <Route path="/editor" element={<EditorPage />} />
                <Route path="/templates" element={<TemplatesPage />} />
                <Route path="/import" element={<ImportPage />} />
                <Route path="/design" element={<DesignPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </MotionConfig>
      <ToastViewport />
    </ErrorBoundary>
  )
}
