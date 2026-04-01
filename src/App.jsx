import { useState } from 'react';
import { SunCanvas } from './components/SunCanvas.jsx';
import { ControlPanel } from './components/ControlPanel.jsx';
import { INITIAL_PARAMS } from './constants.js';

export default function App() {
  const [params, setParams] = useState(() => ({ ...INITIAL_PARAMS }));

  function handleParamChange(id, value) {
    setParams((current) => ({
      ...current,
      [id]: value,
    }));
  }

  function handleReset() {
    setParams({ ...INITIAL_PARAMS });
  }

  return (
    <main className="app-shell">
      <SunCanvas params={params} />

      <section className="hero-copy">
        <p className="eyebrow">OGL / Fragment Shader / Single Canvas</p>
        <h1>Solar Live Demo</h1>
        <p className="hero-text">
          一个适合作为网页背景或展示组件的实时太阳演示图。核心视觉由
          fragment shader 驱动，React 只负责壳层 UI 与参数控制。
        </p>
      </section>

      <ControlPanel
        params={params}
        onParamChange={handleParamChange}
        onReset={handleReset}
      />
    </main>
  );
}
