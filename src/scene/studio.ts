import fragmentShader from './atlas.frag.glsl?raw'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import {
  Mesh,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
  OrthographicCamera,
  Color,
  DoubleSide,
} from 'three'

const vertexShader = `
attribute float _ink;
varying vec3 vPoint;
varying vec3 vNormal;

varying float vShade;
varying float vInk;
void main(){
  vPoint=position*2.0;
  vNormal=normalMatrix*normal;

  vShade=color.a;
  vInk=_ink;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
export type Pose = { yaw: number; pitch: number; scale: number; etched: boolean }
export async function buildStudio(canvas: HTMLCanvasElement, src: string, signal: AbortSignal) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src)
  const model = gltf.scene.children[0] as Mesh
  if (Array.isArray(model.material)) throw new Error('Unsupported geometry')
  model.material.dispose()
  if (signal.aborted) {
    model.geometry.dispose()
    return
  }
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.setClearColor(new Color(0), 0)
  const mat = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    vertexColors: true,
    side: DoubleSide,
    uniforms: { etch: { value: 0 } },
  })
  const scene = new Scene()
  model.material = mat
  scene.add(model)
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 20)
  camera.position.z = 5
  let w = 0,
    h = 0
  function paint({ yaw, pitch, scale, etched }: Pose) {
    if (signal.aborted || !canvas.clientWidth || !canvas.clientHeight) return
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
      w = canvas.clientWidth
      h = canvas.clientHeight
      renderer.setPixelRatio(Math.min(2.25, Math.max(1.35, window.devicePixelRatio)))
      renderer.setSize(w, h, false)
    }
    const span = 1.38 / scale
    camera.left = -span * Math.max(1, w / h)
    camera.right = -camera.left
    camera.top = span * Math.max(1, h / w)
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    model.rotation.set(pitch, yaw, 0, 'XYZ')
    mat.uniforms.etch.value = Number(etched)
    renderer.render(scene, camera)
  }
  signal.addEventListener(
    'abort',
    () => {
      mat.dispose()
      model.geometry.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
    { once: true },
  )
  return paint
}
