import { CatProvider } from './context/CatContext'
import MicroPixelGingerCat from './components/MicroPixelGingerCat'
import AppRoutes from './routes/AppRoutes'

const App = () => (
  <CatProvider>
    <AppRoutes />
    <MicroPixelGingerCat gridSize={170} pixelSize={1} />
  </CatProvider>
)

export default App
