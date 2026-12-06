import type { SVGProps } from 'react';

// Hand-drawn style line art in the site's black, white and grey. Strokes use
// currentColor and fills use theme colours, so they follow light/dark mode.
// A small turbulence filter makes the lines wobble like pen on paper.

type ArtProps = SVGProps<SVGSVGElement>;

const line = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function Sketchy({ id, scale = 2.4 }: { id: string; scale?: number }) {
  return (
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.035"
        numOctaves={2}
        seed={7}
        result="noise"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="noise"
        scale={scale}
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
  );
}

// A cloud whose bottom-left corner sits at (x, y).
function Cloud({
  x,
  y,
  s = 1,
  muted = false,
}: {
  x: number;
  y: number;
  s?: number;
  muted?: boolean;
}) {
  return (
    <path
      {...line}
      transform={`translate(${x} ${y}) scale(${s})`}
      className={muted ? 'fill-muted' : 'fill-background'}
      strokeWidth={2.4 / s}
      d="M0 0h84c10 0 14-14 4-20c2-14-14-22-24-14c-6-16-30-16-34 2c-12-4-22 6-18 16c-10 2-12 16-12 16z"
    />
  );
}

function PaperPlane({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  // Nose at (x, y), pointing up and to the right.
  return (
    <g
      {...line}
      transform={`translate(${x} ${y}) scale(${s})`}
      strokeWidth={2.4 / s}
    >
      <path className="fill-background" d="M0 0L-66 20l28 6z" />
      <path className="fill-muted" d="M0 0l-38 26-4 20z" />
      <path d="M-38 26l6 12-10 8" />
    </g>
  );
}

export function HeroIllustration(props: ArtProps) {
  return (
    <svg
      viewBox="0 0 600 460"
      role="img"
      aria-label="Pen sketch of a hot-air balloon, a paper plane, mountains, a palm island, a sailboat and a suitcase on the beach"
      {...props}
    >
      <defs>
        <Sketchy id="jn-sketch-hero" />
      </defs>
      <g filter="url(#jn-sketch-hero)">
        {/* sun */}
        <circle cx="372" cy="196" r="128" className="fill-muted" />
        <path
          {...line}
          className="text-muted-foreground"
          strokeWidth={1.6}
          d="M256 152a128 128 0 0 1 214-64M492 230a128 128 0 0 1-20 52"
        />

        {/* sky */}
        <Cloud x={232} y={138} s={0.9} />
        <Cloud x={494} y={150} s={0.7} />
        <Cloud x={30} y={226} s={0.55} muted />
        <path
          {...line}
          strokeWidth={1.8}
          d="M410 120q6-6 12 0q6-6 12 0M438 100q4-4 8 0q4-4 8 0"
        />

        {/* balloon */}
        <g {...line} strokeWidth={2.4}>
          <path
            className="fill-background"
            d="M118 56c-32 0-46 28-40 52c6 24 28 38 34 48h12c6-10 28-24 34-48c6-24-8-52-40-52z"
          />
          <path
            className="fill-muted"
            d="M118 56c-12 20-14 70-6 100h12c8-30 6-80-6-100z"
          />
          <path d="M80 100q38 14 76 0" strokeWidth={1.6} />
          <path d="M112 156l-2 16M124 156l2 16" strokeWidth={1.6} />
          <path className="fill-muted" d="M104 172h28l-3 14h-22z" />
        </g>

        {/* flight path and plane */}
        <path
          {...line}
          className="text-muted-foreground"
          strokeWidth={2}
          strokeDasharray="6 9"
          d="M168 44c50-26 106-16 120 14c12 26-22 40-32 20c-10-20 32-40 84-36c48 4 88 14 134 30"
        />
        <PaperPlane x={552} y={52} />

        {/* mountains: back range, then front */}
        <path
          {...line}
          className="fill-background text-muted-foreground"
          strokeWidth={2}
          d="M300 312L388 196l42 40 48-66 58 74 24-16 30 84z"
        />
        <path
          {...line}
          className="fill-background"
          strokeWidth={2.6}
          d="M150 312l96-106 40 40 60-68 68 84 32-26 94 76z"
        />
        <path
          {...line}
          strokeWidth={1.8}
          d="M232 222l14-16 14 18-6-3-5 6-6-7-6 4M330 196l16-18 16 20-6-3-5 7-6-8-7 5"
        />
        <path
          {...line}
          className="text-muted-foreground"
          strokeWidth={1.3}
          d="M256 220l-9 13M264 228l-11 16M272 236l-12 18M358 194l-10 14M368 206l-12 18M378 218l-14 21M388 230l-14 22M398 242l-12 20M454 246l-8 12M466 256l-10 14"
        />

        {/* water */}
        <path {...line} strokeWidth={2.6} d="M24 314q326-8 572 0" />
        <path
          {...line}
          className="text-muted-foreground"
          strokeWidth={1.6}
          d="M206 334q10-6 20 0t20 0M318 348q10-6 20 0t20 0M412 330q8-5 16 0t16 0M540 346q8-5 16 0t16 0M262 362q8-5 16 0M152 346q8-5 16 0t16 0"
        />

        {/* palm island */}
        <g {...line} strokeWidth={2.4}>
          <path className="fill-muted" d="M100 316q46-30 96 0" />
          <path d="M148 302c2-30 8-52 22-78" strokeWidth={3} />
          <path
            d="M150 286l6 2M152 270l6 1M156 254l6 1M161 240l6 1"
            strokeWidth={1.4}
          />
          <path
            className="fill-background"
            d="M170 222c-20-18-48-16-62 6c20-12 44-12 62-6zM170 222c20-22 50-18 62 2c-20-10-42-10-62-2zM170 222c-10-26-30-38-50-36c20 8 36 20 50 36zM170 222c8-28 28-42 50-40c-20 10-36 24-50 40zM170 222c16 4 30 18 34 36c-12-14-22-24-34-36z"
          />
          <circle cx="165" cy="229" r="4" className="fill-foreground" />
          <circle cx="174" cy="231" r="4" className="fill-foreground" />
        </g>

        {/* sailboat */}
        <g {...line} strokeWidth={2.4}>
          <path d="M476 330v-52M476 278l10 4-10 4" />
          <path className="fill-muted" d="M479 284v42h28z" />
          <path className="fill-background" d="M473 292v34h-21z" />
          <path className="fill-background" d="M444 330h64l-12 14h-40z" />
        </g>

        {/* beach */}
        <path {...line} strokeWidth={2.2} d="M18 390q290-20 576 2" />
        <g className="fill-muted-foreground">
          <circle cx="210" cy="410" r="1.6" />
          <circle cx="246" cy="424" r="1.6" />
          <circle cx="292" cy="408" r="1.6" />
          <circle cx="318" cy="430" r="1.6" />
          <circle cx="544" cy="416" r="1.6" />
          <circle cx="170" cy="432" r="1.6" />
        </g>

        {/* suitcase */}
        <g {...line} strokeWidth={2.6}>
          <path d="M78 330v-24h32v24" />
          <rect
            x="56"
            y="330"
            width="76"
            height="92"
            rx="10"
            className="fill-background"
          />
          <path d="M76 342v68M112 342v68" strokeWidth={1.6} />
          <circle
            cx="94"
            cy="362"
            r="10"
            className="fill-muted"
            strokeWidth={1.6}
          />
          <path
            className="fill-muted"
            strokeWidth={1.6}
            d="M84 386l20-4 3 14-20 4z"
          />
          <circle cx="68" cy="428" r="5" className="fill-foreground" />
          <circle cx="120" cy="428" r="5" className="fill-foreground" />
        </g>

        {/* folded map with a route and pin */}
        <g {...line} strokeWidth={2.2}>
          <path
            className="fill-background"
            d="M372 410l40-8 40 8 40-8v44l-40 8-40-8-40 8z"
          />
          <path d="M412 402v44M452 410v44" strokeWidth={1.4} />
          <path
            className="text-muted-foreground"
            strokeDasharray="4 6"
            strokeWidth={1.8}
            d="M384 440c18-22 48 8 74-14c12-10 20-4 24-8"
          />
          <path
            className="fill-foreground"
            d="M482 392c-7 0-11 5-11 11c0 8 11 18 11 18s11-10 11-18c0-6-4-11-11-11z"
          />
          <circle
            cx="482"
            cy="403"
            r="3.5"
            className="fill-background"
            stroke="none"
          />
        </g>
      </g>
    </svg>
  );
}

export function EmptyPlane(props: ArtProps) {
  return (
    <svg viewBox="0 0 200 140" aria-hidden {...props}>
      <defs>
        <Sketchy id="jn-sketch-empty" scale={1.8} />
      </defs>
      <g filter="url(#jn-sketch-empty)">
        <Cloud x={30} y={46} s={0.45} muted />
        <Cloud x={120} y={128} s={0.55} muted />
        <path
          {...line}
          className="text-muted-foreground"
          strokeWidth={2}
          strokeDasharray="5 8"
          d="M14 116c32 0 48-20 42-36c-6-14-26-8-18 8c10 20 56 14 94-24"
        />
        <PaperPlane x={182} y={30} s={0.85} />
      </g>
    </svg>
  );
}

export function StormPlane(props: ArtProps) {
  return (
    <svg viewBox="0 0 200 140" aria-hidden {...props}>
      <defs>
        <Sketchy id="jn-sketch-storm" scale={1.8} />
      </defs>
      <g filter="url(#jn-sketch-storm)">
        <Cloud x={70} y={64} s={0.95} muted />
        <path
          {...line}
          className="fill-foreground"
          strokeWidth={2}
          d="M120 66l-12 20h10l-8 18 20-26h-10l8-12z"
        />
        <path
          {...line}
          className="text-muted-foreground"
          strokeWidth={1.8}
          d="M86 74l-4 10M98 78l-4 10M146 72l-4 10M156 76l-4 10"
        />
        <path
          {...line}
          className="text-muted-foreground"
          strokeWidth={2}
          strokeDasharray="5 7"
          d="M6 64c14 4 8 18 18 24s4 18 6 26"
        />
        <PaperPlane x={64} y={104} s={0.55} />
      </g>
    </svg>
  );
}

export function LostMap(props: ArtProps) {
  return (
    <svg viewBox="0 0 200 140" aria-hidden {...props}>
      <defs>
        <Sketchy id="jn-sketch-map" scale={1.8} />
      </defs>
      <g filter="url(#jn-sketch-map)" {...line} strokeWidth={2.2}>
        <path
          className="fill-background"
          d="M30 44l46-12 46 12 46-12v84l-46 12-46-12-46 12z"
        />
        <path d="M76 32v84M122 44v84" strokeWidth={1.4} />
        <path
          className="text-muted-foreground"
          strokeDasharray="4 6"
          strokeWidth={1.8}
          d="M44 108c14-30 40 6 52-22c8-18 28-16 30-2"
        />
        <path
          className="fill-muted"
          d="M136 40c-11 0-18 8-18 18c0 13 18 30 18 30s18-17 18-30c0-10-7-18-18-18z"
        />
        <path
          strokeWidth={2}
          d="M131 54c0-4 3-6 6-6s6 2 6 5c0 4-6 4-6 9M137 67v1"
        />
        <circle cx="150" cy="104" r="14" className="fill-background" />
        <path d="M160 114l14 14" strokeWidth={3} />
      </g>
    </svg>
  );
}

export function LoadingPlane(props: ArtProps) {
  return (
    <svg viewBox="0 0 200 140" aria-hidden {...props}>
      <defs>
        <Sketchy id="jn-sketch-loading" scale={1.6} />
      </defs>
      <g filter="url(#jn-sketch-loading)">
        <Cloud x={24} y={120} s={0.45} muted />
        <Cloud x={140} y={56} s={0.4} muted />
        <path
          {...line}
          className="jn-dash text-muted-foreground"
          strokeWidth={2}
          strokeDasharray="5 8"
          d="M10 112c40-6 64-30 92-56"
        />
        <g className="jn-bob">
          <PaperPlane x={150} y={34} s={0.8} />
        </g>
      </g>
    </svg>
  );
}

// Sign-in page: a passport, a boarding pass and an entry stamp, with a paper
// plane taking off above them.
export function TravelDocsIllustration(props: ArtProps) {
  return (
    <svg
      viewBox="0 0 420 360"
      role="img"
      aria-label="Pen sketch of a passport, a boarding pass and a passport stamp, with a paper plane flying overhead"
      {...props}
    >
      <defs>
        <Sketchy id="jn-sketch-docs" />
      </defs>
      <circle cx="210" cy="190" r="150" className="fill-muted" />
      <g filter="url(#jn-sketch-docs)">
        <Cloud x={40} y={92} s={0.55} />
        <Cloud x={300} y={150} s={0.42} />
        <path
          {...line}
          className="text-muted-foreground"
          strokeWidth={2}
          strokeDasharray="6 9"
          d="M18 150C70 100 140 122 190 80S282 40 314 70"
        />
        <PaperPlane x={378} y={52} s={0.75} />

        {/* Passport */}
        <g transform="translate(110 110) rotate(-8)">
          <rect
            {...line}
            className="fill-primary"
            strokeWidth={2.4}
            width="130"
            height="175"
            rx="10"
          />
          <g {...line} className="text-primary-foreground" strokeWidth={2}>
            <circle cx="65" cy="72" r="26" />
            <ellipse cx="65" cy="72" rx="11" ry="26" />
            <path d="M39 72h52M44 58c14 5 28 5 42 0M44 86c14-5 28-5 42 0" />
            <path strokeWidth={3} d="M38 126h54" />
            <path d="M48 142h34" />
          </g>
        </g>

        {/* Boarding pass */}
        <g transform="translate(190 190) rotate(6)">
          <rect
            {...line}
            className="fill-background"
            strokeWidth={2.4}
            width="190"
            height="92"
            rx="10"
          />
          <g {...line} strokeWidth={2}>
            <path d="M18 30l8-4 12 5 10-9 4 2-6 11 9 4 3-3 3 1-3 6 1 6-3 1-3-3-9 2-1 12-4 1-4-11-9-3z" />
            <path strokeWidth={3} d="M70 28h52" />
            <path d="M18 58h40M70 58h40M18 74h26M70 74h22" />
            <path
              className="text-muted-foreground"
              strokeDasharray="4 6"
              d="M135 10v72"
            />
            <path
              strokeWidth={2.4}
              d="M148 22v48M154 22v48M162 22v48M167 22v48M174 22v48"
            />
          </g>
        </g>

        {/* Entry stamp */}
        <g
          {...line}
          className="text-muted-foreground"
          strokeWidth={2}
          transform="translate(78 292) rotate(-14)"
        >
          <circle r="34" />
          <circle r="27" strokeDasharray="3 5" />
          <path d="M-14 4l9-3 6 2 7-7 3 1-4 8 7 3 2-2 2 1-2 4 1 4-2 1-2-2-7 1-1 8-3 1-3-8-7-2z" />
          <path d="M-12-14h24" />
        </g>

        {/* Sparkles */}
        <g {...line} strokeWidth={2}>
          <path d="M60 230v14M53 237h14" />
          <path d="M350 300v12M344 306h12" />
        </g>
      </g>
    </svg>
  );
}

// Create-trip page: a folded map with a dotted route to a pin, a calendar,
// a compass and a pencil.
export function TripPlannerIllustration(props: ArtProps) {
  return (
    <svg
      viewBox="0 0 420 340"
      role="img"
      aria-label="Pen sketch of a folded map with a dotted route to a pin, a calendar, a compass and a pencil"
      {...props}
    >
      <defs>
        <Sketchy id="jn-sketch-planner" />
      </defs>
      <circle cx="210" cy="180" r="145" className="fill-muted" />
      <g filter="url(#jn-sketch-planner)">
        <Cloud x={46} y={80} s={0.5} />
        <Cloud x={226} y={72} s={0.42} />

        {/* Folded map */}
        <g {...line} strokeWidth={2.4}>
          <path className="fill-background" d="M70 122L160 102V282L70 302Z" />
          <path className="fill-muted" d="M160 102L250 122V302L160 282Z" />
          <path className="fill-background" d="M250 122L340 102V282L250 302Z" />
        </g>
        <g {...line} strokeWidth={2}>
          <path d="M86 186l18-30 12 16 14-26 20 40" />
          <path d="M124 154l6-12 6 12" />
          <path
            className="text-muted-foreground"
            d="M178 152q8-6 16 0t16 0M188 168q8-6 16 0t16 0"
          />
          <path
            className="text-muted-foreground"
            d="M268 134q14 10 10 24t14 22q10 6 26 2"
          />
        </g>
        <path
          {...line}
          strokeWidth={2.4}
          strokeDasharray="6 8"
          d="M100 262C130 236 150 270 182 240S220 200 236 214S270 200 298 176"
        />
        <circle cx="100" cy="262" r="6" className="fill-primary" />
        <g {...line} strokeWidth={2.4}>
          <path
            className="fill-primary"
            d="M300 172c-10-14-16-20-16-30a16 16 0 1 1 32 0c0 10-6 16-16 30z"
          />
          <circle
            cx="300"
            cy="142"
            r="5"
            className="fill-background text-primary-foreground"
          />
        </g>

        {/* Calendar */}
        <g transform="translate(276 206) rotate(4)">
          <rect
            {...line}
            className="fill-background"
            strokeWidth={2.4}
            width="108"
            height="96"
            rx="8"
          />
          <path
            {...line}
            className="fill-primary"
            strokeWidth={2.4}
            d="M0 26V8a8 8 0 0 1 8-8h92a8 8 0 0 1 8 8v18z"
          />
          <path {...line} strokeWidth={3} d="M28-8v14M80-8v14" />
          <g className="fill-muted-foreground">
            {[44, 62, 80].map((y) =>
              [18, 42, 66, 90].map((x) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="3" />
              )),
            )}
          </g>
          <circle {...line} strokeWidth={2.2} cx="66" cy="62" r="10" />
          <path {...line} strokeWidth={2.4} d="M84 44l5 5 9-11" />
        </g>

        {/* Compass */}
        <g transform="translate(362 66)">
          <circle
            {...line}
            className="fill-background"
            strokeWidth={2.4}
            r="24"
          />
          <path {...line} strokeWidth={2} d="M0-24v5M0 24v-5M-24 0h5M24 0h-5" />
          <path
            {...line}
            className="fill-background"
            strokeWidth={2}
            d="M0-15L6 0 0 15-6 0z"
          />
          <path className="fill-primary" d="M0-15L6 0H-6z" />
        </g>

        {/* Pencil */}
        <g
          {...line}
          strokeWidth={2.2}
          transform="translate(46 322) rotate(-38)"
        >
          <rect
            className="fill-background"
            y="-8"
            width="86"
            height="16"
            rx="2"
          />
          <rect className="fill-muted" y="-8" width="14" height="16" rx="2" />
          <path className="fill-background" d="M86-8L108 0 86 8z" />
          <path className="fill-primary" d="M101-2.5L108 0l-7 2.5z" />
        </g>
      </g>
    </svg>
  );
}
