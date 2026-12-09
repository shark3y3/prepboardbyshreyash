import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { strengthLevel } from '../lib/strength';
import { topicBlockHeight } from '../lib/three';

type Topic = { topic: string; score: number; solved: number; total: number };

function Block({ item, index, reduced, colours }: { item: Topic; index: number; reduced: boolean; colours: Record<string, string> }) {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);
  const height = topicBlockHeight(item.solved, item.total);
  const color = colours[strengthLevel(item.score)] ?? colours.border;
  return (
    <group
      position={[(index % 6) * 0.9 - 2.25, height / 2 - 1.5, Math.floor(index / 6) * 0.9 - 0.45]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      onClick={() => navigate(`/dsa?topic=${encodeURIComponent(item.topic)}`)}
    >
      <mesh>
        <boxGeometry args={[0.7, height, 0.7]} />
        <meshStandardMaterial color={color} transparent opacity={item.solved ? 0.92 : 0.45} />
      </mesh>
      {hovered && (
        <Html center distanceFactor={8}>
          <div className="scene-tooltip"><strong>{item.topic}</strong><span>{item.solved}/{item.total} solved · {Math.round(item.score)}%</span></div>
        </Html>
      )}
      {!reduced && <mesh position={[0, -height / 2 - 0.02, 0]}><boxGeometry args={[0.73, 0.03, 0.73]} /><meshStandardMaterial color="var(--border)" /></mesh>}
    </group>
  );
}

function Scene({ topics, reduced, colours }: { topics: Topic[]; reduced: boolean; colours: Record<string, string> }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!reduced && group.current) group.current.rotation.y += delta * 0.08;
  });
  return (
    <>
      <ambientLight intensity={1.4} />
      <directionalLight position={[3, 5, 4]} intensity={1.8} />
      <group ref={group}>{topics.map((item, index) => <Block key={item.topic} item={item} index={index} reduced={reduced} colours={colours} />)}</group>
      <OrbitControls enablePan={false} minDistance={5} maxDistance={9} enableDamping={!reduced} />
    </>
  );
}

export default function StackWebGL({ topics, reduced }: { topics: Topic[]; reduced: boolean }) {
  const [lost, setLost] = useState(false);
  const [visible, setVisible] = useState(true);
  const canvasRef = useRef<HTMLDivElement>(null);
  const colours = useMemo(() => ({
    'not-started': getComputedStyle(document.documentElement).getPropertyValue('--border').trim(),
    weak: getComputedStyle(document.documentElement).getPropertyValue('--hard').trim(),
    building: getComputedStyle(document.documentElement).getPropertyValue('--medium').trim(),
    strong: getComputedStyle(document.documentElement).getPropertyValue('--easy').trim(),
    border: getComputedStyle(document.documentElement).getPropertyValue('--border').trim(),
  }), []);
  useEffect(() => {
    const element = canvasRef.current;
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
    const canvas = canvasRef.current?.querySelector('canvas');
    if (!canvas) return;
    const onLost = (event: Event) => { event.preventDefault(); setLost(true); };
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, []);
  if (lost) return <div className="webgl-fallback-message">3D is unavailable. Use the table below.</div>;
  return (
    <div ref={canvasRef} className="webgl-scene">
      <Canvas frameloop={!visible ? 'never' : reduced ? 'demand' : 'always'} dpr={[1, 2]} camera={{ position: [0, 1, 7], fov: 38 }} aria-hidden="true">
        <Scene topics={topics} reduced={reduced} colours={colours} />
      </Canvas>
    </div>
  );
}
