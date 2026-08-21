// El lagarto de Cine Lagarto, dibujado como constelación.
// Usa currentColor para heredar el color del contenedor; la "estrella ojo" va en ámbar latón.
export const CONSTELACION_LAGARTO = `
<svg viewBox="0 0 200 130" fill="none" width="100%" aria-hidden="true">
  <g stroke="currentColor" stroke-width="1" stroke-linecap="round">
    <path d="M28 66 L52 58 L80 54 L112 58 L146 64 L170 74 L184 96"/>
    <path d="M52 58 L44 86 L36 102"/>
    <path d="M146 64 L156 90 L166 106"/>
    <path d="M112 58 L120 38"/>
  </g>
  <g fill="currentColor">
    <circle cx="52" cy="58" r="2.4"/><circle cx="80" cy="54" r="2.4"/><circle cx="112" cy="58" r="2.4"/>
    <circle cx="146" cy="64" r="2.4"/><circle cx="170" cy="74" r="2"/><circle cx="184" cy="96" r="1.8"/>
    <circle cx="44" cy="86" r="2"/><circle cx="36" cy="102" r="1.8"/>
    <circle cx="156" cy="90" r="2"/><circle cx="166" cy="106" r="1.8"/><circle cx="120" cy="38" r="1.6"/>
  </g>
  <circle cx="28" cy="66" r="4" fill="#9C7A2E"/>
  <circle cx="28" cy="66" r="8" fill="none" stroke="#9C7A2E" stroke-width="0.6" opacity="0.5"/>
</svg>`;
