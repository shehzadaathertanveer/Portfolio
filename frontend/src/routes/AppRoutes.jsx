import { Route, Routes } from 'react-router-dom'
import { ADMIN_PATH } from '../utils/constants'
import Experience from '../pages/Experience'
import NotFound from '../pages/NotFound'
import AdminPage from '../pages/admin/AdminPage'

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Experience />} />
    <Route path={ADMIN_PATH} element={<AdminPage />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
)

export default AppRoutes
