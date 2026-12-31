import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

export default function PaperScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const host = hostRef.current
    if (!canvas || !host) return
    const sceneHost = host

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    } catch {
      return
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
    camera.position.z = 7
    const paper = new THREE.MeshBasicMaterial({ color: '#fffcf5' })
    const ink = new THREE.MeshBasicMaterial({ color: '#202a35' })
    const persimmon = new THREE.MeshBasicMaterial({ color: '#d96c3b' })
    const cards: THREE.Group[] = []

    function addCard(x: number, y: number, rotation: number, width: number, height: number, accent: boolean) {
      const group = new THREE.Group()
      group.position.set(x, y, 0)
      group.rotation.z = rotation
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, height), paper)
      group.add(sheet)
      const lineWidth = width * 0.68
      for (let index = 0; index < 4; index++) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(lineWidth * (index === 3 ? 0.44 : 1), 0.018), ink)
        line.position.set(-width * 0.02, height * 0.2 - index * 0.17, 0.025)
        group.add(line)
      }
      if (accent) {
        const stamp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), persimmon)
        stamp.position.set(width * 0.32, -height * 0.32, 0.03)
        group.add(stamp)
      }
      scene.add(group)
      cards.push(group)
    }

    addCard(-1.05, 0.08, -0.16, 1.7, 2.25, false)
    addCard(0.65, -0.08, 0.12, 1.75, 2.35, true)
    addCard(1.75, 0.95, 0.2, 0.72, 0.96, false)

    const pointer = new THREE.Vector2(0, 0)
    const target = new THREE.Vector2(0, 0)
    const staticPresentation = window.matchMedia('(max-width: 760px), (pointer: coarse), (prefers-reduced-motion: reduce)')
    let inView = false
    let frame = 0

    function resize() {
      const bounds = sceneHost.getBoundingClientRect()
      const width = Math.max(bounds.width, 1)
      const height = Math.max(bounds.height, 1)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }

    function draw() {
      if (!inView || staticPresentation.matches) {
        frame = 0
        return
      }
      pointer.lerp(target, 0.035)
      cards.forEach((card, index) => {
        card.rotation.x = pointer.y * (0.025 + index * 0.006)
        card.rotation.y = pointer.x * (0.035 + index * 0.008)
      })
      renderer.render(scene, camera)
      frame = window.requestAnimationFrame(draw)
    }

    function updateRendering() {
      setReady(!staticPresentation.matches)
      if (inView && !staticPresentation.matches && !frame) frame = window.requestAnimationFrame(draw)
      if ((!inView || staticPresentation.matches) && frame) {
        window.cancelAnimationFrame(frame)
        frame = 0
      }
    }

    function onPointerMove(event: PointerEvent) {
      const bounds = sceneHost.getBoundingClientRect()
      target.set(((event.clientX - bounds.left) / bounds.width - 0.5) * 2, ((event.clientY - bounds.top) / bounds.height - 0.5) * -2)
    }

    resize()
    const intersection = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      updateRendering()
    })
    intersection.observe(sceneHost)
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(sceneHost)
    sceneHost.addEventListener('pointermove', onPointerMove, { passive: true })
    staticPresentation.addEventListener('change', updateRendering)
    updateRendering()

    return () => {
      window.cancelAnimationFrame(frame)
      intersection.disconnect()
      staticPresentation.removeEventListener('change', updateRendering)
      resizeObserver.disconnect()
      sceneHost.removeEventListener('pointermove', onPointerMove)
      cards.forEach(card => {
        card.traverse(object => {
          if (object instanceof THREE.Mesh) object.geometry.dispose()
        })
      })
      paper.dispose()
      ink.dispose()
      persimmon.dispose()
      renderer.dispose()
    }
  }, [])

  return <div ref={hostRef} className={`paper-scene-canvas${ready ? ' is-ready' : ''}`} aria-hidden="true"><canvas ref={canvasRef} /></div>
}
