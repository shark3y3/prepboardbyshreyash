import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { constellationEdges, constellationNodes } from '../data/constellation';
import { strengthLevel, isEdgeUnlocked } from '../lib/strength';
import type { ConstellationProgress } from '../lib/constellation';

function Scene({
  progress,
  reduced,
  onSelect,
  colours,
}: {
  progress: ConstellationProgress;
  reduced: boolean;
  onSelect: (topic: string) => void;
  colours: { accent: string; border: string };
}) {
  const group = useRef<THREE.Group>(null);
  const positions = Object.fromEntries(
    constellationNodes.map((node) => [node.topic, new THREE.Vector3((node.desktop.x - 550) / 150, 0, (node.desktop.y - 325) / 150)]),
  );
  const strengths = Object.fromEntries(Object.entries(progress.strengths).map(([topic, value]) => [topic, value.score]));
  useFrame((_, delta) => {
    if (!reduced && group.current) group.current.rotation.y += delta * 0.035;
  });
  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[3, 5, 4]} intensity={1.3} />
      <group ref={group}>
        {constellationEdges.map((edge) => {
          const from = positions[edge.from];
          const to = positions[edge.to];
          if (!from || !to) return null;
          return <Line key={`${edge.from}-${edge.to}`} points={[from, to]} color={isEdgeUnlocked(edge, strengths) ? colours.accent : colours.border} dashed={!isEdgeUnlocked(edge, strengths)} lineWidth={1} />;
        })}
        {constellationNodes.map((node) => {
          const point = positions[node.topic];
          const score = progress.strengths[node.topic]?.score ?? 0;
          const colour = {
            'not-started': '#9b9da3',
            weak: '#b42318',
            building: '#855400',
            strong: '#167347',
          }[strengthLevel(score)];
          return (
            <group key={node.topic} position={point} onClick={() => onSelect(node.topic)}>
              <mesh>
                <sphereGeometry args={[0.18 + Math.sqrt(progress.strengths[node.topic]?.total ?? 0) * 0.008, 16, 12]} />
                <meshStandardMaterial color={colour} />
              </mesh>
              <Html center distanceFactor={7}><span className="scene-node-label">{node.topic} {Math.round(score)}%</span></Html>
            </group>
          );
        })}
      </group>
      <OrbitControls enableDamping={!reduced} minDistance={4} maxDistance={10} />
    </>
  );
}

export default function ConstellationWebGL({
  progress,
  reduced,
  onSelect,
}: {
  progress: ConstellationProgress;
  reduced: boolean;
  onSelect: (topic: string) => void;
}) {
  const [lost, setLost] = useState(false);
  const [visible, setVisible] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const colours = {
    accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    border: getComputedStyle(document.documentElement).getPropertyValue('--border').trim(),
  };
  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const update = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  useEffect(() => {
    const canvas = ref.current?.querySelector('canvas');
    if (!canvas) return;
    const onLost = (event: Event) => { event.preventDefault(); setLost(true); };
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, []);
  if (lost) return <p className="webgl-fallback-message">3D is unavailable. Switch back to 2D to continue.</p>;
  return (
    <div ref={ref} className="webgl-scene constellation-webgl">
      <Canvas frameloop={!visible ? 'never' : reduced ? 'demand' : 'always'} dpr={[1, 2]} camera={{ position: [0, 5, 7], fov: 40 }} aria-hidden="true">
        <Scene progress={progress} reduced={reduced} onSelect={onSelect} colours={colours} />
      </Canvas>
    </div>
  );
}
