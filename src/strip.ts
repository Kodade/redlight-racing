import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { finish, split } from './game/geometry.ts'
import type { Pass } from './game/pass.ts'

export function strip(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0xe79178, 0.008)
  const camera = new T.PerspectiveCamera(48, 1, 0.05, 650)
  const key = new T.DirectionalLight(0xffdfbf, 2.6)
  key.position.set(-4, 8, 3)
  scene.add(key, new T.HemisphereLight(0xffecff, 0x927b9a, 1.6))
  const parts: T.BufferGeometry[] = []
  function part(g: T.BufferGeometry, c: number, x: number, y: number, z: number) {
    const colors = new Float32Array(g.attributes.position.count * 3)
    const color = new T.Color(c)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g.translate(x, y, z))
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
    part(new T.BoxGeometry(w, h, d).rotateX(tilt), c, x, y, z)
  }
  function bake() {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshPhongMaterial({ vertexColors: true, shininess: 35, specular: 0x17121b }),
    )
    parts.length = 0
    scene.add(mesh)
    return mesh
  }
  const black = 0x10101a,
    chrome = 0xa6a4aa,
    cream = 0xffedbe,
    red = 0xed1712
  box(0x33283b, -3, -0.13, -230, 200, 0.2, 520)
  box(0x292732, -3, -0.05, -230, 13, 0.1, 520)
  for (const x of [-9, -3, 3]) {
    box(cream, x, 0.004, -230, 0.09, 0.008, 510)
    for (let i = 0; i < 49; i++) box(0xdad3cc, x + 0.16, 0.006, -10 * i, 0.065, 0.01, 4)
  }
  for (const lane of [-6, 0])
    for (const side of [-1, 1]) box(0x191821, lane + side * 0.8, 0.003, -230, 0.55, 0.005, 510)
  for (const z of [0, -split, -finish]) {
    box(cream, -3, 0.012, z, 12, 0.02, 0.22)
    for (const x of [-8.6, -2.9, 2.6]) box(red, x, 0.15, z, 0.35, 0.3, 0.35)
  }
  for (const side of [-1, 1]) {
    const edge = -3 + side * 6.7
    for (let i = -1; i < 60; i++) {
      const z = -i * 8
      box(i % 4 === 0 ? 0x903e42 : 0x928994, edge, 0.43, z, 0.46, 0.9, 7.95)
      box(cream, edge, 0.92, z, 0.5, 0.07, 7.95)
      box(0xff9632, edge - side * 0.24, 0.72, z, 0.02, 0.14, 0.4)
      if (i % 4 === 0) {
        box(black, edge + side, 4, z, 0.12, 8, 0.12)
        box(black, edge + side, 8, z, 2.5, 0.96, 0.24)
        for (let j = -2; j <= 2; j++)
          for (const y of [7.8, 8.2]) box(0xfff5d4, edge + side + j * 0.47, y, z + 0.13, 0.36, 0.3, 0.08)
      }
      const h = 3 + Math.sin(i * 39) * 1.6
      box(0x322638, edge + side * 18, h / 2, z, 7, h, 9)
      if (i >= 0 && i < 6)
        for (let row = 0; row < 6; row++) {
          const x = edge + side * (2 + row * 0.85)
          box(0x514556, x, 1 + row * 0.53, z, 1, 0.18, 8)
          for (let j = 0; j < 10; j++) {
            const pos = z + j * 0.76 - 3.6
            if (Math.sin(pos * row + i) > 0.65) continue
            box(
              [black, 0x73252a, 0x383557, 0xb98b69][(j + i + row) % 4],
              x,
              1.42 + row * 0.53,
              pos,
              0.42,
              0.65,
              0.4,
            )
            box(0x392635, x, 1.86 + row * 0.53, pos, 0.24, 0.27, 0.25)
          }
        }
    }
  }
  for (const x of [-9, 3]) box(black, x, 3, -finish, 0.3, 6, 0.35)
  for (let i = 0; i < 30; i++)
    for (let j = 0; j < 3; j++)
      box((i + j) % 2 ? black : cream, -8.8 + i * 0.4, 5 + j * 0.4, -finish, 0.4, 0.4, 0.25)
  bake()

  // Twin stripes wrap down the tail panel. Positive z faces the chase camera.
  box(0x100f16, 0, 0.04, 0, 2.06, 0.02, 4.55)
  box(0x820e13, 0, 0.49, 0, 1.96, 0.43, 4.45)
  box(red, 0, 0.79, 0, 2.06, 0.46, 4.6)
  box(0x211e30, 0, 1.24, 0.06, 1.77, 0.55, 1.62)
  box(0x272435, 0, 1.27, 1.15, 1.76, 0.09, 0.94, 0.63)
  box(0x272435, 0, 1.27, -1.08, 1.76, 0.09, 0.94, -0.63)
  box(red, 0, 1.55, 0.04, 1.84, 0.09, 1.71)
  for (const s of [-1, 1]) {
    box(red, s * 0.89, 1.27, 1.15, 0.14, 0.14, 1, 0.63)
    box(red, s * 0.89, 1.27, -1.08, 0.09, 0.13, 1, -0.63)
    box(red, s * 0.89, 1.28, 0.16, 0.06, 0.54, 0.09)
    box(cream, s * 0.24, 1.601, 0.04, 0.38, 0.012, 1.71)
    box(cream, s * 0.24, 1.026, 0, 0.38, 0.012, 4.6)
    box(cream, s * 0.24, 0.8, 2.305, 0.38, 0.44, 0.012)
    box(chrome, s * 1.035, 0.58, 0, 0.02, 0.055, 4.45)
    box(black, s * 0.73, 0.8, 2.32, 0.51, 0.29, 0.05)
    for (let i = 0; i < 3; i++) box(0xff392f, s * (0.57 + i * 0.16), 0.8, 2.36, 0.105, 0.19, 0.04)
    for (const z of [-1.45, 1.45]) {
      for (const [radius, width, c] of [
        [0.44, 0.38, black],
        [0.29, 0.4, chrome],
        [0.23, 0.42, black],
        [0.11, 0.44, chrome],
      ])
        part(new T.CylinderGeometry(radius, radius, width, 28).rotateZ(Math.PI / 2), c, s * 0.92, 0.45, z)
    }
    for (const [radius, c] of [
      [0.093, chrome],
      [0.068, black],
    ])
      part(
        new T.CylinderGeometry(radius, radius, c === black ? 0.32 : 0.3, 16).rotateX(Math.PI / 2),
        c,
        s * 0.77,
        0.31,
        2.23,
      )
  }
  box(chrome, 0, 0.52, 2.32, 2.1, 0.12, 0.16)
  box(black, 0, 0.77, 2.34, 0.42, 0.17, 0.04)
  box(red, 0, 1.09, 2.22, 2.06, 0.1, 0.22)
  const car = bake()
  const rival = car.clone()
  rival.geometry = car.geometry.clone()
  const paint = rival.geometry.attributes.color
  const blue = new T.Color(0x267dd9)
  for (let i = 0; i < paint.count; i++) {
    if (paint.getX(i) > 0.2 && paint.getY(i) < 0.02)
      paint.setXYZ(i, blue.r, blue.g, blue.b)
  }
  scene.add(rival)
  const haze = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ color: 0xeee0de, transparent: true, opacity: 0.13, depthWrite: false }),
    12,
  )
  scene.add(haze)
  const matrix = new T.Matrix4()
  return (p: Pass, reduced: boolean, cpu?: Pass) => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const scale = Math.min(devicePixelRatio, 1.5, 1800 / w, 1080 / h)
    if (canvas.width !== Math.floor(w * scale) || canvas.height !== Math.floor(h * scale))
      renderer.setSize(w * scale, h * scale, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const z = 1.45 - p.distance
    car.position.z = z
    const zoom = reduced ? 0 : Math.min(1, p.speed / 35)
    const narrow = Math.max(0, 1 - camera.aspect)
    camera.position.set(2.25, 2.45, z + 6.4 + zoom + narrow * 3)
    camera.lookAt(-1.35, 1.15, z - 3.8)
    rival.visible = !!cpu
    if (cpu) {
      rival.position.set(-6, 0, 1.45 - cpu.distance)
      const back = Math.max(8, 11 / camera.aspect) + zoom
      camera.position.set(-3, 1.4 + back * 0.27, z + back)
      camera.lookAt(-3, 1.2, z - back * 0.55)
    }
    haze.visible = p.spin && !reduced
    if (haze.visible)
      for (let i = 0; i < 12; i++) {
        const t = (p.time * 2 + i / 12) % 1
        const r = 0.16 + t * 0.48
        haze.setMatrixAt(
          i,
          matrix
            .makeScale(r, r, r)
            .setPosition((i % 2 ? 1 : -1) * (1 + t * 0.6), 0.2 + t * 0.6, z + 1.6 + t * 2),
        )
      }
    haze.instanceMatrix.needsUpdate = true
    renderer.render(scene, camera)
  }
}
