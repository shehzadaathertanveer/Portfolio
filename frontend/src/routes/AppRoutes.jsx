import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Loader from '../components/common/Loader'
import { ADMIN_PATH } from '../utils/constants'
import Experience from '../pages/Experience'
import NotFound from '../pages/NotFound'

const AdminPage = lazy(() => import('../pages/admin/AdminPage'))

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Experience />} />
    <Route
      path={ADMIN_PATH}
      element={
        <Suspense
          fallback={
            <div className="flex min-h-dvh items-center justify-center bg-ink">
              <Loader label="Opening studio…" />
            </div>
          }
        >
          <AdminPage />
        </Suspense>
      }
    />
    <Route path="*" element={<NotFound />} />
  </Routes>
)

export default AppRoutes
