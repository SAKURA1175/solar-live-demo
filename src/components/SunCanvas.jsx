import { useEffect, useRef } from 'react';
import { SunScene } from '../ogl/SunScene.js';

export function SunCanvas({ params }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) {
      return undefined;
    }

    const scene = new SunScene({
      container: mountRef.current,
      initialParams: params,
    });

    sceneRef.current = scene;

    return () => {
      scene.destroy();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.updateParams(params);
  }, [params]);

  return (
    <div
      ref={mountRef}
      className="sun-stage"
      onPointerMove={(event) => {
        sceneRef.current?.updatePointer(event.clientX, event.clientY);
      }}
      onPointerEnter={() => {
        sceneRef.current?.setHoverTarget(1);
      }}
      onPointerLeave={() => {
        sceneRef.current?.setHoverTarget(0);
      }}
    />
  );
}
