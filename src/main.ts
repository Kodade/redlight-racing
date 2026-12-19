import * as THREE from 'three'

const canvas = document.querySelector('canvas')!

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
const scene = new THREE.Scene()
const camera = new THREE.OrthographicCamera(-2.6, 2.6, 2.6, -2.6, 0.1, 20)
camera.position.z = 6

const lights = [0xfffce3, 0xfffce3, 0xffae36, 0xffae36, 0xffae36, 0x277051, 0xff5141]
for (const x of [-0.4, 0.4]) {
  lights.forEach((color, row) => {
    const bulb = new THREE.Mesh(
      new THREE.CircleGeometry(row < 2 ? 0.11 : 0.25, 32),
      new THREE.MeshBasicMaterial({ color }),
    )
    bulb.position.set(x, 2.04 - row * 0.68, 0)
    scene.add(bulb)
  })
}
renderer.render(scene, camera)
