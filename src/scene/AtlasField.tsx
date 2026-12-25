import { memo } from 'react'

// A family of Bézier curves fans out behind the organ. The mask keeps the
// left side quiet for study metadata and the main result.
export const AtlasField = memo(function AtlasField() {
  return (
    <svg
      viewBox="0 0 1200 420"
      className="atlas-field"
      aria-hidden="true"
      preserveAspectRatio="none"
      fill="none"
    >
      <g stroke="currentColor">
        {Array.from({ length: 38 }, (_, i) => {
          const f = i / 37
          const d = [
            'M',
            273,
            478 - 38 * f,
            'C',
            482 + 174 * f,
            416 - 462 * f,
            678 - 66 * f,
            108 + 111 * f,
            850,
            144 + 159 * f,
            'S',
            1194,
            372 - 442 * f,
            1332,
            80 + 72 * f,
          ].join(' ')
          return (
            <path key={i} d={d} strokeWidth={i % 7 === 0 ? 1.1 : 0.6} opacity={0.3 + f * 0.43} />
          )
        })}
      </g>
    </svg>
  )
})
