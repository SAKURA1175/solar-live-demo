import { PARAM_CONFIG } from '../constants.js';

export function ControlPanel({ params, onParamChange, onReset }) {
  function handleInput(id, nextValue) {
    onParamChange(id, Number(nextValue));
  }

  return (
    <aside className="control-panel">
      <div className="panel-header">
        <div>
          <p className="panel-kicker">Live Uniforms</p>
          <h2>Sun Controls</h2>
        </div>
        <button className="reset-button" type="button" onClick={onReset}>
          Reset
        </button>
      </div>

      <div className="control-list">
        {PARAM_CONFIG.map((item) => (
          <label className="control-item" key={item.id}>
            <div className="control-meta">
              <span>{item.label}</span>
              <strong>{params[item.id].toFixed(2)}</strong>
            </div>

            <input
              className="control-range"
              type="range"
              min={item.min}
              max={item.max}
              step={item.step}
              value={params[item.id]}
              onChange={(event) => handleInput(item.id, event.target.value)}
            />

            <small>{item.hint}</small>
          </label>
        ))}
      </div>
    </aside>
  );
}
