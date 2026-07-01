import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Patterns } from './pages/Patterns';
import { Collocations } from './pages/Collocations';
import { Dialogue } from './pages/Dialogue';
import { Listening } from './pages/Listening';

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/patterns" element={<Patterns />} />
          <Route path="/collocations" element={<Collocations />} />
          <Route path="/dialogue" element={<Dialogue />} />
          <Route path="/listening" element={<Listening />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export default App;
