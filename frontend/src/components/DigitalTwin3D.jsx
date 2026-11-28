import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Grid, Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

function getThermalColor(temp) {
  if (temp >= 95) return "#ef4444";
  if (temp >= 78) return "#f59e0b";
  if (temp >= 62) return "#06b6d4";
  return "#38bdf8";
}

function MachineAssembly({
  machineType = "Industrial Motor",
  telemetry = {},
  status = "healthy",
  selectedComponent,
  onSelectComponent,
}) {
  const rootRef = useRef();
  const rotorRef = useRef();
  const manifoldRef = useRef();
  const beaconRef = useRef();

  const temp = Number(telemetry.temperature ?? 62);
  const vib = Number(telemetry.vibration ?? 2.1);
  const press = Number(telemetry.pressure ?? 4.5);
  const rpm = Number(telemetry.rpm ?? 1750);

  const thermalColor = useMemo(() => new THREE.Color(getThermalColor(temp)), [temp]);
  const statusColor = status === "critical" ? "#ef4444" : status === "warning" ? "#f59e0b" : "#10b981";

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    // Rotate shaft/rotor proportional to RPM
    if (rotorRef.current) {
      const speed = Math.min(18, Math.max(0.4, rpm / 450));
      rotorRef.current.rotation.x += delta * speed;
    }

    // Vibration micro-oscillation proportional to mm/s
    if (rootRef.current) {
      const amp = Math.min(0.06, Math.max(0.0, (vib - 1.2) * 0.006));
      rootRef.current.position.y = 0.05 + Math.sin(t * 42) * amp;
      rootRef.current.position.z = Math.cos(t * 37) * amp * 0.7;
    }

    // Pressure manifold pulse
    if (manifoldRef.current) {
      const pulse = 1 + Math.sin(t * 4.5) * Math.min(0.08, press * 0.005);
      manifoldRef.current.scale.set(1, pulse, pulse);
    }

    // Warning beacon pulse
    if (beaconRef.current) {
      const s = status === "healthy" ? 1 : 1 + Math.sin(t * 6) * 0.18;
      beaconRef.current.scale.setScalar(s);
    }
  });

  const isSelected = (id) => selectedComponent === id;

  return (
    <group ref={rootRef} position={[0, 0.05, 0]}>
      {/* Heavy Industrial Baseplate */}
      <mesh position={[0, -0.78, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.4, 0.24, 1.9]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.35} />
      </mesh>

      {/* Base Mounting Bolts */}
      {[-1.4, 1.4].map((x) =>
        [-0.75, 0.75].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, -0.62, z]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.1, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.2} />
          </mesh>
        ))
      )}

      {/* Main Stator / Housing (clickable) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent?.("housing");
        }}
      >
        <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry
            args={
              machineType === "Centrifugal Pump"
                ? [0.68, 0.68, 1.4, 28]
                : machineType === "CNC Machine"
                ? [0.62, 0.62, 1.8, 8]
                : [0.64, 0.64, 1.7, 28]
            }
          />
          <meshStandardMaterial
            color={isSelected("housing") ? "#1e3a5f" : "#1e293b"}
            metalness={0.75}
            roughness={0.3}
            emissive={thermalColor}
            emissiveIntensity={temp >= 78 ? 0.38 : 0.12}
          />
        </mesh>

        {/* Cooling Fins */}
        {[-0.85, -0.55, -0.25, 0.05, 0.35].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.72, 0.72, 0.06, 28]} />
            <meshStandardMaterial
              color="#334155"
              metalness={0.85}
              roughness={0.25}
              emissive={thermalColor}
              emissiveIntensity={temp >= 85 ? 0.35 : 0.08}
            />
          </mesh>
        ))}
      </group>

      {/* Rotating Rotor / Shaft / Impeller Assembly (clickable) */}
      <group
        ref={rotorRef}
        position={[0.85, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent?.("rotor");
        }}
      >
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 1.45, 20]} />
          <meshStandardMaterial
            color={isSelected("rotor") ? "#22d3ee" : "#94a3b8"}
            metalness={0.92}
            roughness={0.18}
          />
        </mesh>
        {/* Rotating Coupler / Impeller Blades */}
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, i) => (
          <mesh key={i} position={[0.45, Math.sin(angle) * 0.28, Math.cos(angle) * 0.28]} rotation={[angle, 0, 0]}>
            <boxGeometry args={[0.16, 0.34, 0.06]} />
            <meshStandardMaterial color="#06b6d4" metalness={0.8} roughness={0.2} emissive="#06b6d4" emissiveIntensity={0.25} />
          </mesh>
        ))}
      </group>

      {/* Bearing Housing Pedestal (clickable) */}
      <group
        position={[0.92, -0.34, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent?.("bearings");
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.42, 0.68, 0.62]} />
          <meshStandardMaterial
            color={isSelected("bearings") ? "#38bdf8" : "#273549"}
            metalness={0.8}
            roughness={0.3}
            emissive={vib >= 5.5 ? "#f59e0b" : "#0ea5e9"}
            emissiveIntensity={vib >= 5.5 ? 0.45 : 0.1}
          />
        </mesh>
      </group>

      {/* Pressure Manifold / Discharge Pipe (clickable) */}
      <group
        ref={manifoldRef}
        position={[-0.35, 0.78, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent?.("manifold");
        }}
      >
        <mesh castShadow>
          <cylinderGeometry args={[0.2, 0.24, 0.55, 20]} />
          <meshStandardMaterial
            color={isSelected("manifold") ? "#a855f7" : "#334155"}
            metalness={0.85}
            roughness={0.25}
            emissive={press >= 9.0 ? "#ef4444" : "#8b5cf6"}
            emissiveIntensity={press >= 9.0 ? 0.45 : 0.18}
          />
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <torusGeometry args={[0.24, 0.045, 12, 24]} />
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Status Beacon */}
      <group ref={beaconRef} position={[-1.25, 0.85, 0]}>
        <mesh>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={1.4} />
        </mesh>
        <Html distanceFactor={8} position={[0, 0.28, 0]} center>
          <div className="px-2 py-0.5 rounded bg-slate-950/90 border border-slate-700/80 text-[10px] font-mono whitespace-nowrap text-slate-200 pointer-events-none">
            {temp.toFixed(1)}°C · {Math.round(rpm)} RPM
          </div>
        </Html>
      </group>
    </group>
  );
}

export default function DigitalTwin3D({
  machineType,
  telemetry,
  status,
  selectedComponent,
  onSelectComponent,
  heightClass = "h-[460px]",
}) {
  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden bg-[#060A13] border border-cyan-500/20`}>
      <Canvas shadows camera={{ position: [3.4, 2.1, 3.8], fov: 42 }}>
        <color attach="background" args={["#060a13"]} />
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 5]} intensity={1.3} castShadow />
        <pointLight position={[-4, 3, -3]} intensity={0.6} color="#06b6d4" />
        <pointLight position={[3, 2, 3]} intensity={0.4} color="#8b5cf6" />

        <MachineAssembly
          machineType={machineType}
          telemetry={telemetry}
          status={status}
          selectedComponent={selectedComponent}
          onSelectComponent={onSelectComponent}
        />

        <Grid
          position={[0, -0.92, 0]}
          args={[14, 14]}
          cellSize={0.5}
          cellThickness={0.6}
          cellColor="#1e293b"
          sectionSize={2}
          sectionThickness={1}
          sectionColor="#0e7490"
          fadeDistance={12}
        />
        <ContactShadows position={[0, -0.91, 0]} opacity={0.45} scale={8} blur={2} />
        <OrbitControls enablePan={false} minDistance={2.5} maxDistance={8} />
      </Canvas>

      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-2 pointer-events-none">
        <span className="px-2.5 py-1 rounded-md bg-slate-950/85 border border-slate-800 text-[11px] font-mono text-slate-300">
          Drag to orbit · Scroll to zoom · Click components to inspect
        </span>
      </div>
    </div>
  );
}

