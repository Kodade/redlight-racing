// A low exhaust pulse and a filtered noise loop for slipping tires.
export function motor() {
  const ctx = new AudioContext()
  const gain = ctx.createGain()
  const tire = ctx.createGain()
  const tone = ctx.createOscillator()
  tone.type = 'triangle'
  tone.connect(gain).connect(ctx.destination)
  const noise = ctx.createBufferSource()
  noise.buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1550
  noise.loop = true
  noise.connect(filter).connect(tire).connect(ctx.destination)
  tire.gain.value = gain.gain.value = 0
  noise.start()
  tone.start()
  return {
    start: () => ctx.resume(),
    update(rpm: number, spin: boolean) {
      tone.frequency.setTargetAtTime(35 + rpm / 30, ctx.currentTime, 0.025)
      gain.gain.setTargetAtTime(rpm ? 0.09 : 0, ctx.currentTime, 0.025)
      tire.gain.setTargetAtTime(spin ? 0.18 : 0, ctx.currentTime, 0.02)
    },
  }
}
