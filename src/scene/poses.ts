export const poses = {
  heart: { yaw: -0.28, pitch: 0.2, scale: 1.0, etched: false },
  brain: { yaw: -0.94, pitch: 0.42, scale: 1.0, etched: false },
  kidney: { yaw: -0.51, pitch: 0.14, scale: 1.0, etched: false },
}
export type Organ = keyof typeof poses
