import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Home from './components/Home';
import SafetyCompliance from './components/systems/SafetyCompliance';
import FaceClustering from './components/systems/FaceClustering';
import FaceRecognition from './components/systems/FaceRecognition';
import FaceDetection from './components/models/FaceDetection';
import AttendanceSystem from './components/models/AttendanceSystem';
import PPEDetection from './components/models/PPEDetection';
import Demo from './components/models/Demo';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        {/* DEFAULT HOME */}
        <Route index element={<Home />} />

        {/* SYSTEMS */}
        <Route path="safety-compliance" element={<SafetyCompliance />} />
        <Route path="face-clustering" element={<FaceClustering />} />
        <Route path="face-recognition" element={<FaceRecognition />} />

        {/* MODELS */}
        <Route path="models/face-detection" element={<FaceDetection />} />
        <Route path="models/attendance-system" element={<AttendanceSystem />} />
        <Route path="models/ppe-detection" element={<PPEDetection />} />

        {/* DEMO */}
        <Route path="demo" element={<Demo />} />
      </Route>
    </Routes>
  );
}

export default App;