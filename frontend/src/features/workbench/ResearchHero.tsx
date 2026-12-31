import { lazy, Suspense, useEffect, useRef, useState } from 'react'

const PaperScene = lazy(() => import('./PaperScene'))

export function ResearchHero() {
  const visualRef = useRef<HTMLDivElement>(null)
  const storyRef = useRef<HTMLElement>(null)
  const [loadScene, setLoadScene] = useState(false)

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const smallOrCoarse = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches
    if (!reduceMotion && !smallOrCoarse && 'IntersectionObserver' in window && visualRef.current) {
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          setLoadScene(true)
          observer.disconnect()
        }
      }, { rootMargin: '160px' })
      observer.observe(visualRef.current)
      return () => observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!storyRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let context: { revert: () => void } | undefined
    let cancelled = false
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled || !storyRef.current) return
      gsap.registerPlugin(ScrollTrigger)
      context = gsap.context(() => {
        gsap.fromTo('.intro-story__step', { y: 8 }, {
          y: 0,
          duration: 0.42,
          stagger: 0.14,
          ease: 'power2.out',
          scrollTrigger: { trigger: storyRef.current, start: 'top 82%', once: true },
        })
      }, storyRef)
    }).catch(() => undefined)
    return () => {
      cancelled = true
      context?.revert()
    }
  }, [])

  return (
    <section className="atelier-hero" aria-labelledby="hero-title">
      <div className="atelier-hero__copy">
        <p className="eyebrow">A research atelier for student teams</p>
        <h1 id="hero-title">Make the next<br /><em>choice carefully.</em></h1>
        <p className="atelier-hero__lede">A clear technical decision begins with the limits you actually have.</p>
        <a className="atelier-hero__start" href="#question">Start with your question <span aria-hidden="true">↘</span></a>
      </div>
      <div className="hero-visual" ref={visualRef} aria-label="Illustration of research notes on paper">
        <div className="paper-scene-fallback" aria-hidden="true">
          <div className="paper-card paper-card--rear"><span className="paper-card__mark">02 / SOURCE</span><i /><i /><i /></div>
          <div className="paper-card paper-card--front"><span className="paper-card__mark">FIELD NOTE</span><strong>What fits<br />this project?</strong><i /><i /><b>COMPARE · TEST · DECIDE</b></div>
          <div className="paper-card paper-card--small"><span>01</span><i /><i /></div>
          <span className="hero-visual__orbit" />
        </div>
        {loadScene && <Suspense fallback={null}><PaperScene /></Suspense>}
        <span className="hero-visual__caption mono">NOTES TOWARD A BETTER BUILD</span>
      </div>
      <section className="intro-story" ref={storyRef} aria-label="How BuildProof works">
        <div className="intro-story__step"><span>01</span><strong>Question</strong><p>Frame the decision.</p></div>
        <span className="intro-story__rule" aria-hidden="true" />
        <div className="intro-story__step"><span>02</span><strong>Sources</strong><p>Gather useful evidence.</p></div>
        <span className="intro-story__rule" aria-hidden="true" />
        <div className="intro-story__step"><span>03</span><strong>Evidence</strong><p>See what holds up.</p></div>
      </section>
    </section>
  )
}
